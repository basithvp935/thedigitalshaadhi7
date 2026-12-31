{
  const root = document.documentElement, body = document.body;
  const $ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  root.classList.add('js');

  // wording
  $('[data-t]').forEach(e => e.textContent = DETAILS[e.dataset.t].replace(/\b(Mrs?|Ms|Dr)\. /g, '$1.\u00a0'));
  document.title = `${DETAILS.groom} & ${DETAILS.bride} wedding invitation`;
  $('[data-map]').forEach(a => {
    const k = a.dataset.map;
    a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(DETAILS[k] + ', ' + DETAILS[k + 'Address']);
  });
  // date: two sliding numerals, then the wedding week with the day circled
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  for (const n of String(DETAILS.day)) {
    const slot = el('span');
    slot.append(el('b', 'foil', n));
    document.getElementById('day').append(slot);
  }
  const date = new Date(`${DETAILS.month} ${DETAILS.day}, ${DETAILS.year}`);
  const week = document.getElementById('week');
  if (isNaN(date)) week.remove();
  else for (let i = 0; i < 7; i++) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay() + i);
    const cell = el('div', i === date.getDay() ? 'on' : '');
    cell.append(el('small', '', 'SMTWTFS'[i]), el('span', '', d.getDate()));
    if (cell.className) cell.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 40 40"><path pathLength="1" d="M27 5C15 1 4 9 4 20s9 17 18 16 15-9 14-18S27 4 17 5"/></svg>');
    week.append(cell);
  }
  // stars sit on the glints already in the satin
  document.getElementById('stars').innerHTML = [[11, 31], [15, 67.5], [20, 84.5], [79, 40], [82, 75], [92, 52], [7, 77], [90, 33]]
    .map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${-i * 1.37}s"></i>`).join('');

  // gallery: an endless slideshow that plays by itself
  const reel = document.getElementById('reel'), hall = reel.closest('section'), dots = document.getElementById('dots');
  const HOLD = 3800, n = DETAILS.gallery.length;
  if (!n) hall.remove();
  else {
    const cards = DETAILS.gallery.map(p => {
      const f = el('figure'), im = el('img');
      im.src = p.src; im.alt = p.alt; im.draggable = false;
      f.append(im); reel.append(f);
      return { f, o: null };
    });
    const few = n <= 10;
    if (few) dots.append(...cards.map(() => el('i')));
    hall.style.setProperty('--hold', HOLD + 'ms');

    let cur = 0, timer = 0, auto = !calm && n > 1, visible = false, held = false;
    const wrap = o => { o = ((o % n) + n) % n; return o > n / 2 ? o - n : o; };
    const place = (slip = 0) => {
      cards.forEach((c, i) => {
        const o = wrap(i - cur + slip), far = Math.abs(o), side = Math.max(-1.6, Math.min(1.6, o));
        // a card changing sides is moved unseen, then fades in
        const jump = c.o !== null && Math.abs(o - c.o) > 1.5;
        if (jump) { c.f.style.transition = 'none'; c.f.style.opacity = 0; }
        c.f.style.transform = `translate3d(${side * 50}cqw,0,${-Math.min(far, 2) * 130}px) rotateY(${side * -34}deg)`;
        c.f.style.zIndex = 10 - Math.round(far * 2);
        if (jump) { c.f.offsetWidth; c.f.style.transition = ''; }
        c.f.style.opacity = far >= 1.9 ? 0 : 1 - Math.min(far, 1) * .3;
        c.f.classList.toggle('on', i === cur);
        c.f.setAttribute('aria-hidden', i !== cur);
        c.o = o;
      });
      if (few) [...dots.children].forEach((d, i) => d.classList.toggle('on', i === cur));
      else dots.textContent = `${cur + 1} of ${n}`;
    };
    const run = () => {
      clearTimeout(timer);
      const on = auto && visible && !held && !document.hidden;
      hall.classList.remove('playing');
      hall.classList.toggle('auto', auto);
      if (!on) return;
      hall.offsetWidth; // restarts the progress bar
      hall.classList.add('playing');
      timer = setTimeout(() => step(1), HOLD);
    };
    const step = d => { cur = (((cur + d) % n) + n) % n; place(); run(); };

    document.getElementById('prev').onclick = () => step(-1);
    document.getElementById('next').onclick = () => step(1);
    const play = document.getElementById('play');
    const label = () => play.setAttribute('aria-label', auto ? 'Pause slideshow' : 'Play slideshow');
    play.onclick = () => { auto = !auto; label(); run(); };
    label();
    reel.addEventListener('keydown', e => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); step(d); }
    });

    // swipe or drag
    let x0 = 0, dx = 0;
    reel.addEventListener('pointerdown', e => {
      if (n < 2 || e.button) return;
      held = true; x0 = e.clientX; dx = 0;
      reel.setPointerCapture(e.pointerId);
      reel.classList.add('drag');
      run();
    });
    reel.addEventListener('pointermove', e => {
      if (!held) return;
      dx = e.clientX - x0;
      place(Math.max(-1, Math.min(1, dx / (reel.clientWidth * .5))));
    });
    const drop = () => {
      if (!held) return;
      held = false;
      reel.classList.remove('drag');
      step(Math.abs(dx) > 36 ? -Math.sign(dx) : 0);
    };
    reel.addEventListener('pointerup', drop);
    reel.addEventListener('pointercancel', () => { dx = 0; drop(); });

    new IntersectionObserver(l => { visible = l[l.length - 1].isIntersecting; run(); }, { threshold: .35 }).observe(reel);
    document.addEventListener('visibilitychange', run);
    if (n < 2) { dots.remove(); hall.querySelector('.turn').remove(); }
    place();
  }

  // long names shrink to stay on one line
  const longest = Math.max(DETAILS.bride.length, DETAILS.groom.length);
  root.style.setProperty('--fit', Math.min(1, 8 / longest));

  // opening
  const cover = document.getElementById('cover'), card = document.getElementById('card');
  history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  card.inert = true;
  // music: begins with the tap on the seal, stops whenever the guest leaves the page
  const song = document.getElementById('song'), music = document.getElementById('music');
  let wanted = false, swell = 0;
  if (DETAILS.music) song.src = DETAILS.music;
  const show = () => {
    music.classList.toggle('on', !song.paused);
    music.setAttribute('aria-label', wanted ? 'Turn music off' : 'Turn music on');
  };
  const tune = (away = document.hidden) => {
    if (!DETAILS.music) return;
    clearInterval(swell);
    if (!wanted || away) { song.pause(); show(); return; }
    song.volume = 0;
    swell = setInterval(() => {
      song.volume = Math.min(.7, song.volume + .035);
      if (song.volume >= .7) clearInterval(swell);
    }, 90);
    song.play().then(() => { if (!wanted || document.hidden) song.pause(); show(); })
      .catch(e => { if (e.name !== 'AbortError') wanted = false; show(); });
  };
  song.addEventListener('play', show);
  song.addEventListener('pause', show);
  music.addEventListener('click', () => { wanted = song.paused; tune(); });
  document.addEventListener('visibilitychange', () => tune());
  addEventListener('pagehide', () => tune(true));
  addEventListener('pageshow', () => tune());

  const open = () => {
    if (cover.classList.contains('open')) return;
    cover.classList.add('open');
    body.classList.remove('shut');
    card.inert = false;
    if (DETAILS.music) { music.hidden = false; wanted = true; tune(); }
    setTimeout(() => cover.remove(), calm ? 50 : 2800);
  };
  cover.addEventListener('click', open);

  // text arrives one line after another
  const seen = new IntersectionObserver(list => list.filter(x => x.isIntersecting).forEach((x, i) => {
    x.target.style.transitionDelay = x.target.id === 'day' ? '' : i * .13 + 's';
    x.target.classList.add('in');
    seen.unobserve(x.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  $('.rise,.write').forEach(e => seen.observe(e));

  if (!calm) {
    // layers drift at different speeds
    const layers = $('[data-d]').map(e => ({ e, d: +e.dataset.d, s: e.closest('section') }));
    // pictures travel into place with the scroll: x and y in % of card width, scale, turn
    const arrivals = $('[data-in]').map(e => ({ e, v: e.dataset.in.split(' ').map(Number), s: e.parentElement }));
    let due = false;
    const drift = () => {
      due = false;
      const vh = innerHeight;
      for (const { e, d, s } of layers) {
        const r = s.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const from = s.classList.contains('hero') ? -r.top : vh - r.bottom;
        e.style.transform = `translate3d(0,${(from * d).toFixed(1)}px,0)`;
      }
      const w = card.clientWidth / 100;
      for (const { e, v: [x, y, z, a], s } of arrivals) {
        const top = s.getBoundingClientRect().top;
        const p = Math.max(0, Math.min(1, (vh * .98 - top) / (vh * .6)));
        const k = (1 - p) ** 3;
        // CSS-flipped pictures mirror this too, so a pair shares the same values
        e.style.transform = `translate3d(${(x * w * k).toFixed(1)}px,${(y * w * k).toFixed(1)}px,0) rotate(${(a * k).toFixed(2)}deg) scale(${(1 + (z - 1) * k).toFixed(4)})`;
        e.style.opacity = Math.min(1, p * 2.2).toFixed(3);
      }
    };
    addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(drift); } }, { passive: true });
    addEventListener('resize', drift);
    drift();

    // petals, over the first screen only
    document.getElementById('petals').innerHTML = Array.from({ length: 9 }, (_, i) =>
      `<i style="left:${(i * 37 + 6) % 100}%;--x:${(i % 2 ? -1 : 1) * (30 + i * 9)}px;scale:${.6 + (i % 4) * .16};animation-duration:${11 + (i * 5) % 8}s;animation-delay:${-i * 2.3}s"></i>`).join('');
  }
}
