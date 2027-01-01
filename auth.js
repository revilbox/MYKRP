(() => {
  const CLIENT_ID = '1588505696268189789'; // замените на свой
  const REDIRECT_URI = encodeURIComponent(location.origin + location.pathname.replace(/\/[^/]*$/, '/'));
  const SCOPE = 'identify';
  const API = 'https://discord.com/api';
  const STORAGE_KEY = 'mukrp_discord_auth';

  const store = {
    get() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
    },
    set(data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    },
    clear() {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  /* ── PKCE helpers ── */
  function base64UrlEncode(buffer) {
    return btoa(String.fromCharCode(...new Uint8Array(buffer)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function generatePKCE() {
    const verifier = base64UrlEncode(crypto.getRandomValues(new Uint8Array(32)));
    const challenge = base64UrlEncode(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
    );
    return { verifier, challenge };
  }

  /* ── Обмен кода на токен ── */
  async function exchangeCode(code, verifier) {
    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: 'authorization_code',
      code,
      redirect_uri: decodeURIComponent(REDIRECT_URI),
      code_verifier: verifier
    });

    const res = await fetch(`${API}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error('Token exchange failed');
    return res.json();
  }

  /* ── Обновление токена ── */
  async function refreshToken(refresh_token) {
    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: 'refresh_token',
      refresh_token
    });

    const res = await fetch(`${API}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!res.ok) throw new Error('Refresh failed');
    return res.json();
  }

  /* ── Получение профиля ── */
  async function fetchUser(access_token) {
    const res = await fetch(`${API}/users/@me`, {
      headers: { Authorization: `Bearer ${access_token}` }
    });
    if (!res.ok) throw new Error('User fetch failed');
    return res.json();
  }

  /* ── Завершение входа после редиректа ── */
  async function handleRedirect() {
    const params = new URLSearchParams(location.search);
    const code = params.get('code');
    if (!code) return;

    const saved = store.get();
    if (!saved || !saved.verifier) return;

    try {
      const tokens = await exchangeCode(code, saved.verifier);
      const user = await fetchUser(tokens.access_token);
      store.set({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: Date.now() + tokens.expires_in * 1000,
        verifier: saved.verifier,
        user: { id: user.id, username: user.username, global_name: user.global_name, avatar: user.avatar }
      });
      history.replaceState({}, '', location.pathname);
    } catch (e) {
      console.warn('Discord auth error:', e);
      store.clear();
    }
  }

  /* ── Проверка сессии и обновление при необходимости ── */
  async function ensureValidSession() {
    const saved = store.get();
    if (!saved || !saved.access_token) return null;

    if (saved.expires_at && Date.now() < saved.expires_at - 60000) {
      return saved;
    }

    if (saved.refresh_token) {
      try {
        const tokens = await refreshToken(saved.refresh_token);
        const user = await fetchUser(tokens.access_token);
        const updated = {
          ...saved,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || saved.refresh_token,
          expires_at: Date.now() + tokens.expires_in * 1000,
          user: { id: user.id, username: user.username, global_name: user.global_name, avatar: user.avatar }
        };
        store.set(updated);
        return updated;
      } catch {
        store.clear();
        return null;
      }
    }

    store.clear();
    return null;
  }

  /* ── Публичный API ── */
  window.MukrpAuth = {
    async init() {
      await handleRedirect();
      const session = await ensureValidSession();
      this.updateUI(session);
      return session;
    },

    login() {
      (async () => {
        const { verifier, challenge } = await generatePKCE();
        store.set({ verifier });

        const url = new URL('https://discord.com/oauth2/authorize');
        url.searchParams.set('client_id', CLIENT_ID);
        url.searchParams.set('redirect_uri', decodeURIComponent(REDIRECT_URI));
        url.searchParams.set('response_type', 'code');
        url.searchParams.set('scope', SCOPE);
        url.searchParams.set('code_challenge', challenge);
        url.searchParams.set('code_challenge_method', 'S256');
        url.searchParams.set('state', Math.random().toString(36).slice(2));
        location.href = url.toString();
      })();
    },

    logout() {
      store.clear();
      this.updateUI(null);
    },

    getUser() {
      const s = store.get();
      return s && s.user ? s.user : null;
    },

    updateUI(session) {
      const user = session && session.user ? session.user : null;

      // Кнопка входа/выхода (если на странице есть .auth-slot)
      document.querySelectorAll('.auth-slot').forEach(el => {
        if (user) {
          el.innerHTML = `
            <span class="auth-user">
              <img src="https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64" alt="" width="24" height="24" style="border-radius:50%">
              <span>${user.global_name || user.username}</span>
            </span>
            <button type="button" class="auth-btn" onclick="MukrpAuth.logout()">Выйти</button>
          `;
        } else {
          el.innerHTML = `<button type="button" class="auth-btn" onclick="MukrpAuth.login()">Войти через Discord</button>`;
        }
      });

      // На страницах заявок: скрытое поле и блокировка отправки
      const form = document.querySelector('form[id="af"], form[id="applicationForm"]');
      if (form) {
        let hidden = form.querySelector('input[name="discord_username"]');
        if (!hidden) {
          hidden = document.createElement('input');
          hidden.type = 'hidden';
          hidden.name = 'discord_username';
          form.appendChild(hidden);
        }
        hidden.value = user ? (user.global_name || user.username) : '';

        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.disabled = !user;
          submitBtn.title = user ? '' : 'Сначала войдите через Discord';
        }
      }
    }
  };

  // Автозапуск при загрузке
  window.addEventListener('DOMContentLoaded', () => MukrpAuth.init());
})();
