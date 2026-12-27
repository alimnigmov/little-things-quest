"""Integration checks against the configured Supabase project. Synthetic data only.

Needs a one-use QA setup capability in private/qa-setup.json. The provisioning
operator sets its hash in the database first. Never run against an existing owner.
"""
import concurrent.futures
import json
import re
import secrets
import uuid
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT=Path(__file__).resolve().parents[1]
config=(ROOT/'public/config.js').read_text('utf-8')
URL=re.search(r'supabaseUrl:\s*"([^"]+)"',config).group(1)
KEY=re.search(r'publishableKey:\s*"([^"]+)"',config).group(1)
QUESTIONS=json.loads((ROOT/'public/questions.json').read_text('utf-8'))
PREFIX='AUTOTEST_CLOUD_' + uuid.uuid4().hex[:10]
cleanup={'run_ids':[],'invite_ids':[]}
checks=[]


def request(path,body=None,token=None,method='POST',extra=None):
    headers={'apikey':KEY,'Content-Type':'application/json',**(extra or {})}
    if token:headers['Authorization']='Bearer '+token
    req=Request(URL+path,data=None if method=='GET' else json.dumps(body).encode(),headers=headers,method=method)
    try:
        with urlopen(req,timeout=30) as response:return response.status,json.load(response)
    except HTTPError as error:
        try:data=json.load(error)
        except ValueError:data={}
        return error.code,data


def rpc(name,body=None,token=None):
    return request('/rest/v1/rpc/'+name,body or {},token)


def passed(name):
    checks.append(name)
    print('PASS:',name,flush=True)


def payload(mode='test',invite=''):
    run_id=str(uuid.uuid4());cleanup['run_ids'].append(run_id)
    answers={q['id']:('Да' if q['type']=='consent' else '' if q['type']=='text' else {'selected':[],'other':''}) for q in QUESTIONS}
    answers['tastes']={'selected':['Сладкое','Солёное'],'other':''}
    answers['cuisines']={'selected':['Кабардинская','Другая'],'other':'Автотест: своя кухня'}
    answers['colors']={'selected':['Мятный','Свой оттенок'],'other':'Автотест: оттенок'}
    answers['country']=PREFIX
    return {'p_mode':mode,'p_invite':invite,'p_run_id':run_id,'p_answers':answers}


def main():
    code,session=rpc('quiz_session',{'p_mode':'test','p_invite':'','p_run_id':str(uuid.uuid4())})
    assert code==200 and session['status']=='active' and session['questions']==QUESTIONS
    passed('canonical questions and public test session')
    code,session=rpc('quiz_session',{'p_mode':'real','p_invite':'missing','p_run_id':str(uuid.uuid4())})
    assert code==200 and session['status']=='invalid'
    passed('invalid invitation')
    for name in ('quiz_owner_data','quiz_create_link','quiz_set_enabled','quiz_setup_check','quiz_setup_finish'):
        args={'p_enabled':False} if name=='quiz_set_enabled' else {'p_secret':'wrong'} if name=='quiz_setup_check' else {'p_secret':'wrong','p_user_id':str(uuid.uuid4())} if name=='quiz_setup_finish' else {}
        code,data=rpc(name,args)
        assert code in (401,403), (name,code)
    passed('anonymous owner and setup RPC access denied')
    for schema in (None,'quiz_private'):
        code,_=request('/rest/v1/submissions?select=*',method='GET',extra={'Accept-Profile':schema} if schema else {})
        assert code in (400,401,403,404,406)
    passed('direct result table access denied')
    body=payload();code,result=rpc('quiz_submit',body)
    assert code==200 and result.get('ok')
    code,repeated=rpc('quiz_submit',body)
    assert code==200 and repeated.get('duplicate') and repeated['receipt']==result['receipt']
    passed('test submission and idempotent retry')
    invalid=payload();invalid['p_answers']['tastes']['selected']=['unknown']
    assert rpc('quiz_submit',invalid)[0]==400
    invalid=payload();invalid['p_answers']['flowers']={'selected':['Не люблю цветы','Пионы'],'other':''}
    assert rpc('quiz_submit',invalid)[0]==400
    invalid=payload();invalid['p_answers']['country']='x'*2001
    assert rpc('quiz_submit',invalid)[0]==400
    passed('server validates options, exclusivity and text length')
    secret=json.loads((ROOT/'private/qa-setup.json').read_text('utf-8'))['secret']
    email='qa-'+uuid.uuid4().hex+'@example.com';password=secrets.token_urlsafe(32)
    assert request('/functions/v1/owner-setup',{'secret':'x'*43,'email':email,'password':password})[0]==403
    code,result=request('/functions/v1/owner-setup',{'secret':secret,'email':email,'password':password})
    assert code==200 and result.get('ok'),(code,result)
    code,auth=request('/auth/v1/token?grant_type=password',{'email':email,'password':password})
    assert code==200 and auth.get('access_token'),(code,auth.get('error'))
    cleanup['user_id']=auth['user']['id'];cleanup['email']=email
    (ROOT/'private/qa-auth.json').write_text(json.dumps({'email':email,'password':password}),encoding='utf-8')
    token=auth['access_token']
    assert request('/functions/v1/owner-setup',{'secret':secret,'email':email,'password':password})[0]==403
    passed('one-time owner setup and authenticated login')
    code,owner=rpc('quiz_owner_data',token=token)
    assert code==200 and any(r['run_id']==body['p_run_id'] and len(r['questions'])==12 for r in owner['results'])
    passed('owner sees saved answers')
    code,link=rpc('quiz_create_link',token=token)
    assert code==200 and len(link['token'])==43
    cleanup['invite_ids'].append(link['id'])
    bodies=[payload('real',link['token']) for _ in range(4)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        results=list(pool.map(lambda item:rpc('quiz_submit',item),bodies))
    assert sum(bool(r.get('ok')) for _,r in results)==1
    assert sum(r.get('code')=='used' for _,r in results)==3
    winner=next(b for b,(_,r) in zip(bodies,results) if r.get('ok'))
    assert rpc('quiz_session',{'p_mode':'real','p_invite':link['token'],'p_run_id':winner['p_run_id']})[1]['status']=='completed'
    assert rpc('quiz_session',{'p_mode':'real','p_invite':link['token'],'p_run_id':str(uuid.uuid4())})[1]['status']=='used'
    passed('concurrent one-time submissions and receipt restore')
    try:
        assert rpc('quiz_set_enabled',{'p_enabled':False},token)[1]['ok']
        assert rpc('quiz_session',{'p_mode':'test','p_invite':'','p_run_id':str(uuid.uuid4())})[1]['status']=='paused'
        assert rpc('quiz_submit',payload())[1]['code']=='paused'
        passed('server-side shutdown blocks new sessions and submissions')
    finally:rpc('quiz_set_enabled',{'p_enabled':True},token)
    (ROOT/'private/cloud-qa-report.json').write_text(json.dumps({'checks':checks,'cleanup':cleanup},ensure_ascii=False,indent=2),encoding='utf-8')
    print('Completed checks:',len(checks),flush=True)


if __name__=='__main__':
    try:main()
    finally:(ROOT/'private/qa-cleanup.json').write_text(json.dumps(cleanup),encoding='utf-8')
