(function(){
  'use strict';

  const BACKEND = 'https://mykrp-backand-production.up.railway.app';
  const STORAGE_KEY = 'mukrp_discord_auth';
  const ADMIN_FLAG_KEY = 'mukrp_is_admin';

  function getToken(){
    try { const s = JSON.parse(localStorage.getItem(STORAGE_KEY)); return s && s.access_token ? s.access_token : null; }
    catch { return null; }
  }
  function loadAdminFlag(){ try { return localStorage.getItem(ADMIN_FLAG_KEY) === '1'; } catch { return false; } }
  function saveAdminFlag(v){ try { localStorage.setItem(ADMIN_FLAG_KEY, v ? '1' : '0'); } catch {} }

  function pageLabel(path){
    if (!path || path === '/MYKRP/' || path === '/MYKRP/index.html' || path === '/MYKRP') return 'Главная';
    if (path.includes('/rules')) return 'Правила';
    if (path.includes('/studentapplication')) return 'Заявка на поступление';
    if (path.includes('/applicationforadministrator')) return 'Заявка в администрацию';
    if (path.includes('/admin')) return 'Админ-панель';
    return path;
  }

  let ws = null, wsToken = null, pingTimer = null, reconnectTimer = null;
  let closedByUser = false;
  let isAdmin = loadAdminFlag();
  let maintPollTimer = null;
  let maintOverlay = null;
  let toastContainer = null;

  function injectStyles(){
    if (document.getElementById('mukrp-live-style')) return;
    const s = document.createElement('style');
    s.id = 'mukrp-live-style';
    s.textContent = `
      @keyframes mukrpAdminShine{0%{background-position:0% 50%}100%{background-position:200% 50%}}
      @keyframes mukrpToastIn{
        0%{opacity:0;transform:translateY(-20px) scale(.94)}
        60%{opacity:1;transform:translateY(3px) scale(1.015)}
        100%{opacity:1;transform:translateY(0) scale(1)}
      }
      @keyframes mukrpToastOut{
        0%{opacity:1;transform:translateY(0) scale(1)}
        100%{opacity:0;transform:translateY(16px) scale(.94)}
      }

      .admin-name{
        background:linear-gradient(90deg,#3b82f6,#93c5fd,#3b82f6);
        background-size:200% 100%;
        -webkit-background-clip:text;background-clip:text;
        color:transparent;
        animation:mukrpAdminShine 2.8s linear infinite;
        font-weight:700;
      }

      .mukrp-toasts{
        position:fixed;
        right:24px;
        bottom:24px;
        display:flex;
        flex-direction:column;
        gap:10px;
        z-index:2147483646;
        pointer-events:none;
      }
      .mukrp-toasts > *{pointer-events:auto}

      .mukrp-toast{
        width:400px;max-width:calc(100vw - 48px);
        background:#0a0a0a;border:1px solid #2d2d2d;border-left:3px solid #3b82f6;
        border-radius:10px;padding:16px 18px;
        display:flex;gap:14px;
        font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;
        color:#e8ecf3;
        box-shadow:0 18px 40px -14px rgba(0,0,0,.9);
        animation:mukrpToastIn .4s cubic-bezier(.2,.9,.3,1.25) both;
        cursor:pointer;
      }
      .mukrp-toast.is-admin{border-left-color:#60a5fa}
      .mukrp-toast.leaving{
        animation:mukrpToastOut .3s cubic-bezier(.4,0,.7,.2) forwards;
        pointer-events:none;
      }
      .mukrp-toast-avatar{
        width:44px;height:44px;border-radius:50%;
        border:1px solid #2d2d2d;flex-shrink:0;object-fit:cover;display:block;
      }
      .mukrp-toast-body{flex:1;min-width:0}
      .mukrp-toast-head{display:flex;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap}
      .mukrp-toast-name{font-weight:600;font-size:14px;color:#b4bccb}
      .mukrp-toast-role{
        font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;
        color:#93c5fd;background:rgba(59,130,246,.1);
        border:1px solid rgba(59,130,246,.35);
        padding:2px 6px;border-radius:4px;
      }
      .mukrp-toast-text{font-size:15px;line-height:1.5;color:#e8ecf3;word-wrap:break-word}

      #mukrp-maintenance{
        position:fixed;inset:0;
        background:rgba(0,0,0,.96);
        backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
        z-index:2147483648;
        display:flex;align-items:center;justify-content:center;
        font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;
        color:#e8ecf3;
        padding:24px;
      }
      .mukrp-maint-box{
        text-align:center;max-width:440px;padding:36px 32px;
        background:#0a0a0a;border:1px solid #2d2d2d;border-radius:12px;
        box-shadow:0 24px 60px -20px rgba(0,0,0,.9);
      }
      .mukrp-maint-icon{font-size:52px;margin-bottom:14px;line-height:1}
      .mukrp-maint-box h2{margin:0 0 10px;font-size:22px;font-weight:700;color:#e8ecf3;letter-spacing:-.3px}
      .mukrp-maint-box p{margin:0;color:#848d9e;font-size:14px}
    `;
    document.head.appendChild(s);
  }

  function applyOwnAdminBadge(){
    const admin = !!isAdmin;
    document.querySelectorAll('.auth-name').forEach(el => el.classList.toggle('admin-name', admin));
  }

  function ensureContainer(){
    if (toastContainer && document.body.contains(toastContainer)) return toastContainer;
    toastContainer = document.createElement('div');
    toastContainer.className = 'mukrp-toasts';
    document.body.appendChild(toastContainer);
    return toastContainer;
  }

  function enforceOverflow(container, newCard){
    const topbar = document.querySelector('.topbar');
    const topbarBottom = topbar ? topbar.getBoundingClientRect().bottom : 0;
    const minTop = topbarBottom + 16;

    // пока контейнер сверху лезет на топбар — удаляем самый нижний (старый) тост,
    // но никогда не трогаем только что добавленный
    let safety = 50;
    while (safety-- > 0 && container.children.length > 1
           && container.getBoundingClientRect().top < minTop) {
      const last = container.lastChild;
      if (last === newCard) break;
      if (last && last.classList && !last.classList.contains('leaving')) {
        dismissToast(last);
      } else {
        break;
      }
    }
  }

  function dismissToast(card){
    if (!card || card.dataset.leaving === '1') return;
    card.dataset.leaving = '1';
    card.classList.add('leaving');
    card.addEventListener('animationend', () => card.remove(), { once: true });
    setTimeout(() => card.remove(), 500);
  }

  function toast(from, text){
    const admin = !!(from && from.is_admin);
    const card = document.createElement('div');
    card.className = 'mukrp-toast' + (admin ? ' is-admin' : '');

    const av = document.createElement('img');
    av.className = 'mukrp-toast-avatar';
    av.alt = '';
    av.src = (from && from.avatar_url) || 'https://cdn.discordapp.com/embed/avatars/0.png';

    const body = document.createElement('div');
    body.className = 'mukrp-toast-body';

    const head = document.createElement('div');
    head.className = 'mukrp-toast-head';

    const name = document.createElement('span');
    name.className = 'mukrp-toast-name' + (admin ? ' admin-name' : '');
    name.textContent = (from && (from.display || from.username)) || 'Пользователь';
    head.appendChild(name);

    if (admin) {
      const role = document.createElement('span');
      role.className = 'mukrp-toast-role';
      role.textContent = 'Администрация';
      head.appendChild(role);
    }

    const txt = document.createElement('div');
    txt.className = 'mukrp-toast-text';
    txt.textContent = text;

    body.appendChild(head);
    body.appendChild(txt);
    card.appendChild(av);
    card.appendChild(body);

    card.addEventListener('click', () => dismissToast(card));

    const container = ensureContainer();
    container.prepend(card);          // новые появляются СВЕРХУ
    enforceOverflow(container, card); // если залезли на топбар — убираем старые снизу

    setTimeout(() => dismissToast(card), 12000);
  }

  /* ── Maintenance ── */
  async function fetchStatus(){
    try {
      const r = await fetch(BACKEND.replace(/\/$/, '') + '/status', { cache: 'no-store' });
      if (!r.ok) return null;
      return await r.json();
    } catch { return null; }
  }
  function showMaintenance(){
    if (maintOverlay) return;
    maintOverlay = document.createElement('div');
    maintOverlay.id = 'mukrp-maintenance';
    maintOverlay.innerHTML = `
      <div class="mukrp-maint-box">
        <div class="mukrp-maint-icon">⛔</div>
        <h2>Сайт на техобслуживании</h2>
        <p>Мы скоро вернёмся. Страница восстановится автоматически.</p>
      </div>`;
    document.body.appendChild(maintOverlay);
    document.documentElement.style.overflow = 'hidden';
  }
  function hideMaintenance(){
    if (maintOverlay) { maintOverlay.remove(); maintOverlay = null; }
    document.documentElement.style.overflow = '';
    if (maintPollTimer) { clearInterval(maintPollTimer); maintPollTimer = null; }
  }
  function scheduleMaintenancePoll(){
    if (maintPollTimer) return;
    maintPollTimer = setInterval(async () => {
      const st = await fetchStatus();
      if (st && !st.maintenance) {
        hideMaintenance();
        closedByUser = false;
        connect();
      }
    }, 3000);
  }

  /* ── WebSocket ── */
  function closeWs(){
    if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
    if (ws) { try { ws.close(); } catch {} ws = null; wsToken = null; }
  }
  function scheduleReconnect(){
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, 5000);
  }

  async function connect(){
    const token = getToken();
    if (!token) { closeWs(); return; }
    if (ws && ws.readyState <= 1 && wsToken === token) return;

    // предварительная проверка режима обслуживания
    const st = await fetchStatus();
    if (st && st.maintenance) {
      showMaintenance();
      scheduleMaintenancePoll();
      return;
    }
    hideMaintenance();

    closeWs();
    const page = encodeURIComponent(pageLabel(location.pathname));
    const url = BACKEND.replace(/^http/, 'ws').replace(/\/$/, '')
      + '/ws?token=' + encodeURIComponent(token)
      + '&page=' + page;

    let w;
    try { w = new WebSocket(url); } catch { scheduleReconnect(); return; }
    ws = w; wsToken = token;

    w.onopen = () => {
      pingTimer = setInterval(() => {
        if (w.readyState === 1) w.send(JSON.stringify({ type: 'ping' }));
      }, 25000);
    };

    w.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }

      if (m.type === 'hello') {
        isAdmin = !!(m.user && m.user.is_admin);
        saveAdminFlag(isAdmin);
        applyOwnAdminBadge();
        return;
      }
      if (m.type === 'error') {
        if (m.message === 'maintenance') {
          showMaintenance();
          scheduleMaintenancePoll();
        }
        return;
      }
      if (m.type === 'message') {
        toast(m.from, m.text);
      }
    };

    w.onclose = async () => {
      if (ws === w) { ws = null; wsToken = null; }
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      if (closedByUser) return;

      const st = await fetchStatus();
      if (st && st.maintenance) {
        showMaintenance();
        scheduleMaintenancePoll();
        return;
      }
      scheduleReconnect();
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
      isAdmin = false;
      saveAdminFlag(false);
      closeWs();
    }
    setTimeout(applyOwnAdminBadge, 0);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && getToken()) {
      closedByUser = false;
      if (!ws || ws.readyState > 1) connect();
    }
  });

  injectStyles();
  connect();
  setTimeout(applyOwnAdminBadge, 0);
})();
