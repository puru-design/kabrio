{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Nav: glass on scroll, hide going down, show going up */
  const nav = $('.nav');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('is-scrolled', y > 20);
    nav.classList.toggle('is-hidden', y > 300 && y > lastY + 4);
    if (y < lastY - 4) nav.classList.remove('is-hidden');
    lastY = y;
    litManifesto();
  };
  addEventListener('scroll', onScroll, { passive: true });

  /* Reveal on scroll, with a small stagger for siblings */
  $$('.reveal').forEach(el => {
    const sibs = $$(':scope > .reveal', el.parentElement);
    el.style.setProperty('--d', (sibs.indexOf(el) * 0.08).toFixed(2) + 's');
  });
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal, .steps, .footer-mark').forEach(el => revealObs.observe(el));

  /* Rotating hero word */
  const words = $$('.rot-word');
  let wi = 0;
  if (!reduce && words.length > 1) {
    setInterval(() => {
      const cur = words[wi];
      cur.classList.remove('is-on'); cur.classList.add('is-out');
      wi = (wi + 1) % words.length;
      const next = words[wi];
      next.classList.remove('is-out');
      void next.offsetWidth;
      next.classList.add('is-on');
      setTimeout(() => cur.classList.remove('is-out'), 800);
    }, 2600);
  }

  /* Sketch → shipped wipe */
  const s2s = $('#s2s');
  let target = 50, current = 50, idle = true, t0 = performance.now();
  const setFromEvent = e => {
    const r = s2s.getBoundingClientRect();
    target = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
    idle = false;
  };
  s2s.addEventListener('pointermove', setFromEvent);
  s2s.addEventListener('pointerdown', setFromEvent);
  s2s.addEventListener('pointerleave', () => { idle = true; t0 = performance.now(); });
  const tick = now => {
    if (idle && !reduce) target = 50 + Math.sin((now - t0) / 1800) * 28;
    current += (target - current) * 0.12;
    s2s.style.setProperty('--x', current.toFixed(2) + '%');
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  /* Work list: floating preview that follows the cursor */
  const tones = { a: '#0B1D10', b: '#E4572E', c: '#3E6B4A', d: '#1F3A5F' };
  const prev = $('.work-preview');
  let px = 0, py = 0, cx = 0, cy = 0;
  $$('.work-row').forEach(row => {
    row.addEventListener('mouseenter', () => { prev.style.setProperty('--tone', tones[row.dataset.tone]); prev.classList.add('is-on'); });
    row.addEventListener('mouseleave', () => prev.classList.remove('is-on'));
  });

  /* Custom cursor + magnetic buttons */
  const cursor = $('.cursor');
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });
  if (fine) {
    const follow = () => {
      cx += (px - cx) * 0.2; cy += (py - cy) * 0.2;
      cursor.style.transform = `translate(${cx}px,${cy}px)`;
      prev.style.left = cx + 24 + 'px'; prev.style.top = cy + 'px';
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    $$('a, button, .s2s').forEach(el => {
      el.addEventListener('mouseenter', () => cursor.classList.add('big'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('big'));
    });
    if (!reduce) $$('.magnetic').forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.25, dy = (e.clientY - r.top - r.height / 2) * 0.35;
        btn.style.transform = `translate(${dx}px,${dy}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }

  /* Accordion: one open at a time */
  const items = $$('.acc-item');
  items.forEach(item => {
    $('.acc-btn', item).addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      items.forEach(i => { i.classList.remove('is-open'); $('.acc-btn', i).setAttribute('aria-expanded', 'false'); });
      if (open) { item.classList.add('is-open'); $('.acc-btn', item).setAttribute('aria-expanded', 'true'); }
    });
  });

  /* Manifesto: words light up as you scroll through it */
  const man = $('#manifesto');
  man.innerHTML = man.textContent.trim().split(/\s+/).map(w => `<span class="w">${w.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>`).join(' ');
  const manWords = $$('.w', man);
  function litManifesto() {
    const r = man.getBoundingClientRect();
    const p = reduce ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
    const n = Math.round(p * manWords.length);
    manWords.forEach((w, i) => w.classList.toggle('lit', i < n));
  }
  litManifesto();

  /* Copy email with feedback */
  const copyBtn = $('.copy-btn');
  copyBtn.addEventListener('click', async () => {
    const label = $('.copy-label', copyBtn);
    try { await navigator.clipboard.writeText(copyBtn.dataset.copy); label.textContent = 'Copied ✓'; }
    catch { label.textContent = copyBtn.dataset.copy; }
    copyBtn.classList.add('done');
    setTimeout(() => { label.textContent = 'Copy email'; copyBtn.classList.remove('done'); }, 1800);
  });

  /* Studio clock (IST) + year */
  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
  const setClock = () => { clock.textContent = fmt.format(new Date()) + ' IST'; };
  setClock(); setInterval(setClock, 30000);
  $('#year').textContent = new Date().getFullYear();

  onScroll();
}
