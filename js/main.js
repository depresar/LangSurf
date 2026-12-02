{
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Прелоадер ---------- */
  const pl = document.getElementById('pl');
  const plNum = document.getElementById('plNum');
  const minTime = reduce ? 200 : 1500;
  const t0 = performance.now();
  let pageReady = document.readyState === 'complete';
  let finished = false;
  addEventListener('load', () => { pageReady = true; });

  const tick = (now) => {
    const p = Math.min(1, (now - t0) / minTime);
    plNum.textContent = Math.round((pageReady ? p : Math.min(p, .9)) * 100);
    if (p >= 1 && pageReady) return finish();
    requestAnimationFrame(tick);
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    plNum.textContent = '100';
    pl.classList.add('done');
    root.classList.add('loaded');
    setTimeout(() => { pl.hidden = true; }, 1000);
    // цифры в hero стартуют, когда блок уже выехал
    setTimeout(() => document.querySelectorAll('.hero [data-count]').forEach(countUp), reduce ? 0 : 1100);
  };
  requestAnimationFrame(tick);
  setTimeout(finish, 4500);

  /* ---------- Счётчики ---------- */
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = 1;
    const end = +el.dataset.count;
    if (reduce) { el.textContent = end; return; }
    const dur = 1800, start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  }
  if (!reduce) document.querySelectorAll('[data-count]').forEach(el => { el.textContent = '0'; });

  /* ---------- Шапка ---------- */
  const hd = document.getElementById('hd');
  const burger = document.getElementById('burger');
  const onScroll = () => hd.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  burger.addEventListener('click', () => {
    const open = hd.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('#nav a').forEach(a => a.addEventListener('click', () => {
    hd.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }));

  /* ---------- Появление при скролле ---------- */
  const targets = document.querySelectorAll('[data-r], #ftWord, #contact');
  const reveal = (el) => {
    el.classList.add(el.id === 'contact' ? 'inview' : 'in');
    el.querySelectorAll('[data-count]').forEach(countUp);
  };
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        reveal(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: .15, rootMargin: '0px 0px -30px 0px' });
    targets.forEach(el => io.observe(el));
  } else {
    targets.forEach(reveal);
  }

  /* ---------- Этапы: плавное заполнение линии 1 → 2 → 3 → 4 по кругу ---------- */
  const steps = document.getElementById('steps');
  const items = [...steps.children];
  const nums = items.map(el => el.querySelector('.step-n'));
  const FILL = 5200, HOLD = 1200, FADE = 900, CYCLE = FILL + HOLD + FADE;
  let marks = items.map((_, k) => k / (items.length - 1));
  const measure = () => {
    const vertical = matchMedia('(max-width: 640px)').matches;
    const sr = steps.getBoundingClientRect();
    const c = nums.map(n => {
      const r = n.getBoundingClientRect();
      return vertical ? r.top + r.height / 2 - sr.top : r.left + r.width / 2 - sr.left;
    });
    const len = c[c.length - 1] - c[0];
    if (len <= 0) return;
    steps.style.setProperty('--s', c[0] + 'px');
    steps.style.setProperty('--l', len + 'px');
    marks = c.map(v => (v - c[0]) / len);
  };
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const paint = (p, fading) => {
    steps.style.setProperty('--p', p.toFixed(4));
    steps.classList.toggle('fade', fading);
    let cur = -1;
    marks.forEach((m, k) => { if (!fading && p >= m - .002) cur = k; });
    items.forEach((el, k) => {
      el.classList.toggle('on', k <= cur);
      el.classList.toggle('cur', k === cur);
    });
  };
  let raf = null, t0s = 0;
  const loop = (now) => {
    const t = (now - t0s) % CYCLE;
    if (t < FILL) paint(ease(t / FILL), false);
    else if (t < FILL + HOLD) paint(1, false);
    else paint(1, true);
    raf = requestAnimationFrame(loop);
  };
  const runSteps = () => { if (raf) return; measure(); t0s = performance.now(); raf = requestAnimationFrame(loop); };
  const stopSteps = () => { cancelAnimationFrame(raf); raf = null; };
  addEventListener('resize', measure);
  if (reduce || !('IntersectionObserver' in window)) {
    measure(); paint(1, false);
  } else {
    new IntersectionObserver(([e]) => e.isIntersecting ? runSteps() : stopSteps(), { threshold: .2 }).observe(steps);
  }

  /* ---------- Слайдер отзывов ---------- */
  const track = document.getElementById('rvTrack');
  const slides = [...track.children].filter(n => n.tagName === 'ARTICLE');
  const dots = document.getElementById('rvDots');
  dots.innerHTML = slides.map((_, i) => `<button aria-label="Отзыв ${i + 1}"></button>`).join('');
  const dotBtns = [...dots.children];
  let cur = 0;
  const pos = (s) => s.offsetLeft - slides[0].offsetLeft;
  const go = (i) => {
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (i > cur && track.scrollLeft >= maxScroll - 4) i = 0;
    cur = (i + slides.length) % slides.length;
    track.scrollTo({ left: pos(slides[cur]), behavior: reduce ? 'auto' : 'smooth' });
  };
  const sync = () => {
    const x = track.scrollLeft;
    let best = 0;
    slides.forEach((s, i) => { if (Math.abs(pos(s) - x) < Math.abs(pos(slides[best]) - x)) best = i; });
    cur = best;
    dotBtns.forEach((d, i) => d.classList.toggle('on', i === cur));
  };
  track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  dotBtns.forEach((d, i) => d.addEventListener('click', () => go(i)));
  document.getElementById('rvPrev').addEventListener('click', () => go(cur - 1));
  document.getElementById('rvNext').addEventListener('click', () => go(cur + 1));
  track.tabIndex = 0;
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  });
  sync();

  /* ---------- LANGSURF в подвале — ровно по ширине контента ---------- */
  const word = document.getElementById('ftWord');
  const txt = document.getElementById('ftText');
  const fit = () => {
    try {
      const bb = txt.getBBox();
      // по горизонтали — точная ширина слова, по вертикали — от верха заглавных до базовой линии
      word.setAttribute('viewBox', `${bb.x} -72 ${bb.width} 77`);
    } catch (e) {}
  };
  fit();
  addEventListener('resize', fit);
  addEventListener('load', fit);
  if (document.fonts) {
    document.fonts.ready.then(fit);
    document.fonts.load('500 100px "Playfair Display"', 'LANGSURF').then(fit).catch(() => {});
  }
}
