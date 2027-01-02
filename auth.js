(()=>{
  const CLIENT_ID = '1588505696268189789';
  const STORAGE_KEY = 'mukrp_discord_auth';
  const PENDING_KEY = 'mukrp_discord_pending';
  const API = 'https://discord.com/api';

  const basePath = location.pathname
    .replace(/\/(bid|sms)(\/.*)?$/i, '/')
    .replace(/\/rules(\/.*)?$/i, '/')
    .replace(/\/admin(\/.*)?$/i, '/')
    .replace(/\/studentapplication(\/.*)?$/i, '/')
    .replace(/\/applicationforadministrator(\/.*)?$/i, '/')
    .replace(/\/index\.html$/i, '/')
    .replace(/\/{2,}/g, '/');
  const REDIRECT_URI = location.origin + basePath;

  const store = {
    get(){ try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; } },
    set(d){ localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); },
    clear(){ localStorage.removeItem(STORAGE_KEY); }
  };

  function b64url(buf){
    return btoa(String.fromCharCode(...new Uint8Array(buf)))
      .replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }

  async function pkce(){
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    return { verifier, challenge: b64url(digest) };
  }

  async function exchange(code, verifier){
    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: verifier
    });
    const r = await fetch(`${API}/oauth2/token`, {
      method:'POST',
      headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body
    });
    if(!r.ok) throw new Error('token exchange failed');
    return r.json();
  }

  async function refresh(rt){
    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: 'refresh_token',
      refresh_token: rt
    });
    const r = await fetch(`${API}/oauth2/token`, {
      method:'POST',
      headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body
    });
    if(!r.ok) throw new Error('refresh failed');
    return r.json();
  }

  async function fetchUser(at){
    const r = await fetch(`${API}/users/@me`, {
      headers:{ Authorization: `Bearer ${at}` }
    });
    if(!r.ok) throw new Error('user fetch failed');
    return r.json();
  }

  function packUser(u){
    return {
      id: u.id,
      username: u.username,
      global_name: u.global_name || '',
      avatar: u.avatar || '',
      display: u.global_name || u.username
    };
  }

  async function handleCallback(){
    const p = new URLSearchParams(location.search);
    const code = p.get('code');
    if(!code) return false;

    let pending = null;
    try { pending = JSON.parse(localStorage.getItem(PENDING_KEY)); } catch {}
    if(!pending || !pending.verifier){
      history.replaceState({}, '', location.pathname);
      return false;
    }

    try{
      const t = await exchange(code, pending.verifier);
      const u = await fetchUser(t.access_token);
      store.set({
        access_token: t.access_token,
        refresh_token: t.refresh_token || '',
        expires_at: Date.now() + (t.expires_in || 604800) * 1000,
        user: packUser(u)
      });
      localStorage.removeItem(PENDING_KEY);
      const back = pending.returnTo;
      history.replaceState({}, '', location.pathname);
      if(back && back !== location.pathname + location.search){
        location.replace(back);
        return true;
      }
      return true;
    }catch(err){
      console.warn('Discord auth error:', err);
      localStorage.removeItem(PENDING_KEY);
      history.replaceState({}, '', location.pathname);
      return false;
    }
  }

  async function ensureSession(){
    const s = store.get();
    if(!s || !s.access_token) return null;
    if(s.expires_at && Date.now() < s.expires_at - 60000) return s;

    if(s.refresh_token){
      try{
        const t = await refresh(s.refresh_token);
        const u = await fetchUser(t.access_token);
        const upd = {
          access_token: t.access_token,
          refresh_token: t.refresh_token || s.refresh_token,
          expires_at: Date.now() + (t.expires_in || 604800) * 1000,
          user: packUser(u)
        };
        store.set(upd);
        return upd;
      }catch{
        store.clear();
        return null;
      }
    }
    store.clear();
    return null;
  }

  function avatarUrl(u){
    if(!u) return '';
    if(u.avatar) return `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64`;
    const def = (Number((BigInt(u.id) >> 22n) % 6n));
    return `https://cdn.discordapp.com/embed/avatars/${def}.png`;
  }

  function closeAllMenus(){
    document.querySelectorAll('.auth-user-wrap.open').forEach(w=>{
      w.classList.remove('open');
      const t = w.querySelector('.auth-user-btn');
      if(t) t.setAttribute('aria-expanded','false');
    });
  }

  function render(session){
    const user = session ? session.user : null;
    document.querySelectorAll('.auth-slot').forEach(el=>{
      if(user){
        el.innerHTML = `
          <div class="auth-user-wrap">
            <button type="button" class="auth-user-btn" aria-haspopup="true" aria-expanded="false">
              <img src="${avatarUrl(user)}" alt="">
              <span class="auth-name">${user.display}</span>
              <svg class="auth-caret" width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <div class="auth-menu" role="menu">
              <button type="button" class="auth-menu-item" data-auth="logout" role="menuitem">Выйти</button>
            </div>
          </div>
        `;
      }else{
        el.innerHTML = `<button type="button" class="auth-btn" data-auth="login">Войти через Discord</button>`;
      }
    });
    document.dispatchEvent(new CustomEvent('mukrp:auth', { detail: user }));
  }

  async function login(){
    const { verifier, challenge } = await pkce();
    const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(PENDING_KEY, JSON.stringify({
      verifier, state, returnTo: location.pathname + location.search
    }));

    const url = new URL('https://discord.com/oauth2/authorize');
    url.searchParams.set('client_id', CLIENT_ID);
    url.searchParams.set('redirect_uri', REDIRECT_URI);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'identify');
    url.searchParams.set('code_challenge', challenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('state', state);
    location.href = url.toString();
  }

  document.addEventListener('click', e=>{
    const actionBtn = e.target.closest('[data-auth]');
    if(actionBtn){
      const act = actionBtn.dataset.auth;
      if(act === 'login'){ login(); return; }
      if(act === 'logout'){
        closeAllMenus();
        store.clear();
        render(null);
        return;
      }
    }
    const trigger = e.target.closest('.auth-user-btn');
    if(trigger){
      const wrap = trigger.closest('.auth-user-wrap');
      if(wrap){
        const willOpen = !wrap.classList.contains('open');
        closeAllMenus();
        if(willOpen){
          wrap.classList.add('open');
          trigger.setAttribute('aria-expanded','true');
        }
      }
      return;
    }
    if(!e.target.closest('.auth-menu')) closeAllMenus();
  });

  document.addEventListener('keydown', e=>{
    if(e.key === 'Escape') closeAllMenus();
  });

  window.MukrpAuth = {
    login,
    logout(){ store.clear(); render(null); },
    getUser(){ const s = store.get(); return s ? s.user : null; },
    async init(){
      await handleCallback();
      const s = await ensureSession();
      render(s);
      return s ? s.user : null;
    }
  };

  window.addEventListener('DOMContentLoaded', ()=>MukrpAuth.init());
})();
