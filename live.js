(function(){
  'use strict';

  // ▼ ВСТАВЬТЕ СЮДА URL ВАШЕГО БЭКЕНДА (без слэша в конце)
  const BACKEND = 'https://mykrp-backand-production.up.railway.app';

  const STORAGE_KEY = 'mukrp_discord_auth';

  function getToken(){
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return s && s.access_token ? s.access_token : null;
    } catch { return null; }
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
    s.textContent = '@keyframes mukrpToastIn{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}';
    document.head.appendChild(s);
  }

  function toast(prefix, text){
    const d = document.createElement('div');
    d.style.cssText = [
      'position:fixed',
      'bottom:24px',
      'right:24px',
      'max-width:340px',
      'background:#0a0a0a',
      'border:1px solid #2d2d2d',
      'border-left:3px solid #3b82f6',
      'color:#e8ecf3',
      'padding:14px 18px',
      'border-radius:8px',
      'z-index:2147483647',
      'font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif',
      'box-shadow:0 12px 30px -12px rgba(0,0,0,.85)',
      'animation:mukrpToastIn .25s ease',
      'cursor:pointer'
    ].join(';');
    const b = document.createElement('b');
    b.textContent = prefix;
    b.style.cssText = 'display:block;font-size:11px;text-transform:uppercase;letter-spacing:.7px;color:#848d9e;margin-bottom:4px';
    const t = document.createElement('div');
    t.textContent = text;
    d.appendChild(b);
    d.appendChild(t);
    d.addEventListener('click', () => d.remove());
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 9000);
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
    if (ws && ws.readyState <= 1 && wsToken === token) return; // уже подключаемся/подключены

    closeWs();
    const url = BACKEND.replace(/^http/, 'ws').replace(/\/$/, '') + '/ws?token=' + encodeURIComponent(token);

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
        if (m.from === 'admin') {
          toast('Администрация', m.text);
        } else {
          toast(m.from.display || m.from.username || 'Пользователь', m.text);
        }
      }
    };

    w.onclose = () => {
      if (ws === w) { ws = null; wsToken = null; }
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      if (!closedByUser) scheduleReconnect();
    };

    w.onerror = () => { try { w.close(); } catch {} };
  }

  // Реагируем на вход/выход через Discord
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

  // При возврате на вкладку — проверить живость соединения
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && getToken()) {
      closedByUser = false;
      if (!ws || ws.readyState > 1) connect();
    }
  });

  injectStyles();
  connect();
})();
