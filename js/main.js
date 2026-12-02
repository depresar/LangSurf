{
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Прелоадер ---------- */
  const pl = document.getElementById('pl');
  const plNum = document.getElementById('plNum');
  const minTime = reduce ? 200 : 1700;
  const t0 = performance.now();
  let pageReady = document.readyState === 'complete';
  let finished = false;
  window.addEventListener('load', () => { pageReady = true; });

  const tick = (now) => {
    const p = Math.min(1, (now - t0) / minTime);
    const shown = pageReady ? p : Math.min(p, .9);
    plNum.textContent = Math.round(shown * 100);
    if (p >= 1 && pageReady) return finish();
    requestAnimationFrame(tick);
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    plNum.textContent = '100';
    pl.classList.add('done');
    root.classList.add('loaded');
    setTimeout(() => { pl.hidden = true; }, 1100);
    startCounters();
  };
  requestAnimationFrame(tick);
  setTimeout(finish, 4500); // страховка, если что-то грузится слишком долго

  /* ---------- Счётчики в hero ---------- */
  function startCounters() {
    document.querySelectorAll('[data-count]').forEach((el, i) => {
      const end = +el.dataset.count;
      if (reduce) { el.textContent = end; return; }
      const dur = 1600, start = performance.now() + 500 + i * 120;
      el.textContent = '0';
      const step = (now) => {
        const p = Math.max(0, Math.min(1, (now - start) / dur));
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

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
  const targets = document.querySelectorAll('[data-r], #steps, #ftWord');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add(e.target.id === 'steps' ? 'go' : 'in');
        io.unobserve(e.target);
      });
    }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(el => io.observe(el));
  } else {
    targets.forEach(el => el.classList.add('in', 'go'));
  }

  /* ---------- Слайдер отзывов ---------- */
  const track = document.getElementById('rvTrack');
  const slides = [...track.children];
  const dots = document.getElementById('rvDots');
  dots.innerHTML = slides.map((_, i) => `<button aria-label="Отзыв ${i + 1}"></button>`).join('');
  const dotBtns = [...dots.children];
  let cur = 0;
  const go = (i) => {
    cur = (i + slides.length) % slides.length;
    track.scrollTo({ left: slides[cur].offsetLeft - track.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  };
  const sync = () => {
    const x = track.scrollLeft;
    let best = 0;
    slides.forEach((s, i) => {
      if (Math.abs(s.offsetLeft - track.offsetLeft - x) < Math.abs(slides[best].offsetLeft - track.offsetLeft - x)) best = i;
    });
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
}
