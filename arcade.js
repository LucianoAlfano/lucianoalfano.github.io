'use strict';
/* Arcade upgrade layer: boot screen, hero entrance, text scramble, scroll reveals,
   level tracking, count-up stats, achievement toast, header behaviour, back to top. */
(() => {
  window.__arcadeOK = true;
  const html = document.documentElement;
  const motionOK = matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const once = key => { try { if (sessionStorage.getItem(key)) return false; sessionStorage.setItem(key, '1'); } catch (e) {} return true; };

  /* ---------- Text scramble ---------- */
  const GLYPHS = '▓▒░#%&@$*+=<>/\\01ABCDEFXYZ';
  const scramble = (el, dur = 650) => {
    if (!motionOK || el.dataset.scrambled) return;
    el.dataset.scrambled = '1';
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement.closest('.sym') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push({ node: walker.currentNode, final: walker.currentNode.nodeValue });
    if (!nodes.length) return;
    el.setAttribute('aria-label', label);
    const t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      nodes.forEach(({ node, final }) => {
        const cut = Math.floor(final.length * p);
        let out = '';
        for (let i = 0; i < final.length; i++) {
          const c = final[i];
          out += (i < cut || /[\s▶★·&/]/.test(c)) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        node.nodeValue = out;
      });
      if (p < 1) requestAnimationFrame(tick);
      else { nodes.forEach(({ node, final }) => { node.nodeValue = final; }); el.removeAttribute('aria-label'); }
    };
    requestAnimationFrame(tick);
  };

  /* ---------- Header: shadow + hide on scroll down ---------- */
  const header = () => {
    const h = $('.site-header'); if (!h) return;
    let last = scrollY, queued = false;
    const update = () => {
      queued = false;
      const y = scrollY, open = !!$('.nav-links.open'), lb = !!$('#image-lightbox:not([hidden])');
      h.classList.toggle('scrolled', y > 10);
      if (!motionOK || open || lb || y < 200 || y < last - 6) h.classList.remove('nav-hide');
      else if (y > last + 6) h.classList.add('nav-hide');
      last = y;
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    h.addEventListener('focusin', () => h.classList.remove('nav-hide'));
    update();
  };

  /* ---------- Hero entrance ---------- */
  const hero = () => {
    const sec = $('.page-hero'); if (!sec) return;
    const title = $('.arcade-title', sec);
    let d = 120;
    [...sec.children].forEach(el => {
      if (el === title) {
        title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());
        [...title.childNodes].forEach(node => {
          if (node.nodeType !== 3) return;
          const frag = document.createDocumentFragment();
          [...node.textContent].forEach(c => {
            const s = document.createElement('span');
            s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true');
            s.style.setProperty('--d', `${d}ms`); d += 35;
            frag.append(s);
          });
          node.replaceWith(frag);
        });
        d += 60;
        return;
      }
      el.classList.add('ld'); el.style.setProperty('--d', `${d}ms`); d += 110;
    });
    const kicker = $('.kicker', sec);
    return () => kicker && setTimeout(() => scramble(kicker, 800), 100);
  };

  /* ---------- Press start = warp jump ---------- */
  const pressStart = () => {
    $$('.press-start').forEach(b => b.addEventListener('click', () => {
      if (motionOK) dispatchEvent(new CustomEvent('arcade:warp'));
    }));
  };

  /* ---------- Reveals ---------- */
  const reveals = () => {
    if (!('IntersectionObserver' in window)) return;
    $$('.project-grid').forEach(grid => {
      let i = 0;
      $$(':scope > .photo, :scope > .story, :scope > .phone-row > .photo, :scope > .duo-row > .photo', grid).forEach(el => {
        el.dataset.k = i++;
        if (el.matches('.story')) $$('li', el).forEach((li, n) => li.style.setProperty('--li', n));
      });
    });
    const targets = $$('.photo, .story, .rv');
    html.classList.add('io');
    const io = new IntersectionObserver(entries => {
      let n = 0;
      entries.filter(e => e.isIntersecting).forEach(e => {
        const el = e.target;
        el.style.setProperty('--d', `${Math.min(n++, 4) * 90}ms`);
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    targets.forEach(el => io.observe(el));
    addEventListener('beforeprint', () => targets.forEach(el => el.classList.add('in')));
  };

  /* ---------- Scramble kickers + tags as they appear ---------- */
  const scrambleOnView = () => {
    if (!motionOK || !('IntersectionObserver' in window)) return;
    const els = $$('main .kicker, main .tag, .panel h3').filter(el => !el.closest('.page-hero'));
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { io.unobserve(e.target); scramble(e.target); }
    }), { threshold: 0.6 });
    els.forEach(el => io.observe(el));
  };

  /* ---------- Active level in the level-select bar + achievement ---------- */
  const levels = () => {
    const links = $$('.project-index a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const seen = new Set();
    const set = id => links.forEach(a => {
      const on = a.getAttribute('href') === `#${id}`;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      set(e.target.id); seen.add(e.target.id);
      if (seen.size === links.length && once('la-achv')) achievement('ACHIEVEMENT UNLOCKED: ALL 5 LEVELS VIEWED');
    }), { rootMargin: '-40% 0px -55% 0px' });
    $$('section.project').forEach(s => io.observe(s));
    const start = $('#projects-start');
    if (start) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(''); }), { rootMargin: '-40% 0px -55% 0px' }).observe(start);
  };

  const achievement = msg => {
    const t = document.createElement('div');
    t.className = 'toast achv'; t.setAttribute('role', 'status');
    t.innerHTML = '<b aria-hidden="true">★</b><span></span>';
    t.querySelector('span').textContent = msg;
    document.body.append(t);
    setTimeout(() => t.remove(), 2700);
  };

  /* ---------- Count-up stats ---------- */
  const counters = () => {
    const els = $$('[data-count]');
    if (!els.length || !motionOK || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, pad = el.textContent.length, t0 = performance.now();
      const tick = now => {
        const p = Math.min(1, (now - t0) / 1100);
        el.textContent = String(Math.round(to * p)).padStart(pad, '0');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    els.forEach(el => io.observe(el));
  };

  /* ---------- Zoom hint on photos ---------- */
  const zoomHints = () => $$('.photo').forEach(f => {
    const s = document.createElement('span');
    s.className = 'zoom-hint'; s.setAttribute('aria-hidden', 'true'); s.textContent = 'ZOOM +';
    f.append(s);
  });

  /* ---------- Finale stars ---------- */
  const stars = () => $$('.finale-card').forEach(card => {
    const box = document.createElement('div');
    box.className = 'stars'; box.setAttribute('aria-hidden', 'true');
    [[6, 18, 0], [92, 14, .5], [12, 82, .9], [88, 78, .2], [50, 8, 1.1], [30, 90, .7], [72, 88, 1.3]]
      .forEach(([x, y, dl]) => { const i = document.createElement('i'); i.textContent = '★'; i.style.cssText = `left:${x}%;top:${y}%;animation-delay:${dl}s`; box.append(i); });
    card.prepend(box);
  });

  /* ---------- Back to top ---------- */
  const toTop = () => $$('.to-top').forEach(b => b.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: motionOK ? 'smooth' : 'auto' });
    $('#main')?.focus({ preventScroll: true });
  }));

  /* ---------- Boot screen ---------- */
  const boot = start => {
    if (!html.classList.contains('boot')) { html.classList.add('ready'); start && start(); return; }
    const el = document.createElement('div');
    el.className = 'boot'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="boot-inner"><p>LA-BIOS v26.12 · PLAYER 1</p><p>CHECKING SYSTEMS....... <b>OK</b></p><p>LOADING 5 BUILDS....... <b>OK</b></p><div class="boot-bar"><i></i></div><p class="boot-ready">▶ PRESS START</p></div>';
    document.body.append(el);
    html.classList.add('boot-lock'); html.classList.remove('boot');
    let done = false;
    const end = () => {
      if (done) return; done = true;
      el.classList.add('off');
      removeEventListener('keydown', end);
      setTimeout(() => { html.classList.remove('boot-lock'); html.classList.add('ready'); start && start(); }, 120);
      setTimeout(() => el.remove(), 650);
    };
    const go = () => { if (done) return; el.classList.add('play'); setTimeout(end, 1600); };
    const fonts = document.fonts && document.fonts.load ? document.fonts.load('10px "Press Start 2P"') : Promise.resolve();
    Promise.race([fonts, new Promise(r => setTimeout(r, 600))]).catch(() => {}).then(go);
    el.addEventListener('click', end);
    addEventListener('keydown', end);
  };

  const init = () => {
    header();
    toTop();
    pressStart();
    levels();
    zoomHints();
    stars();
    if (!motionOK) { html.classList.remove('boot'); html.classList.add('ready'); return; }
    const afterHero = hero();
    reveals();
    scrambleOnView();
    counters();
    boot(afterHero);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
