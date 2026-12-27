(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let data=null,filter='real',selected=null,timer;
  const quizURL = new URL('./',location.href).href;
  let setupSecret = new URLSearchParams(location.hash.slice(1)).get('setup');
  if(setupSecret){$('#login-submit').textContent='Создать аккаунт владельца';$('#owner-password').minLength=12;$('#owner-password').autocomplete='new-password';$('#login-help').textContent='Одноразовая настройка: укажи свою почту и придумай пароль от 12 символов. Этот аккаунт получит доступ к ответам. Пароль не нужно отправлять в чат.';}
  function toast(message){clearTimeout(timer);$('#toast').textContent=message;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,3500);}
  function error(message){$('#owner-error').textContent=message;$('#owner-error').hidden=!message;}
  function date(value){return new Date(value).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'});}
  function linkURL(link){return `${quizURL}?invite=${encodeURIComponent(link.token)}`;}
  async function copy(value,input){
    try{await navigator.clipboard.writeText(value);toast('Ссылка скопирована.');}
    catch{if(input){input.focus();input.select();}toast('Выдели ссылку и нажми Ctrl+C.');}
  }
  function renderLinks(){
    $('#links-count').textContent=`· ${data.links.length}`;
    $('#links-list').innerHTML=data.links.length?[...data.links].reverse().map((link,i)=>`<div class="admin-row"><div class="admin-row-body"><p class="admin-row-title">Приглашение ${data.links.length-i}</p><p class="admin-row-meta">${escape(date(link.created_at))} · ${escape(link.id.slice(0,8))}</p></div><span class="admin-status ${link.used?'used':''}">${link.used?'Завершено':'Ожидает историю'}</span>${!link.used?`<button class="btn btn-secondary" data-copy="${escape(link.id)}">Копировать ссылку</button>`:''}</div>`).join(''):'<div class="admin-empty">Пока ни одного приглашения. Первое можно создать выше.</div>';
    $('#links-list').querySelectorAll('[data-copy]').forEach(button=>button.onclick=()=>{const link=data.links.find(l=>l.id===button.dataset.copy);$('#new-link-output').hidden=false;$('#new-link').value=linkURL(link);copy(linkURL(link),$('#new-link'));});
  }
  function answerText(answer){return typeof answer==='string'?answer||'Вопрос пропущен':answer.selected.map(v=>answer.other&&['Другое','Другая','Другие','Свой оттенок'].includes(v)?`${v}: ${answer.other}`:v).join(', ')||'Вопрос пропущен';}
  function showResult(){
    const result=data.results.find(r=>r.run_id===selected);
    if(!result){$('#result-details').hidden=true;return;}
    $('#result-details').hidden=false;
    $('#result-details').innerHTML=`<span class="question-number">${result.mode==='test'?'ТЕСТОВАЯ':'НАСТОЯЩАЯ'} ИСТОРИЯ · ${escape(date(result.completed_at))}</span><h2>То, что делает её мир теплее.</h2><p class="small-note">Идентификатор: ${escape(result.run_id)}</p><div class="review-list">${result.questions.map((q,i)=>`<div class="review-item"><span class="review-index">${String(i+1).padStart(2,'0')}</span><div class="review-content"><p class="review-question">${escape(q.question)}</p><p class="review-answer">${escape(answerText(q.answer))}</p></div></div>`).join('')}</div><div class="result-actions"><button class="btn btn-secondary" id="download-result">Скачать JSON</button><button class="back-button" id="close-result">Свернуть</button></div>`;
    $('#close-result').onclick=()=>{selected=null;showResult();};
    $('#download-result').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`${result.mode}-${result.run_id}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  }
  function renderResults(){
    const results=data.results.filter(r=>r.mode===filter);
    $('#results-count').textContent=`· ${results.length}`;
    $('#results-list').innerHTML=results.length?results.map(result=>`<div class="admin-row"><div class="admin-row-body"><p class="admin-row-title">История от ${escape(date(result.completed_at))}</p><p class="admin-row-meta">${escape(result.run_id.slice(0,8))} · ${result.questions.filter(q=>typeof q.answer==='string'?q.answer:q.answer.selected.length).length} из 12 ответов</p></div><button class="btn btn-secondary" data-result="${escape(result.run_id)}">Посмотреть ответы</button></div>`).join(''):`<div class="admin-empty">Здесь появятся ${filter==='test'?'тестовые':'настоящие'} истории после отправки ответов.</div>`;
    $('#results-list').querySelectorAll('[data-result]').forEach(button=>button.onclick=()=>{selected=button.dataset.result;showResult();$('#result-details').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});});
    showResult();
  }
  async function refresh(){
    if(!QuestBackend.signedIn()){showLogin();return;}
    try{data=await QuestBackend.ownerData();$('#test-link').href=quizURL+'?test=1';$('#owner-content').hidden=false;$('#login-card').hidden=true;$('#logout').hidden=false;$('#toggle-access').textContent=data.enabled?'Отключить приём ответов':'Включить приём ответов';$('#access-status').textContent=data.enabled?'Опрос открыт. Ноутбук можно выключить.':'Приём ответов отключён на сервере.';renderLinks();renderResults();error('');}
    catch(e){if(!QuestBackend.signedIn()||e.status===401){showLogin();}error(e.message||'Не удалось связаться с Supabase. Попробуй позже.');}
  }
  $('#create-link').onclick=async()=>{
    if(!data){error('Сначала дождись подключения к серверу.');return;}
    $('#create-link').disabled=true;
    try{const link=await QuestBackend.createLink();await refresh();$('#new-link-output').hidden=false;$('#new-link').value=linkURL(link);toast('Приглашение готово. Скопируй ссылку, чтобы поделиться.');}
    catch(e){error(e.message||'Не удалось создать приглашение. Попробуй снова.');}finally{$('#create-link').disabled=false;}
  };
  $('#copy-new').onclick=()=>copy($('#new-link').value,$('#new-link'));
  $('#refresh').onclick=refresh;
  document.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{filter=button.dataset.mode;selected=null;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b===button));if(data)renderResults();});
  function showLogin(){data=null;selected=null;$('#owner-content').hidden=true;$('#login-card').hidden=false;$('#logout').hidden=true;$('#links-list').replaceChildren();$('#results-list').replaceChildren();$('#result-details').replaceChildren();$('#new-link').value='';$('#new-link-output').hidden=true;}
  $('#login-form').onsubmit=async event=>{
    event.preventDefault();$('#login-submit').disabled=true;error('');
    const email=$('#owner-email').value.trim(),password=$('#owner-password').value;
    $('#owner-password').value='';
    try{if(setupSecret){await QuestBackend.setupOwner(setupSecret,email,password);setupSecret=null;history.replaceState(null,'',location.pathname+location.search);$('#login-submit').textContent='Войти';}await QuestBackend.login(email,password);await refresh();}catch(e){error(e.message||'Не удалось войти.');}finally{$('#login-submit').disabled=false;}
  };
  $('#logout').onclick=async()=>{try{await QuestBackend.logout();}catch{}showLogin();};
  $('#toggle-access').onclick=async()=>{if(!data)return;$('#toggle-access').disabled=true;try{await QuestBackend.setEnabled(!data.enabled);await refresh();}catch(e){error(e.message);}finally{$('#toggle-access').disabled=false;}};
  if(window.top!==window.self){document.body.replaceChildren(document.createTextNode('Открой страницу владельца в отдельной вкладке.'));return;}
  refresh();setInterval(()=>{if(!document.hidden&&QuestBackend.signedIn())refresh();},15000);
})();
