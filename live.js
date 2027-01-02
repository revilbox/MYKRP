(function(){
  'use strict';

  // ▼ ВСТАВЬТЕ URL ВАШЕГО БЭКЕНДА (без слэша в конце)
  const BACKEND = 'https://mykrp-backand-production.up.railway.app';
  const STORAGE_KEY = 'mukrp_discord_auth';

  function getToken(){
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return s && s.access_token ? s.access_token : null;
    } catch { return null; }
  }

  function pageLabel(path){
    if (!path || path === '/MYKRP/' || path === '/MYKRP/index.html' || path === '/MYKRP') return 'Главная';
    if (path.includes('/rules')) return 'Правила';
    if (path.includes('/studentapplication')) return 'Заявка на поступление';
    if (path.includes('/applicationforadministrator')) return 'Заявка в администрацию';
    if (path.includes('/admin')) return 'Админ-панель';
    return path;
  }

  let ws = null;
  let wsToken = null;
  let pingTimer = null;
  let reconnectTimer = null;
  let closedByUser = false;

  function injectStyles(){
    if (document.getElementById('mukrp-live-style')) return;
    const s = document.createElement('style');
    s.id = 'mukrp-live-style';
    s.textContent = `
      @keyframes mukrpToastIn{from{transform:translateY(16px) scale(.96);opacity:0}to{transform:none;opacity:1}}
      @keyframes mukrpAdminShine{0%{background-position:0% 50%}100%{background-position:300% 50%}}
      .mukrp-toast{
        position:fixed;bottom:24px;right:24px;
        width:380px;max-width:calc(100vw - 48px);
        background:#0a0a0a;border:1px solid #2d2d2d;border-left:3px solid #3b82f6;
        border-radius:10px;padding:16px 18px;
        display:flex;gap:14px;
        z-index:2147483647;
        font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;
        color:#e8ecf3;
        box-shadow:0 18px 40px -14px rgba(0,0,0,.9);
        animation:mukrpToastIn .28s ease;
        cursor:pointer;
      }
      .mukrp-toast.is-admin{border-left-color:#fbbf24}
      .mukrp-toast-avatar{
        width:44px;height:44px;border-radius:50%;
        border:1px solid #2d2d2d;flex-shrink:0;object-fit:cover;display:block;
      }
      .mukrp-toast-body{flex:1;min-width:0}
      .mukrp-toast-head{display:flex;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap}
      .mukrp-toast-name{font-weight:600;font-size:14px;color:#b4bccb}
      .mukrp-toast-name.admin-name{
        background:linear-gradient(90deg,#fbbf24,#f472b6,#a78bfa,#38bdf8,#fbbf24);
        background-size:300% 100%;
        -webkit-background-clip:text;background-clip:text;
        color:transparent;
        animation:mukrpAdminShine 4s linear infinite;
        font-weight:700;
      }
      .mukrp-toast-crown{font-size:13px;line-height:1;filter:drop-shadow(0 0 4px rgba(251,191,36,.8))}
      .mukrp-toast-role{
        font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;
        color:#fbbf24;background:rgba(251,191,36,.1);
        border:1px solid rgba(251,191,36,.35);
        padding:2px 6px;border-radius:4px;
      }
      .mukrp-toast-text{font-size:15px;line-height:1.5;color:#e8ecf3;word-wrap:break-word}
    `;
    document.head.appendChild(s);
  }

  function toast(from, text){
    const isAdmin = !!(from && from.is_admin);
    const card = document.createElement('div');
    card.className = 'mukrp-toast' + (isAdmin ? ' is-admin' : '');

    const av = document.createElement('img');
    av.className = 'mukrp-toast-avatar';
    av.alt = '';
    av.src = (from && from.avatar_url) || 'https://cdn.discordapp.com/embed/avatars/0.png';
    card.appendChild(av);

    const body = document.createElement('div');
    body.className = 'mukrp-toast-body';

    const head = document.createElement('div');
    head.className = 'mukrp-toast-head';

    if (isAdmin) {
      const crown = document.createElement('span');
      crown.className = 'mukrp-toast-crown';
      crown.textContent = '👑';
      head.appendChild(crown);
    }

    const name = document.createElement('span');
    name.className = 'mukrp-toast-name' + (isAdmin ? ' admin-name' : '');
    name.textContent = (from && (from.display || from.username)) || 'Пользователь';
    head.appendChild(name);

    if (isAdmin) {
      const role = document.createElement('span');
      role.className = 'mukrp-toast-role';
      role.textContent = 'Администрация';
      head.appendChild(role);
    }

    body.appendChild(head);

    const txt = document.createElement('div');
    txt.className = 'mukrp-toast-text';
    txt.textContent = text;
    body.appendChild(txt);

    card.appendChild(body);
    card.addEventListener('click', () => card.remove());
    document.body.appendChild(card);
    setTimeout(() => card.remove(), 12000);
  }

  function closeWs(){
    if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
    if (ws) { try { ws.close(); } catch {} ws = null; wsToken = null; }
  }

  function scheduleReconnect(){
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, 5000);
  }

  function connect(){
    const token = getToken();
    if (!token) { closeWs(); return; }
    if (ws && ws.readyState <= 1 && wsToken === token) return;

    closeWs();
    const page = encodeURIComponent(pageLabel(location.pathname));
    const url = BACKEND.replace(/^http/, 'ws').replace(/\/$/, '')
      + '/ws?token=' + encodeURIComponent(token)
      + '&page=' + page;

    let w;
    try { w = new WebSocket(url); } catch { scheduleReconnect(); return; }
    ws = w;
    wsToken = token;

    w.onopen = () => {
      pingTimer = setInterval(() => {
        if (w.readyState === 1) w.send(JSON.stringify({ type: 'ping' }));
      }, 25000);
    };

    w.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'message') {
        toast(m.from, m.text);
      }
    };

    w.onclose = () => {
      if (ws === w) { ws = null; wsToken = null; }
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      if (!closedByUser) scheduleReconnect();
    };

    w.onerror = () => { try { w.close(); } catch {} };
  }

  document.addEventListener('mukrp:auth', (e) => {
    const user = e.detail;
    if (user) {
      closedByUser = false;
      connect();
    } else {
      closedByUser = true;
      closeWs();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && getToken()) {
      closedByUser = false;
      if (!ws || ws.readyState > 1) connect();
    }
  });

  injectStyles();
  connect();
})();
