(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const svg = (body, viewBox = '0 0 24 24', cls = '') => `<svg viewBox="${viewBox}" class="${cls}" aria-hidden="true">${body}</svg>`;
  const arrow = svg('<path d="M4 12h16m-6-6 6 6-6 6"/>', '0 0 24 24', 'arrow');
  const backArrow = svg('<path d="M20 12H4m6-6-6 6 6 6"/>', '0 0 24 24', 'arrow');
  const escape = (value) => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const star = (face = true) => svg(`<path d="m50 8 12 25 28 4-20 21 5 29-25-14-25 14 5-29L10 37l28-4Z" fill="#e9cd83" stroke="#d7b469" stroke-width="1.5" stroke-linejoin="round"/>${face ? '<circle cx="42" cy="48" r="2.2" fill="#7c654e"/><circle cx="58" cy="48" r="2.2" fill="#7c654e"/><path d="M45 57q5 5 10 0" fill="none" stroke="#7c654e" stroke-width="1.6" stroke-linecap="round"/>' : ''}`, '0 0 100 100');
  const bunny = svg('<path d="M29 40C15 16 23-1 34 11l12 25M48 35C49 6 65 4 64 19l-5 25" fill="#fdf9f0" stroke="#bda9c7" stroke-width="1.6"/><ellipse cx="45" cy="55" rx="26" ry="23" fill="#fdf9f0" stroke="#bda9c7" stroke-width="1.6"/><ellipse cx="30" cy="59" rx="5" ry="3" fill="#efc9cd"/><ellipse cx="60" cy="59" rx="5" ry="3" fill="#efc9cd"/><path d="M36 53v3m17-3v3m-10 4q2 4 5 0" fill="none" stroke="#7f6d87" stroke-width="2" stroke-linecap="round"/>', '0 0 88 88');
  $('#illustration').innerHTML = svg(`
    <ellipse cx="210" cy="261" rx="140" ry="14" fill="#dcd2e2" opacity=".3"/>
    <path d="M98 231c-6-59 5-125 65-153s124-13 150 41 18 129-27 138-102 5-148-1Z" fill="#e8e0ef" opacity=".75"/>
    <g class="flower-sway"><path d="M79 245c5-42 9-82 25-115" fill="none" stroke="#9caa8c" stroke-width="2"/><path d="M86 209c-27 0-30-25-19-26s24 15 19 26M95 180c22-3 29-24 19-26s-25 17-19 26" fill="#bcc7ab"/>
    <g fill="#fffaf0" stroke="#dcd2bd" stroke-width="1"><ellipse cx="105" cy="110" rx="9" ry="18"/><ellipse cx="105" cy="110" rx="9" ry="18" transform="rotate(60 105 126)"/><ellipse cx="105" cy="110" rx="9" ry="18" transform="rotate(120 105 126)"/><ellipse cx="105" cy="110" rx="9" ry="18" transform="rotate(180 105 126)"/><ellipse cx="105" cy="110" rx="9" ry="18" transform="rotate(240 105 126)"/><ellipse cx="105" cy="110" rx="9" ry="18" transform="rotate(300 105 126)"/></g><circle cx="105" cy="126" r="11" fill="#e3c885"/></g>
    <g class="mascot-float"><path d="M171 121c-32-49-26-93-7-92s37 54 37 87m20-4c4-51 29-92 46-79s-9 75-18 91" fill="#fcf8ed" stroke="#aa96b8" stroke-width="1.7"/><path d="M175 95c-13-30-17-49-10-50s17 21 21 47m48 1c7-28 20-47 23-43s-5 29-13 45" fill="#ebc8cf" opacity=".7"/>
    <path d="M146 175c-10-48 11-79 64-81s83 26 75 70c-5 33-38 56-76 54s-56-14-63-43Z" fill="#fcf8ed" stroke="#aa96b8" stroke-width="1.7"/>
    <ellipse cx="170" cy="160" rx="13" ry="7" fill="#ebc8cf" opacity=".75"/><ellipse cx="256" cy="158" rx="13" ry="7" fill="#ebc8cf" opacity=".75"/>
    <path d="M188 146v6m47-7v6" stroke="#78647f" stroke-width="3.8" stroke-linecap="round"/><path d="m207 158 5 3 5-3m-5 3v5m-7-1q3 6 7 1 4 5 8-1" fill="none" stroke="#91798e" stroke-width="1.7" stroke-linecap="round"/>
    <rect x="130" y="179" width="169" height="80" rx="11" fill="#eac9c4" stroke="#cba7ac" stroke-width="1.4" transform="rotate(-6 214 219)"/>
    <path d="m128 187 86 41 79-58m-156 86 58-44m96 29-59-35" fill="none" stroke="#cba7ac" stroke-width="1.2"/>
    <path d="M218 206c-12-12-24 7 1 18 24-15 9-30-1-18Z" fill="#b497c4" transform="rotate(-7 218 215)"/>
    <ellipse cx="152" cy="188" rx="16" ry="10" fill="#fcf8ed" stroke="#aa96b8" stroke-width="1.5" transform="rotate(15 152 188)"/><ellipse cx="282" cy="177" rx="16" ry="10" fill="#fcf8ed" stroke="#aa96b8" stroke-width="1.5" transform="rotate(-20 282 177)"/></g>
    <path class="decor-star" d="m318 85 5 15 16 5-16 5-5 16-5-16-15-5 15-5Z" fill="#cfb7dd"/><path class="decor-star" d="m131 52 3 9 10 3-10 3-3 10-3-10-9-3 9-3Z" fill="#d9c181"/>
    <path d="M318 198q25-12 19-38m-2-1-5 8m5-8 5 6" fill="none" stroke="#b6a2c3" stroke-width="1.5" stroke-linecap="round"/><circle cx="305" cy="235" r="3" fill="#cdb8da"/><circle cx="127" cy="82" r="2" fill="#d9c181"/>
  `, '40 0 330 285');

  const params = new URLSearchParams(location.search);
  const mode = params.get('test') === '1' ? 'test' : 'real';
  const invite = params.get('invite') || '';
  const key = `little-things:v1:${mode === 'test' ? 'test' : invite || 'missing'}`;
  let storageWorks = true, questions = [], state, busy = false, moves = 0, toastTimer;
  const fresh = () => ({version:1, run_id:crypto.randomUUID(), step:0, answers:{}, caught:0, gameSkipped:false, revising:false, submitted:false});
  try { state = JSON.parse(localStorage.getItem(key)); } catch { storageWorks = false; }
  if (!state || state.version !== 1 || !Number.isInteger(state.step) || state.step < 0 || state.step > 13 || !state.answers || typeof state.answers !== 'object' || !/^[a-f0-9-]{36}$/.test(state.run_id || '')) state = fresh();
  state.caught = Math.max(0, Math.min(5, Number(state.caught) || 0));
  if (mode === 'test') $('#mode-badge').hidden = false;
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { storageWorks = false; }
    if (!storageWorks) { $('#privacy-note').textContent = 'Браузер не сохраняет черновик. Не закрывай эту вкладку до отправки.'; $('#privacy-note').classList.add('saved-warning'); }
  }
  function toast(message) { clearTimeout(toastTimer); $('#toast').textContent = message; $('#toast').hidden = false; toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 4000); }
  function card(markup, focus = true) {
    $('#screen').innerHTML = `<div class="screen-enter">${markup}</div>`;
    if (focus) { const heading = $('#screen h2'); if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); } }
  }
  function progress(index, chapter) {
    $('#chapter').textContent = chapter.toLocaleUpperCase('ru');
    $('#step-count').textContent = `${String(Math.min(index+1,12)).padStart(2,'0')} / 12`;
    $('#progress-fill').style.width = `${index / 12 * 100}%`;
    $('.progress-track').setAttribute('aria-valuenow', index);
  }
  function go(step) { state.step = step; save(); render(); if (matchMedia('(max-width:760px)').matches) $('.quest-side').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth', block:'start'}); }
  const indexForStep = (step) => step > 7 ? step - 1 : step;
  const stepForIndex = (index) => index > 6 ? index + 1 : index;
  function getAnswer(q) {
    if (q.type === 'text' || q.type === 'consent') return typeof state.answers[q.id] === 'string' ? state.answers[q.id] : '';
    const a = state.answers[q.id];
    if (!a || !Array.isArray(a.selected) || typeof a.other !== 'string') return {selected:[], other:''};
    return {selected:a.selected.filter(v => q.options.includes(v)), other:a.other.slice(0,500)};
  }
  const number = (index, label = 'МАЛЕНЬКИЙ ВОПРОС') => `<span class="question-number"><span class="number-dash"></span>${label} ${String(index+1).padStart(2,'0')}</span>`;
  function navigation(next = 'Дальше', canSkip = true) {
    return `<div class="nav-row"><button class="back-button" id="back">${backArrow}Назад</button><div class="next-group">${canSkip?'<button class="skip-button" id="skip">Пропустить</button>':''}<button class="btn btn-primary" id="next">${state.revising?'К проверке':next}${arrow}</button></div></div>`;
  }
  function bindNav(q) {
    $('#back').onclick = () => { if (state.revising) { state.revising=false; go(13); } else go(state.step-1); };
    $('#next').onclick = () => {
      const a = getAnswer(q);
      if (typeof a === 'object' && a.selected.includes(q.other) && !a.other.trim()) { toast('Напиши свой вариант или убери его из выбранных.'); $('#other-input').focus(); return; }
      if (state.revising) { state.revising=false; go(13); } else go(state.step+1);
    };
    const skip = $('#skip');
    if (skip) skip.onclick = () => { state.answers[q.id] = q.type === 'text' ? '' : {selected:[],other:''}; if(state.revising) {state.revising=false;go(13);} else go(state.step+1); };
  }
  function renderWelcome() {
    progress(0, 'Привет, это для тебя');
    card(`<div class="welcome-icon">${bunny}</div><h2 class="welcome-title">Ответишь на несколько вопросов?</h2><p class="question-hint">Это маленькое путешествие по твоим<br>«люблю». Без правильных ответов<br>и совсем без спешки.</p><div class="time-pill">${svg('<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.5"/>')}около 5 минут · 12 вопросов · 1 мини-игра</div><div class="welcome-actions"><button id="yes" class="btn btn-primary">Да, давай${arrow}</button><button id="no" class="btn btn-secondary no-button">Нет</button></div><p class="welcome-footnote" id="no-hint">Можно выбирать несколько вариантов и пропускать вопросы.</p><button id="exit" class="exit-button">Может быть, в другой раз — выйти</button>`, false);
    $('#yes').onclick = () => { state.answers.consent='Да'; go(1); };
    const dodge = () => { moves++; const offsets = [[-12,5],[13,-8],[-7,-5],[0,0]]; const [x,y] = offsets[(moves-1)%4]; $('#no').style.transform = `translate(${x}px,${y}px) scale(${Math.max(.78,1-moves*.04)})`; $('#no-hint').textContent = ['Кажется, «нет» немножко стесняется.','Ладно-ладно. Выйти всегда можно по ссылке ниже.','Никакого давления. Возвращайся, когда захочешь.'][Math.min(moves-1,2)]; };
    $('#no').onclick = dodge;
    $('#no').onpointerenter = event => { if (event.pointerType === 'mouse' && moves < 2) dodge(); };
    $('#exit').onclick = renderExit;
  }
  const flavorIcons = [
    '<circle cx="17" cy="17" r="12" fill="#ecd6b5" stroke="#b69b7f"/><path d="M25 6q-4 3-1 7 3 2 6 0" fill="#fffdfa"/><g fill="#a28aa9"><circle cx="13" cy="12" r="2"/><circle cx="21" cy="20" r="2"/><circle cx="12" cy="23" r="1.5"/></g>',
    '<path d="m10 11 15 2-2 17-17-2Z" fill="#ddd5e9" stroke="#a692b8"/><path d="m11 5 14 2-1 7-14-2Z" fill="#b8a2cd"/><g fill="#fffdf8"><circle cx="15" cy="9" r=".8"/><circle cx="20" cy="10" r=".8"/></g><path d="m12 21 2-2m4 6 2-2" stroke="#a692b8"/>',
    '<path d="M6 23C1 11 20 2 28 11s-9 25-22 12Z" fill="#ecd58a" stroke="#bba56a"/><path d="M8 22c-3-8 11-16 17-10" fill="none" stroke="#fff4c4" stroke-width="2"/><path d="M25 10q5-7 8-6-1 7-8 6" fill="#9bad84"/>',
    '<path d="M7 29C26 28 31 19 23 11c-8-3-8 15-16 18Z" fill="#d6989c" stroke="#bd7f86"/><path d="M21 11c2-6 6-8 8-7m-10 9 5 1 2-3" fill="none" stroke="#9ca77e" stroke-width="2" stroke-linecap="round"/>'
  ];
  function renderQuestion() {
    const index = indexForStep(state.step), q = questions[index];
    if (!q) { go(0); return; }
    progress(index, q.chapter);
    const a = getAnswer(q); state.answers[q.id]=a;
    let content = '';
    if (q.type === 'text') {
      content = `<textarea id="text-answer" class="text-field" maxlength="2000" rows="5" aria-label="${escape(q.title)}" placeholder="${escape(q.placeholder)}">${escape(a)}</textarea><p class="char-count"><span id="char-count">${a.length}</span> / 2000</p>`;
    } else {
      content += `<p class="selection-label">${svg('<rect x="4" y="4" width="12" height="12" rx="3" fill="none" stroke="currentColor"/><path d="m7 10 2 2 5-5m5 1v12H8" fill="none" stroke="currentColor" stroke-linecap="round"/>')}Можно выбрать несколько</p>`;
      if (q.type === 'palette') {
        content += '<div class="palette">' + q.options.filter(v=>v!==q.other).map((v,i) => `<button class="swatch-option" data-value="${escape(v)}" aria-pressed="${a.selected.includes(v)}"><span class="swatch" style="--swatch:${q.colors[i]}"></span><span>${escape(v)}</span></button>`).join('') + `</div><button class="option custom-color" data-value="${escape(q.other)}" aria-pressed="${a.selected.includes(q.other)}">＋ Свой оттенок<span class="check"></span></button>`;
      } else {
        const dense = q.id === 'flowers' || q.id === 'desserts', long = q.id === 'gifts';
        content += `<div class="options ${dense?'dense-options':''} ${long?'long-options':''}">` + q.options.map((v,i) => `<button class="option ${q.id==='tastes'?'flavor-option':''}" data-value="${escape(v)}" aria-pressed="${a.selected.includes(v)}">${q.id==='tastes'?svg(flavorIcons[i],'0 0 36 36','flavor-icon'):''}<span>${escape(v)}</span><span class="check" aria-hidden="true"></span></button>`).join('') + '</div>';
      }
      if (q.other) content += `<div class="other-area" id="other-area" ${a.selected.includes(q.other)?'':'hidden'}><label for="other-input">Какой именно? Расскажи своими словами</label><input id="other-input" class="text-field" type="text" maxlength="500" autocomplete="off" placeholder="Твой вариант…" value="${escape(a.other)}"></div>`;
      content += '<p class="choice-reaction" id="choice-reaction"></p>';
    }
    card(`${number(index)}<h2>${escape(q.title)}</h2><p class="question-hint">${escape(q.hint)}</p>${content}${navigation(index===11?'Посмотреть ответы':'Дальше')}`);
    if (q.type === 'text') {
      $('#text-answer').oninput = event => { state.answers[q.id]=event.target.value; $('#char-count').textContent=event.target.value.length; save(); };
    } else {
      const updateReaction = () => { const count=getAnswer(q).selected.length; $('#choice-reaction').textContent=count ? `${count === 1 ? 'Уже что-то узнаём о тебе.' : count < 4 ? 'Прекрасно сочетается. Продолжим?' : 'В твоём мире столько всего интересного.'} Выбрано: ${count}` : ''; };
      updateReaction();
      $('#screen').querySelectorAll('[data-value]').forEach(button => {
        button.onclick = () => {
          const answer = getAnswer(q), value=button.dataset.value;
          if (answer.selected.includes(value)) answer.selected=answer.selected.filter(v=>v!==value);
          else { if(value===q.exclusive) answer.selected=[]; else answer.selected=answer.selected.filter(v=>v!==q.exclusive); answer.selected.push(value); }
          if (!answer.selected.includes(q.other)) answer.other='';
          state.answers[q.id]=answer;
          $('#screen').querySelectorAll('[data-value]').forEach(b=>b.setAttribute('aria-pressed',answer.selected.includes(b.dataset.value)));
          if (q.other) { $('#other-area').hidden=!answer.selected.includes(q.other); $('#other-input').value=answer.other; }
          updateReaction(); save();
        };
      });
      if (q.other) $('#other-input').oninput = event => { state.answers[q.id].other=event.target.value; save(); };
    }
    bindNav(q); save();
  }
  function celebrate(container) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    for(let i=0;i<24;i++) { const p=document.createElement('i'); p.className='particle'; p.style.setProperty('--confetti',['#c6aed9','#e9c5ce','#dfce95','#b9c9ab'][i%4]); p.style.setProperty('--dx',`${(Math.random()-.5)*340}px`); p.style.setProperty('--dy',`${(Math.random()-.5)*340}px`); p.style.setProperty('--rotation',`${Math.random()*600}deg`); p.style.animationDelay=`${Math.random()*.15}s`; container.append(p); setTimeout(()=>p.remove(),1900); }
  }
  const positions = [[12,19],[66,60],[32,55],[65,12],[18,66],[46,26],[70,45]];
  function renderGame(focus = true) {
    progress(7,'Пауза на маленькое чудо');
    card(`${number(6,'МИНИ-ИГРА ПОСЛЕ ВОПРОСА')}<h2>Собери немного<br>волшебства.</h2><p class="question-hint">Поймай пять звёздочек простыми нажатиями.<br>Никуда не торопимся — они подождут.</p><div class="game-field" id="game-field"></div><div class="game-dots" aria-live="polite">${Array.from({length:5},(_,i)=>`<span class="game-dot ${i<state.caught?'filled':''}"></span>`).join('')}<span id="game-count">${state.caught} / 5 поймано</span></div>${navigation(state.caught===5?'Продолжить':'Дальше',true)}`,focus);
    if (state.caught>=5) {
      $('#game-field').innerHTML=`<div class="game-complete">${star()}<p>Твоё маленькое созвездие.</p><small>Пусть сегодня будет чуть больше чудес.</small></div>`;
    } else {
      const [x,y]=positions[state.caught];
      $('#game-field').innerHTML=`<button class="catch-star" id="catch-star" aria-label="Поймать звезду ${state.caught+1} из 5" style="--star-x:${x}%;--star-y:${y}%">${star()}</button>`;
      $('#catch-star').onclick = () => { state.caught++; save(); renderGame(false); if(state.caught===5) {celebrate($('#game-field')); $('#next').focus({preventScroll:true});} else $('#catch-star').focus({preventScroll:true}); };
    }
    $('#back').onclick=()=>go(6);
    $('#skip').textContent=state.caught===5?'Пропустить':'Пропустить игру';
    $('#skip').onclick=()=>{state.gameSkipped=state.caught<5;go(8);};
    $('#next').onclick=()=>{if(state.caught<5){toast('Поймай оставшиеся звёздочки или нажми «Пропустить игру».');return;}go(8);};
  }
  function answerText(q) { const a=getAnswer(q); if(typeof a==='string')return a||'Вопрос пропущен'; return a.selected.map(v=>v===q.other&&a.other?`${v}: ${a.other}`:v).join(', ')||'Вопрос пропущен'; }
  function renderReview() {
    progress(12,'Твоя маленькая история');
    card(`${number(11,'ПОЧТИ ГОТОВО ·')}<h2>Всё похоже на тебя?</h2><p class="question-hint">Вот что мы собрали. Можно что-нибудь изменить или оставить всё как есть.</p><div class="review-list">${questions.map((q,i)=>`<div class="review-item"><span class="review-index">${String(i+1).padStart(2,'0')}</span><div class="review-content"><p class="review-question">${escape(q.title)}</p><p class="review-answer">${escape(answerText(q))}</p></div>${i?`<button class="review-edit" data-edit="${i}" aria-label="Изменить ответ на вопрос ${i+1}">Изменить</button>`:''}</div>`).join('')}</div><div class="consent-box">${mode==='test'?'Это тестовое прохождение. ':''}Нажимая «Отправить ответы», ты передашь эти ответы создателю квиза. Они сохранятся в его облачной базе Supabase${mode==='test'?' отдельно от настоящих результатов':''}. До нажатия этой кнопки ответы хранятся только в твоём браузере.</div><div id="submit-error" class="inline-error" role="alert" hidden></div><button id="submit" class="btn btn-primary submit-button">Отправить ответы${arrow}</button><button id="review-back" class="back-button">${backArrow}Вернуться к последнему вопросу</button>`);
    $('#screen').querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>{state.revising=true;go(stepForIndex(Number(button.dataset.edit)));});
    $('#review-back').onclick=()=>go(12);
    $('#submit').onclick=submit;
  }
  async function submit() {
    if(busy)return;
    busy=true;$('#submit').disabled=true;$('#submit').textContent='Отправляем маленькую историю…';$('#submit-error').hidden=true;
    const answers=Object.fromEntries(questions.map(q=>[q.id,getAnswer(q)]));
    try {
      await QuestBackend.submit({mode,invite,run_id:state.run_id,answers});
      state.submitted=true;state.answers={};save();renderSuccess();
    } catch(error) {
      $('#submit-error').hidden=false;$('#submit-error').textContent=error instanceof TypeError||error.name==='TimeoutError'?'Не удалось связаться с сервисом сохранения. Ответы остались в браузере. Попробуй отправить ещё раз, когда связь восстановится.':error.message;
      $('#submit').disabled=false;$('#submit').innerHTML=`Отправить ответы${arrow}`;
    } finally {busy=false;}
  }
  function renderSuccess() {
    progress(12,'Маленький квест завершён');document.body.classList.add('mobile-compact');
    card(`<div class="center-screen"><div class="success-icon">${bunny}</div><span class="question-number">ТВОЯ ИСТОРИЯ ДОБРАЛАСЬ</span><h2>Спасибо, что прошла этот маленький квест!</h2><p class="question-hint">Теперь в мире есть кто-то, кто знает<br>чуть больше о том, что ты любишь.</p><div class="success-divider"></div><p class="handwritten">Пусть хорошее случается<br>даже в самых маленьких вещах.</p><p class="small-note">Ответы успешно сохранены. Можно закрыть вкладку.</p>${mode==='test'?'<button id="restart" class="btn btn-secondary">Пройти тест ещё раз</button>':''}</div>`);
    celebrate($('#question-card'));
    if(mode==='test')$('#restart').onclick=()=>{state=fresh();save();document.body.classList.remove('mobile-compact');init();};
  }
  function renderExit() {
    card(`<div class="center-screen"><div class="success-icon">${bunny}</div><h2>В другой раз —<br>тоже хороший ответ.</h2><p class="question-hint">Ничего не отправлено.<br>Можно спокойно закрыть эту вкладку.</p><button class="btn btn-secondary" id="return">Я всё-таки останусь</button></div>`);
    $('#return').onclick=renderWelcome;
  }
  function renderUnavailable(status) {
    progress(0,'Маленькая пауза');
    if(status==='paused') { card(`<div class="center-screen"><div class="success-icon">${bunny}</div><h2>Маленький квест<br>пока отдыхает.</h2><p class="question-hint">Создатель временно отключил приём ответов. Загляни чуть позже.</p></div>`); return; }
    card(`<div class="center-screen"><div class="success-icon">${bunny}</div><h2>${status==='used'?'У этой истории<br>уже есть финал.':'Кажется, не хватает<br>приглашения.'}</h2><p class="question-hint">${status==='used'?'По этой одноразовой ссылке ответы уже отправлены. Для нового прохождения попроси создателя прислать другую.':'Открой полную ссылку, которую прислал создатель квиза. Если она не работает, попроси новое приглашение.'}</p><p class="handwritten">Хорошим историям — своё время.</p></div>`);
  }
  function render() {
    document.body.classList.toggle('mobile-compact',state.step!==0);
    if(state.submitted){renderSuccess();return;}
    if(state.step===0)renderWelcome();else if(state.step===7)renderGame();else if(state.step===13)renderReview();else renderQuestion();
  }
  async function init() {
    save();
    try {
      const session=await QuestBackend.session({mode,invite,run_id:state.run_id});
      if(session.status==='completed'){state.submitted=true;state.answers={};save();renderSuccess();return;}
      if(session.status!=='active'){renderUnavailable(session.status);return;}
      questions=session.questions;
      // The server is authoritative after restore or a lost submission response.
      state.submitted=false;
      if(state.step>0)state.answers.consent='Да';
      render();
    } catch(error) {
      card(`<div class="center-screen"><div class="success-icon">${bunny}</div><h2>Возьмём маленькую паузу?</h2><p class="question-hint">${!QuestBackend.configured()?'Создатель ещё завершает подключение сайта.':'Сервис сохранения пока не отвечает. Если ты уже начала, твой черновик остался в этом браузере.'}</p><button class="btn btn-primary" id="retry">Попробовать снова${arrow}</button></div>`);
      $('#retry').onclick=init;
    }
  }
  $('.brand').onclick=event=>{event.preventDefault();if(questions.length&&!state.submitted){toast('Ты на месте. Все выбранные ответы сохраняются.');}else location.reload();};
  init();
})();
