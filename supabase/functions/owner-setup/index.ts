// One-time owner registration. The setup capability is never in the public repo.
// Supabase supplies the administrative key only in this server environment.
const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey, authorization, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'};
const reply = (status:number, data:unknown) => new Response(JSON.stringify(data),{status,headers});
Deno.serve(async (request:Request) => {
  if(request.method==='OPTIONS') return new Response(null,{status:204,headers});
  if(request.method!=='POST') return reply(405,{error:'Метод недоступен.'});
  const text=await request.text();
  if(text.length>4096) return reply(413,{error:'Запрос слишком большой.'});
  let body;
  try { body=JSON.parse(text); } catch { return reply(400,{error:'Неверный формат запроса.'}); }
  if(!body||typeof body.secret!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(body.secret)||typeof body.email!=='string'||body.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)||typeof body.password!=='string'||body.password.length<12||body.password.length>128)
    return reply(400,{error:'Нужны корректная почта, код настройки и пароль от 12 до 128 символов.'});
  const url=Deno.env.get('SUPABASE_URL')!;
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const adminHeaders={'apikey':key,'Authorization':`Bearer ${key}`,'Content-Type':'application/json'};
  const call=(path:string,data:unknown,method='POST')=>fetch(url+path,{method,headers:adminHeaders,body:method==='DELETE'?undefined:JSON.stringify(data)});
  try {
    const check=await call('/rest/v1/rpc/quiz_setup_check',{p_secret:body.secret});
    if(!check.ok||await check.json()!==true) return reply(403,{error:'Код настройки недействителен или уже использован.'});
    const created=await call('/auth/v1/admin/users',{email:body.email.trim(),password:body.password,email_confirm:true});
    let user=await created.json();
    const createdNew=created.ok;
    if(!created.ok) {
      // A previous request may have created this account before its response
      // was lost. Resume only after proving the same account's password.
      const proof=await call('/auth/v1/token?grant_type=password',{email:body.email.trim(),password:body.password});
      const signedIn=await proof.json();
      if(!proof.ok||!signedIn.user?.id) return reply(400,{error:'Не удалось создать аккаунт. Проверь почту и требования к паролю.'});
      user=signedIn.user;
    }
    if(!user.id) return reply(400,{error:'Не удалось создать аккаунт.'});
    const grant=await call('/rest/v1/rpc/quiz_setup_finish',{p_secret:body.secret,p_user_id:user.id});
    if(!grant.ok) {
      // Only compensate the brand-new user created by this request.
      if(createdNew) await call('/auth/v1/admin/users/'+encodeURIComponent(user.id),null,'DELETE');
      return reply(409,{error:'Первоначальная настройка уже завершена. Используй обычный вход.'});
    }
    return reply(200,{ok:true});
  } catch { return reply(503,{error:'Настройка временно недоступна. Попробуй позже.'}); }
});
