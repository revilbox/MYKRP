(()=>{
  /* ── Инжект стилей (один раз на страницу) ── */
  if (!document.getElementById('ny-style')) {
    const st = document.createElement('style');
    st.id = 'ny-style';
    st.textContent = `
      .ny-garland{
        position:fixed;top:0;left:0;width:100%;height:44px;z-index:70;
        pointer-events:none;overflow:hidden;transform:translateY(-120%);
        opacity:0;
        transition:transform 1.35s cubic-bezier(.22,1.15,.36,1), opacity .7s ease;
      }
      .ny-garland.in{transform:translateY(0);opacity:1}
      .ny-wire{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
      .ny-wire path{fill:none;stroke:#2a3140;stroke-width:1.6;stroke-linecap:round}
      .ny-bulbs{position:absolute;inset:0}
      .ny-bulb{
        --hue:var(--h,210);
        position:absolute;width:9px;height:13px;transform:translate(-50%,0);
        border-radius:5px 5px 6px 6px;
        background:radial-gradient(circle at 35% 28%,#fff 0%,hsl(var(--hue) 95% 68%) 38%,hsl(var(--hue) 92% 45%) 78%,hsl(var(--hue) 80% 28%) 100%);
        box-shadow:0 0 7px 2px hsl(var(--hue) 95% 55% / .65),0 0 16px 4px hsl(var(--hue) 95% 55% / .28);
        transition:background .45s,box-shadow .45s,opacity .35s;
        animation:nyWave 1.7s ease-in-out infinite alternate;
        animation-delay:calc(var(--i) * -0.11s);
        will-change:transform,opacity,filter;
      }
      .ny-bulb::before{
        content:"";position:absolute;top:-3px;left:50%;transform:translateX(-50%);
        width:5px;height:4px;background:#161b26;border-radius:1px 1px 2px 2px;
      }
      .ny-bulb::after{
        content:"";position:absolute;top:3px;left:2px;width:3px;height:4px;
        border-radius:50%;background:rgba(255,255,255,.75);filter:blur(.5px);
      }
      @keyframes nyWave{0%{filter:brightness(.78);transform:translate(-50%,0) scale(.96)}100%{filter:brightness(1.22);transform:translate(-50%,0) scale(1.06)}}
      @keyframes nyChase{0%,100%{opacity:.25;filter:brightness(.6)}45%,55%{opacity:1;filter:brightness(1.35)}}
      @keyframes nyTwinkle{0%,100%{opacity:.55;filter:brightness(.85)}50%{opacity:1;filter:brightness(1.3)}}
      @keyframes nyBreathe{0%,100%{opacity:.65;filter:brightness(.9)}50%{opacity:1;filter:brightness(1.28)}}
      @keyframes nyParty{0%{filter:hue-rotate(0deg) brightness(1.2)}100%{filter:hue-rotate(360deg) brightness(1.2)}}
      @keyframes nyWarm{0%,100%{filter:brightness(.88) saturate(1.1)}50%{filter:brightness(1.25) saturate(1.35)}}
      .ny-garland[data-mode="0"] .ny-bulb{--hue:var(--h);animation:nyWave 1.7s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -0.11s)}
      .ny-garland[data-mode="1"] .ny-bulb{--hue:var(--h);animation:nyChase 1.05s linear infinite;animation-delay:calc(var(--i) * -0.09s)}
      .ny-garland[data-mode="2"] .ny-bulb:nth-child(2n){--hue:0;animation:nyTwinkle 2s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -0.14s)}
      .ny-garland[data-mode="2"] .ny-bulb:nth-child(2n+1){--hue:48;animation:nyTwinkle 2s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -0.17s)}
      .ny-garland[data-mode="3"] .ny-bulb{--hue:198;animation:nyBreathe 2.3s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -0.12s)}
      .ny-garland[data-mode="4"] .ny-bulb{--hue:var(--h);animation:nyParty 2.6s linear infinite;animation-delay:calc(var(--i) * -0.08s)}
      .ny-garland[data-mode="5"] .ny-bulb{--hue:43;animation:nyWarm 2.6s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -0.15s)}
      .ny-tree-wrap{
        display:inline-flex;align-items:center;gap:10px;margin-left:14px;
        vertical-align:middle;--o1:#ef4444;--o2:#facc15;--o3:#38bdf8;--star:#facc15;
      }
      .ny-tree{
        width:62px;height:82px;flex-shrink:0;overflow:visible;
        transform-origin:50% 92%;
        transform:scale(.15) translateY(22px) rotate(-14deg);opacity:0;
        transition:transform 1s cubic-bezier(.34,1.56,.64,1), opacity .45s ease, filter .3s ease;
        filter:drop-shadow(0 0 10px rgba(34,197,94,.25));
      }
      .ny-tree-wrap.in .ny-tree{transform:scale(1) translateY(0) rotate(0);opacity:1}
      .ny-tree-wrap:hover .ny-tree{filter:drop-shadow(0 0 16px rgba(250,204,21,.5))}
      .ny-tree-note{
        font-size:11.5px;color:#848d9e;line-height:1.35;text-align:left;
        opacity:0;transform:translateX(8px);
        transition:opacity .55s .25s, transform .55s .25s;
      }
      .ny-tree-wrap.in .ny-tree-note{opacity:1;transform:none}
      .ny-tree-note b{color:#facc15;font-weight:600;display:block}
      .ny-orn{
        transition:fill .45s ease, filter .45s ease;
        animation:ornTwinkle 1.9s ease-in-out infinite alternate;
        animation-delay:calc(var(--i) * -0.22s);
      }
      .ny-orn.o1{fill:var(--o1)}
      .ny-orn.o2{fill:var(--o2)}
      .ny-orn.o3{fill:var(--o3)}
      @keyframes ornTwinkle{0%,100%{opacity:.72;filter:brightness(.9)}50%{opacity:1;filter:brightness(1.45) drop-shadow(0 0 4px currentColor)}}
      .ny-star{
        fill:var(--star);filter:drop-shadow(0 0 6px rgba(250,204,21,.85));
        animation:starPulse 1.8s ease-in-out infinite alternate;
        transform-box:fill-box;transform-origin:50% 50%;
      }
      @keyframes starPulse{0%{transform:scale(.9);opacity:.85}100%{transform:scale(1.12);opacity:1}}
      .ny-tree-wrap[data-mode="0"]{--o1:#ef4444;--o2:#facc15;--o3:#38bdf8;--star:#facc15}
      .ny-tree-wrap[data-mode="1"]{--o1:#facc15;--o2:#fb923c;--o3:#ef4444;--star:#fde047}
      .ny-tree-wrap[data-mode="2"]{--o1:#38bdf8;--o2:#e0f2fe;--o3:#60a5fa;--star:#bae6fd}
      .ny-tree-wrap[data-mode="3"]{--o1:#f472b6;--o2:#a78bfa;--o3:#facc15;--star:#f472b6}
      .ny-tree-wrap[data-mode="4"]{--o1:#22c55e;--o2:#facc15;--o3:#ef4444;--star:#fef08a}
      #nySnow{position:fixed;inset:0;width:100%;height:100%;z-index:45;pointer-events:none}
      @media(max-width:600px){
        .ny-tree-wrap{width:100%;justify-content:flex-end;margin:6px 0 0 0}
        .ny-tree{width:48px;height:64px}
        .ny-tree-note{text-align:right}
      }
      @media(prefers-reduced-motion:reduce){
        #nySnow,.ny-garland{display:none}
        .ny-tree,.ny-tree-note{transform:none;opacity:1;transition:none}
      }
    `;
    document.head.appendChild(st);
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== 1. ГИРЛЯНДА ===== */
  let garland = document.querySelector('.ny-garland');
  if(!garland && !reduce){
    garland = document.createElement('div');
    garland.className = 'ny-garland';
    garland.id = 'nyGarland';
    garland.setAttribute('aria-hidden','true');
    garland.innerHTML = '<svg class="ny-wire" xmlns="http://www.w3.org/2000/svg"></svg><div class="ny-bulbs"></div>';
    document.body.appendChild(garland);
    setTimeout(()=>garland.classList.add('in'), 50);
    requestAnimationFrame(()=>requestAnimationFrame(()=>garland.classList.add('in')));
  }

  function buildGarland(){
    if(!garland) return;
    const W = window.innerWidth;
    const seg = Math.max(130, Math.min(190, W / 6));
    const sagMax = W < 600 ? 10 : 14;
    const wireYBase = 2;
    const stepX = W < 600 ? 38 : 48;
    const svg = garland.querySelector('.ny-wire');
    const box = garland.querySelector('.ny-bulbs');
    if(!svg || !box) return;

    const pts = [];
    for(let x = 0; x <= W; x += Math.max(6, W / 160)){
      const local = (x % seg) / seg;
      const sag = Math.sin(local * Math.PI) * sagMax;
      pts.push(`${x.toFixed(1)},${(wireYBase + sag).toFixed(1)}`);
    }
    svg.setAttribute('viewBox', `0 0 ${W} 44`);
    svg.innerHTML = `<path d="M${pts.join(' L')}"/>`;

    box.innerHTML = '';
    let i = 0;
    for(let x = 22; x < W - 18; x += stepX){
      const local = (x % seg) / seg;
      const sag = Math.sin(local * Math.PI) * sagMax;
      const wireY = wireYBase + sag;
      const b = document.createElement('span');
      b.className = 'ny-bulb';
      const hue = (i * 47 + 10) % 360;
      b.style.left = x.toFixed(1) + 'px';
      b.style.top = (wireY + 2).toFixed(1) + 'px';
      b.style.setProperty('--i', i);
      b.style.setProperty('--h', hue);
      b.style.animationDelay = `-${(i * 0.11).toFixed(2)}s`;
      box.appendChild(b);
      i++;
    }
  }

  let gResizeT;
  window.addEventListener('resize', ()=>{
    clearTimeout(gResizeT);
    gResizeT = setTimeout(buildGarland, 120);
  }, {passive:true});

  if(!reduce){
    buildGarland();
    if(garland && !garland.dataset.moded){
      garland.dataset.moded = '1';
      let gMode = 0;
      garland.dataset.mode = '0';
      setInterval(()=>{
        gMode = (gMode + 1) % 6;
        garland.dataset.mode = String(gMode);
      }, 4500);
    }
  }

  /* ===== 2. ЁЛКА В ПОДВАЛЕ ===== */
  const footIn = document.querySelector('.foot__in');
  let treeWrap = document.querySelector('.ny-tree-wrap');
  if(footIn && !treeWrap){
    treeWrap = document.createElement('span');
    treeWrap.className = 'ny-tree-wrap';
    treeWrap.dataset.mode = '0';
    treeWrap.innerHTML = `
      <span class="ny-tree-note"><b>С Новым 2026 годом!</b>МУКРП поздравляет</span>
      <svg class="ny-tree" viewBox="0 0 96 128" xmlns="http://www.w3.org/2000/svg" aria-label="Новогодняя ёлка">
        <defs>
          <radialGradient id="nyAmbient" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stop-color="#22c55e" stop-opacity=".28"/>
            <stop offset="100%" stop-color="#22c55e" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="nyPine1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#22c55e"/>
            <stop offset="55%" stop-color="#15803d"/>
            <stop offset="100%" stop-color="#052e16"/>
          </linearGradient>
          <linearGradient id="nyPine2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#16a34a"/>
            <stop offset="60%" stop-color="#166534"/>
            <stop offset="100%" stop-color="#052e16"/>
          </linearGradient>
          <linearGradient id="nyTrunk" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#452007"/>
            <stop offset="50%" stop-color="#78350f"/>
            <stop offset="100%" stop-color="#3b1a06"/>
          </linearGradient>
          <filter id="nyTreeStar" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <ellipse cx="48" cy="68" rx="38" ry="52" fill="url(#nyAmbient)"/>
        <ellipse cx="48" cy="118" rx="30" ry="6" fill="#e2e8f0" opacity=".22"/>
        <path d="M42 102 h12 l2 14 h-16 z" fill="url(#nyTrunk)"/>
        <path d="M48 18 C55 30 63 40 68 45 Q61 49 57 46 Q48 53 39 46 Q35 49 28 45 C33 40 41 30 48 18 Z" fill="url(#nyPine1)" stroke="#22c55e" stroke-width=".9"/>
        <path d="M48 32 C58 46 70 58 76 63 Q67 68 62 64 Q48 73 34 64 Q29 68 20 63 C26 58 38 46 48 32 Z" fill="url(#nyPine2)" stroke="#22c55e" stroke-width=".9"/>
        <path d="M48 48 C61 64 77 80 84 86 Q73 92 67 87 Q48 98 29 87 Q23 92 12 86 C19 80 35 64 48 48 Z" fill="url(#nyPine1)" stroke="#22c55e" stroke-width=".9"/>
        <path d="M48 66 C64 84 82 98 90 104 Q78 111 70 105 Q48 118 26 105 Q18 111 6 104 C14 98 32 84 48 66 Z" fill="url(#nyPine2)" stroke="#22c55e" stroke-width=".9"/>
        <path d="M32 43 Q40 47 48 43 Q56 47 64 43" fill="none" stroke="#e2e8f0" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>
        <path d="M24 61 Q36 67 48 61 Q60 67 72 61" fill="none" stroke="#e2e8f0" stroke-width="2.1" stroke-linecap="round" opacity=".9"/>
        <path d="M16 84 Q32 92 48 84 Q64 92 80 84" fill="none" stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>
        <path d="M10 102 Q29 112 48 102 Q67 112 86 102" fill="none" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
        <path d="M34 36 Q48 44 62 36" fill="none" stroke="#fbbf24" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
        <path d="M25 56 Q48 68 71 56" fill="none" stroke="#f97316" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
        <path d="M19 78 Q48 92 77 78" fill="none" stroke="#fbbf24" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
        <g>
          <circle class="ny-orn o1" style="--i:0" cx="40" cy="38" r="3"/>
          <circle class="ny-orn o2" style="--i:1" cx="57" cy="39" r="2.6"/>
          <circle class="ny-orn o3" style="--i:2" cx="32" cy="55" r="3.2"/>
          <circle class="ny-orn o1" style="--i:3" cx="49" cy="57" r="2.8"/>
          <circle class="ny-orn o2" style="--i:4" cx="65" cy="54" r="3"/>
          <circle class="ny-orn o3" style="--i:5" cx="26" cy="77" r="3.2"/>
          <circle class="ny-orn o1" style="--i:6" cx="43" cy="80" r="3.4"/>
          <circle class="ny-orn o2" style="--i:7" cx="60" cy="77" r="3"/>
          <circle class="ny-orn o3" style="--i:8" cx="72" cy="79" r="2.8"/>
          <circle class="ny-orn o1" style="--i:9" cx="35" cy="98" r="3.3"/>
          <circle class="ny-orn o2" style="--i:10" cx="52" cy="100" r="3.5"/>
          <circle class="ny-orn o3" style="--i:11" cx="66" cy="97" r="3"/>
        </g>
        <g style="transform-box:fill-box;transform-origin:50% 50%">
          <polygon class="ny-star" filter="url(#nyTreeStar)" points="48,4 51.2,13 61,13 53,18.8 56,28 48,22.5 40,28 43,18.8 35,13 44.8,13"/>
        </g>
      </svg>`;
    footIn.appendChild(treeWrap);
  }

  if(treeWrap){
    if(!reduce){
      let tMode = 0;
      setInterval(()=>{
        tMode = (tMode + 1) % 5;
        treeWrap.dataset.mode = String(tMode);
      }, 3900);
    }
    const reveal = ()=>treeWrap.classList.add('in');
    if('IntersectionObserver' in window){
      const io = new IntersectionObserver(entries=>{
        entries.forEach(en=>{
          if(en.isIntersecting){ reveal(); io.unobserve(en.target); }
        });
      }, {threshold: .15});
      io.observe(treeWrap);
      requestAnimationFrame(()=>{
        const r = treeWrap.getBoundingClientRect();
        if(r.top < window.innerHeight && r.bottom > 0) setTimeout(reveal, 180);
      });
    } else {
      setTimeout(reveal, 400);
    }
  }

  /* ===== 3. СНЕГ ===== */
  if(reduce || document.getElementById('nySnow')) return;

  const cv = document.createElement('canvas');
  cv.id = 'nySnow';
  cv.setAttribute('aria-hidden','true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');

  let W = 0, H = 0;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let flakes = [];
  let inited = false;
  let introStart = 0;
  const INTRO_MS = 1800;

  function makeSprite(size, core, mid){
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    const r = size / 2;
    const g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, `rgba(255,255,255,${core})`);
    g.addColorStop(.35, `rgba(225,240,255,${mid})`);
    g.addColorStop(1, 'rgba(225,240,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(r, r, r, 0, Math.PI * 2);
    x.fill();
    return c;
  }

  const spSmall = makeSprite(16, .95, .45);
  const spMed = makeSprite(24, .95, .45);
  const spBig = makeSprite(48, .55, .28);

  function initFlakes(fromTop){
    flakes = [];
    const count = window.innerWidth < 600 ? 75 : 120;
    for(let i = 0; i < count; i++){
      const layer = Math.random();
      let r, vy, sprite, alpha;
      if(layer < .62){
        r = 1.2 + Math.random() * 1.6;
        vy = .45 + Math.random() * .65;
        sprite = spSmall;
        alpha = .35 + Math.random() * .45;
      } else if(layer < .9){
        r = 2.2 + Math.random() * 1.8;
        vy = .75 + Math.random() * .85;
        sprite = spMed;
        alpha = .45 + Math.random() * .45;
      } else {
        r = 5 + Math.random() * 4.5;
        vy = 1.1 + Math.random() * 1.1;
        sprite = spBig;
        alpha = .18 + Math.random() * .22;
      }
      flakes.push({
        x: Math.random() * (W + 40) - 20,
        y: fromTop ? (-Math.random() * H * 0.75 - 12 - Math.random() * 40) : (Math.random() * H),
        r: r, vy: vy,
        vx: (Math.random() - .5) * .3,
        sway: Math.random() * Math.PI * 2,
        swaySpd: .008 + Math.random() * .014,
        swayAmp: .2 + Math.random() * .45,
        alpha: alpha, sprite: sprite
      });
    }
  }

  function resize(){
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.floor(W * DPR);
    cv.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if(!inited){
      initFlakes(true);
      inited = true;
      introStart = performance.now();
    } else {
      initFlakes(false);
    }
  }

  let last = performance.now();
  function tick(now){
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;

    const elapsed = now - introStart;
    const p = Math.min(1, Math.max(0, elapsed / INTRO_MS));
    const intro = 1 - Math.pow(1 - p, 3);

    ctx.clearRect(0, 0, W, H);

    for(let i = 0; i < flakes.length; i++){
      const f = flakes[i];
      f.sway += f.swaySpd * dt;
      f.x += (f.vx + Math.sin(f.sway) * f.swayAmp) * dt;
      f.y += f.vy * dt;

      if(f.y > H + f.r * 2){
        f.y = -f.r * 2 - Math.random() * 40;
        f.x = Math.random() * (W + 40) - 20;
      }
      if(f.x < -f.r * 2) f.x = W + f.r;
      if(f.x > W + f.r * 2) f.x = -f.r;

      ctx.globalAlpha = f.alpha * intro;
      const size = f.r * 2 * 1.8;
      ctx.drawImage(f.sprite, f.x - size / 2, f.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }

  window.addEventListener('resize', resize, {passive:true});
  resize();
  requestAnimationFrame(tick);
})();
