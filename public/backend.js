/* Supabase HTTP API. No SDK, analytics, cookies or background draft uploads. */
(() => {
  'use strict';
  const config = window.LITTLE_THINGS_CONFIG || {};
  const url = String(config.supabaseUrl || '').replace(/\/$/, '');
  const apiKey = String(config.publishableKey || '');
  const storageKey = `little-things:owner:${url}`;
  let session = null, refreshPromise = null;
  try { session = JSON.parse(sessionStorage.getItem(storageKey)); } catch {}

  function configured() {
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) return false;
    if (apiKey.startsWith('sb_publishable_')) return true;
    try {
      const part = apiKey.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(part)).role === 'anon';
    } catch { return false; }
  }
  function saveSession(value) {
    session = value;
    try { if (value) sessionStorage.setItem(storageKey, JSON.stringify(value)); else sessionStorage.removeItem(storageKey); } catch {}
  }
  async function request(path, body, accessToken) {
    if (!configured()) throw new Error('Сайт ещё не подключён к Supabase. Создателю нужно завершить настройку проекта.');
    const headers = {apikey: apiKey, 'Content-Type': 'application/json'};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const response = await fetch(`${url}${path}`, {
      method: 'POST', headers, body: JSON.stringify(body), credentials: 'omit',
      referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(25000)
    });
    let data;
    try { data = await response.json(); } catch { throw new Error('Сервис сохранения пока не отвечает. Попробуй ещё раз позже.'); }
    if (!response.ok || data?.error) {
      const error = new Error(data?.message || data?.error_description || (typeof data?.error === 'string' ? data.error : '') || 'Не удалось выполнить запрос.');
      error.status = response.status; error.code = data?.code;
      throw error;
    }
    return data;
  }
  async function ownerToken() {
    if (!session?.access_token) throw new Error('Войди в аккаунт владельца.');
    if ((session.expires_at || 0) <= Date.now() / 1000 + 45) {
      if (!refreshPromise) refreshPromise = request('/auth/v1/token?grant_type=refresh_token', {refresh_token: session.refresh_token})
        .then(next => { saveSession({...next, expires_at: Math.floor(Date.now()/1000) + next.expires_in}); })
        .catch(error => { saveSession(null); throw error; }).finally(() => { refreshPromise = null; });
      await refreshPromise;
    }
    return session.access_token;
  }
  async function rpc(name, args = {}, owner = false) {
    return request(`/rest/v1/rpc/${name}`, args, owner ? await ownerToken() : null);
  }
  window.QuestBackend = Object.freeze({
    configured,
    session: ({mode, invite, run_id}) => rpc('quiz_session', {p_mode: mode, p_invite: invite || '', p_run_id: run_id}),
    submit: ({mode, invite, run_id, answers}) => rpc('quiz_submit', {p_mode: mode, p_invite: invite || '', p_run_id: run_id, p_answers: answers}),
    async login(email, password) {
      const next = await request('/auth/v1/token?grant_type=password', {email, password});
      saveSession({...next, expires_at: Math.floor(Date.now()/1000) + next.expires_in});
      try { await rpc('quiz_owner_data', {}, true); } catch (error) { saveSession(null); throw error; }
    },
    async logout() {
      try { if (session?.access_token) await request('/auth/v1/logout', {}, session.access_token); } finally { saveSession(null); }
    },
    signedIn: () => Boolean(session?.access_token),
    ownerData: () => rpc('quiz_owner_data', {}, true),
    createLink: () => rpc('quiz_create_link', {}, true),
    setEnabled: enabled => rpc('quiz_set_enabled', {p_enabled: enabled}, true),
    setupOwner: (secret,email,password) => request('/functions/v1/owner-setup', {secret,email,password})
  });
})();
