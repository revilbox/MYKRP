(()=>{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  const wrap = document.querySelector('.wrap');
  if (!wrap) return;

  wrap.style.transform = 'translateZ(0)';

  const fine = matchMedia('(pointer: fine)').matches;

  /* ===== Сильный, но плавный motion blur ===== */
  let lastY = window.scrollY;
  let lastT = performance.now();
  let blur = 0;
  let appliedBlur = -1;
  let wcOn = false;

  function blurTick(now) {
    const dt = Math.max(now - lastT, 8);
    lastT = now;

    const dy = window.scrollY - lastY;
    lastY = window.scrollY;

    const vel = Math.abs(dy) * (16.67 / dt);

    const target = vel > 0.5 ? Math.min(vel * 0.55, 16) : 0;
    blur += (target - blur) * 0.22;

    if (blur < 0.05) {
      if (appliedBlur !== 0) {
        wrap.style.filter = '';
        appliedBlur = 0;
      }
      if (wcOn) {
        wrap.style.willChange = '';
        wcOn = false;
      }
    } else {
      if (!wcOn) {
        wrap.style.willChange = 'filter';
        wcOn = true;
      }
      const b = Number(blur.toFixed(2));
      if (Math.abs(b - appliedBlur) > 0.04) {
        wrap.style.filter = `blur(${b}px)`;
        appliedBlur = b;
      }
    }

    requestAnimationFrame(blurTick);
  }
  requestAnimationFrame(blurTick);

  /* ===== Плавный и не быстрый скролл ===== */
  if (!fine) return;

  let targetY = window.scrollY;
  let currentY = window.scrollY;
  let lastSetY = window.scrollY;
  let animating = false;
  let prevT = performance.now();

  const clamp = y => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(y, max));
  };

  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const el = document.querySelector(href);
      if (!el) return;
      e.preventDefault();

      const header = document.querySelector('.topbar');
      const offset = (header ? header.offsetHeight : 0) + 12;
      const dest = clamp(el.getBoundingClientRect().top + window.scrollY - offset);

      targetY = dest;
      if (!animating) {
        animating = true;
        currentY = window.scrollY;
        prevT = performance.now();
        requestAnimationFrame(scrollTick);
      }
      if (history.replaceState) history.replaceState(null, '', href);
    });
  });

  window.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return;
    if (e.target.closest('textarea, select')) return;
    if (e.deltaX !== 0) return;
    if (Math.abs(e.deltaY) < 4) return;

    e.preventDefault();

    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 20;
    else if (e.deltaMode === 2) d *= window.innerHeight;

    let step = Math.abs(d) >= 40 ? d * 0.45 : d * 0.85;
    step = Math.max(-54, Math.min(54, step));

    targetY = clamp(targetY + step);

    if (!animating) {
      animating = true;
      currentY = window.scrollY;
      prevT = performance.now();
      requestAnimationFrame(scrollTick);
    }
  }, { passive: false });

  function scrollTick(now) {
    const dt = Math.min(Math.max(now - prevT, 8), 50);
    prevT = now;

    const k = 1 - Math.exp(-dt / 170);
    currentY += (targetY - currentY) * k;

    if (Math.abs(targetY - currentY) < 0.06) {
      currentY = targetY;
      window.scrollTo(0, currentY);
      lastSetY = currentY;
      animating = false;
      return;
    }

    window.scrollTo(0, currentY);
    lastSetY = currentY;
    requestAnimationFrame(scrollTick);
  }

  window.addEventListener('scroll', () => {
    if (animating) {
      if (Math.abs(window.scrollY - lastSetY) > 30) {
        animating = false;
        targetY = currentY = window.scrollY;
        lastSetY = window.scrollY;
      }
    } else {
      targetY = currentY = window.scrollY;
      lastSetY = window.scrollY;
    }
  }, { passive: true });

  const cancel = () => {
    if (animating) {
      animating = false;
      targetY = currentY = window.scrollY;
      lastSetY = window.scrollY;
    }
  };

  window.addEventListener('keydown', e => {
    if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)) cancel();
  });
  window.addEventListener('touchstart', cancel, { passive: true });
})();
