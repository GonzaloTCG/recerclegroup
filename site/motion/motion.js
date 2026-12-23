/* RECERCLE · Movimiento a medida. Sin dependencias. Con "reducir movimiento" activo no hace nada. */
(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Botones: punto de entrada del cursor
  addEventListener('pointerover', e => {
    const b = e.target.closest?.('.Button-dark,.Button-sky');
    if (!b || b.contains(e.relatedTarget)) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--rcl-x', e.clientX - r.left + 'px');
    b.style.setProperty('--rcl-y', e.clientY - r.top + 'px');
  }, { passive: true });

  // Vídeo de marca. La ventana es un pop-up de Elementor (Plantillas > Pop-ups) que abre el enlace .rcl-film-open.
  // Aquí se abre, se marca de dónde sale el círculo y se pone en marcha o se para el vídeo.
  addEventListener('click', e => {
    const btn = e.target.closest?.('.rcl-film-open');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    root.style.setProperty('--rcl-at', `${r.left + r.width / 2}px ${r.top + r.height / 2}px`);
    const open = () => {
      const popup = window.elementorFrontend?.documentsManager?.documents?.[btn.dataset.popup];
      if (!popup?.elementHTML) return false; // sin esto Elementor aún no lo ha preparado y saldría vacío
      try {
        popup.showModal();
        return true;
      } catch { return false; }
    };
    if (open()) return e.preventDefault();
    // Elementor aún está cargando: se espera un poco. Si no llega, el enlace abre el propio vídeo
    if (document.readyState === 'complete') return;
    e.preventDefault();
    const until = performance.now() + 8000;
    const wait = setInterval(() => {
      if (open()) return clearInterval(wait);
      if (performance.now() < until) return;
      clearInterval(wait);
      location.href = btn.href;
    }, 100);
  });
  const film = e => {
    const id = e.detail?.id;
    return id && document.querySelector(`#elementor-popup-modal-${id} video[data-src]`);
  };
  addEventListener('elementor/popup/show', e => {
    const v = film(e);
    if (!v) return;
    if (!v.src) v.src = innerWidth * Math.min(devicePixelRatio, 2) > 1400 ? v.dataset.src : v.dataset.srcSmall;
    v.onended = () => window.elementorFrontend.documentsManager.documents[e.detail.id].getModal().hide();
    v.currentTime = 0;
    v.play().catch(() => {});
  });
  addEventListener('elementor/popup/hide', () => document.querySelectorAll('video[data-src]').forEach(v => v.pause()));

  if (calm) return;

  // Transición entre páginas: recuerda dónde se hizo clic
  addEventListener('click', e => {
    if (!e.target.closest?.('a[href]') || !e.clientX) return;
    try { sessionStorage.setItem('rclOrigin', e.clientX + ',' + e.clientY); } catch {}
  }, true);
  addEventListener('pagereveal', e => {
    if (!e.viewTransition) return;
    try {
      const [x, y] = (sessionStorage.getItem('rclOrigin') || '').split(',');
      sessionStorage.removeItem('rclOrigin');
      if (!y) return;
      root.style.setProperty('--rcl-ox', x + 'px');
      root.style.setProperty('--rcl-oy', y + 'px');
    } catch {}
  });

  const start = () => {
    if (document.body.classList.contains('elementor-editor-active')) return;
    const page = document.querySelector('[data-elementor-type=wp-page]');
    const NS = 'http://www.w3.org/2000/svg';
    const vh = innerHeight;
    const below = el => el.getBoundingClientRect().top > vh * .92;
    const css = el => getComputedStyle(el);
    const svg = (box, inner, cls = '') => {
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', box);
      s.setAttribute('aria-hidden', 'true');
      s.setAttribute('class', 'rcl-svg ' + cls);
      s.innerHTML = inner;
      return s;
    };

    const io = new IntersectionObserver(list => list.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      io.unobserve(target);
      target.classList.add('rcl-in');
      target.rclDone?.();
    }), { rootMargin: '0px 0px -12% 0px' });
    const reveal = (el, cls, delay = 0) => {
      if (cls) el.classList.add(cls);
      if (delay) el.style.setProperty('--d', delay + 'ms');
      io.observe(el);
    };

    // Tareas ligadas al scroll: cada una recibe la posición actual
    const tasks = [];

    const words = (el, wrap) => {
      let i = 0;
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const texts = [];
      while (walk.nextNode()) texts.push(walk.currentNode);
      texts.forEach(t => {
        const f = document.createDocumentFragment();
        t.data.split(/(\s+)/).forEach(w => f.append(w.trim() ? wrap(w, i++) : w));
        t.replaceWith(f);
      });
      return i;
    };
    const span = (txt, cls) => {
      const s = document.createElement('span');
      if (cls) s.className = cls;
      s.append(txt);
      return s;
    };

    if (page) {
      // El bloque de cierre (mapa) vive en la plantilla del pie, igual en todas las páginas
      const closing = document.querySelector('.elementor-location-footer section');
      const all = s => [page, closing].flatMap(r => r ? [...r.querySelectorAll(s)] : []);
      const boxes = all('[data-e-type=e-flexbox]').map(el => ({ el, s: css(el) }));

      // Portada: anillos que se trazan y órbita con el lema
      const rings = boxes.filter(({ el, s }) => s.borderTopLeftRadius === '50%' && el.querySelector('img'));
      if (rings.length === 2) {
        const [outer, inner] = rings.map(r => r.el);
        const motto = (page.querySelector('h1')?.textContent || '').trim();
        const arc = 'M300 1A299 299 0 1 1 78 100';
        const loop = `M300 24a276 276 0 1 1-.01 0`;
        const len = Math.round(2 * Math.PI * 276);
        const s = svg('0 0 600 600',
          `<g class="rcl-orbit"><path class="rcl-draw" pathLength="1" d="${arc}" fill="none" stroke="currentColor" stroke-width="2"/>
           <path class="rcl-head" d="M93 84 70.500 93.300 85.500 106.700Z" fill="currentColor"/>
           <path id="rcl-loop" d="${loop}" fill="none"/>
           <text transform="rotate(8 300 300)"><textPath href="#rcl-loop" textLength="${len - 12}">${Array(7).fill(0).map((_, i) => `<tspan${i ? ' dx="12"' : ''}>${motto}</tspan><tspan dx="12">●</tspan>`).join('')}</textPath></text></g>
           <circle class="rcl-draw" pathLength="1" cx="300" cy="300" r="263" fill="none" stroke="currentColor" stroke-width="2" transform="rotate(90 300 300)" style="--d:200ms"/>`);
        outer.style.position = 'relative';
        outer.style.borderColor = inner.style.borderColor = 'transparent';
        s.style.cssText = 'inset:-2px;color:var(--ink);width:calc(100% + 4px);height:calc(100% + 4px)';
        outer.append(s);
        const orbit = s.querySelector('.rcl-orbit');
        orbit.style.transformOrigin = '300px 300px';
        requestAnimationFrame(() => requestAnimationFrame(() => outer.classList.add('rcl-in')));
        let a = -70;
        tasks.push(y => {
          if (y > outer.offsetHeight + vh) return false;
          const goal = y * .16;
          a += (goal - a) * .07;
          orbit.style.transform = `rotate(${a.toFixed(2)}deg)`;
          return Math.abs(goal - a) > .05;
        });
      }

      // Proceso: círculos numerados enlazados en secuencia
      const stacked = innerWidth < 768;
      const steps = boxes.filter(({ el, s }) => s.borderTopLeftRadius === '50%' && !el.querySelector('img') && below(el));
      steps.forEach(({ el }, i) => {
        const col = el.parentElement, d = stacked ? 0 : i * 380;
        const ring = svg('0 0 96 96', '<circle class="rcl-draw" pathLength="1" cx="48" cy="48" r="47" fill="none" stroke="var(--ink)" stroke-width="2" transform="rotate(-90 48 48)"/>');
        ring.style.cssText = 'inset:-2px;width:calc(100% + 4px);height:calc(100% + 4px)';
        el.append(ring);
        reveal(el, 'rcl-step', d);
        const next = steps[i + 1]?.el;
        if (!next) return;
        const link = document.createElement('i');
        link.className = 'rcl-link';
        const w = el.offsetWidth, h = el.offsetHeight;
        const gap = parseFloat(css(col.parentElement).columnGap) || 0;
        link.style.cssText = `left:${w + 14}px;width:calc(100% + ${gap - w - 28}px);top:${h / 2 - 1}px`;
        col.style.position = 'relative';
        col.style.setProperty('--d', d + 'ms');
        col.append(link);
        io.observe(col);
      });

      // Filas con filete: se trazan de izquierda a derecha
      const rows = boxes.filter(({ el, s }) =>
        s.borderTopLeftRadius !== '50%' && (parseFloat(s.borderTopWidth) || parseFloat(s.borderBottomWidth)) && below(el)).map(r => r.el)
        .filter((el, _, list) => !list.some(o => o !== el && el.contains(o))); // con filas anidadas, sólo las interiores
      rows.forEach(el => {
        const near = rows.filter(r => r.parentElement === el.parentElement);
        reveal(el, 'rcl-row', Math.min(near.indexOf(el), 3) * 110);
      });
      const inRow = el => rows.some(r => r.contains(el));

      // Frases manifiesto: se entintan palabra a palabra al avanzar
      const ink = all('h2').filter(el => {
        const sec = el.closest('section');
        return below(el) && sec && el.textContent.trim().length > 60 && !/^rgba?\((255, 255, 255|0, 0, 0, 0)\b/.test(css(sec).backgroundColor);
      });
      ink.forEach(el => {
        const n = words(el, w => span(w));
        el.classList.add('rcl-ink');
        const parts = [...el.querySelectorAll('span')];
        let last = -1;
        tasks.push(() => {
          const r = el.getBoundingClientRect();
          if (last === n || r.top > vh * 1.2) return false;
          const p = (vh * .86 - r.top) / (vh * .4 + r.height * .5);
          const k = Math.max(last, Math.min(n, Math.round(p * n)));
          if (k !== last) parts.forEach((s, i) => { s.style.opacity = i < k ? 1 : .22; });
          last = k;
          return false;
        });
      });

      // Cifras: cuentan hasta su valor
      all('h2,h3').forEach(el => {
        const m = el.textContent.trim().match(/^(\d[\d.,]*)(\s?\D{0,4})$/);
        if (!m || !below(el)) return;
        const text = el.textContent, end = +m[1].replace(/\D/g, '');
        el.rclNumber = true;
        el.style.fontVariantNumeric = 'tabular-nums';
        el.rclDone = () => {
          const t0 = performance.now();
          const tick = t => {
            const p = Math.min(1, Math.max(0, (t - t0) / 1600));
            el.textContent = p < 1 ? Math.round(end * (1 - (1 - p) ** 4)).toLocaleString('en-US') + m[2] : text;
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        };
        io.observe(el);
      });

      // Titulares: suben palabra a palabra y luego recuperan su HTML original
      all('h2').forEach(el => {
        if (!below(el) || ink.includes(el) || inRow(el) || el.rclNumber) return;
        const html = el.innerHTML;
        const n = words(el, (w, i) => {
          const o = span(span(w), 'rcl-word');
          o.style.setProperty('--i', i);
          return o;
        });
        el.rclDone = () => setTimeout(() => { el.innerHTML = html; }, 950 + n * 45);
        io.observe(el);
      });

      // Textos y botones
      const isStep = el => steps.some(s => s.el.contains(el));
      all('.Text,.Lead,h3,[class*=Button-],.wpcf7,svg:not(.rcl-svg):not(.rcl-svg *)').forEach(el => {
        if (!below(el) || inRow(el) || el.rclNumber || isStep(el) || el.closest('.wpcf7') !== (el.matches('.wpcf7') ? el : null)) return;
        const stepCol = steps.findIndex(s => s.el.parentElement === el.parentElement);
        const i = [...el.parentElement.children].indexOf(el);
        reveal(el, 'rcl-up', stepCol >= 0 ? (stacked ? 150 : stepCol * 380 + 300) : Math.min(i, 4) * 80);
      });

      // Imágenes
      all('img').forEach(el => {
        const full = el.parentElement === page;
        if (full) {
          const y0 = parseFloat(css(el).objectPosition.split(' ')[1]) || 50;
          const iris = below(el);
          tasks.push(() => {
            const r = el.getBoundingClientRect();
            if (r.top > vh * 1.1 || r.bottom < 0) return false;
            const p = (vh - r.top) / (vh + r.height);
            el.style.objectPosition = `50% ${(y0 + (p - .5) * 36).toFixed(1)}%`;
            if (iris) {
              const q = Math.min(1, Math.max(0, (vh - r.top) / (r.height * .5 + vh * .3)));
              el.style.clipPath = q < 1 ? `circle(${(16 + 56 * q).toFixed(1)}%)` : 'none';
            }
            return false;
          });
        } else if (below(el)) {
          if (/world-map/.test(el.src)) {
            // El mapa se abre desde Elche, sede de Recercle
            const x = 45.6, y = 44.2, box = el.parentElement;
            el.style.cssText += `--ox:${x}%;--oy:${y}%;--or:110%`;
            const s = svg('0 0 799 466',
              [0, 1, 2].map(i => `<circle class="rcl-pulse" style="--i:${i}" cx="${7.99 * x}" cy="${4.66 * y}" r="120"/>`).join('') +
              `<circle class="rcl-pin" cx="${7.99 * x}" cy="${4.66 * y}" r="9" fill="var(--ink)" stroke="var(--paper)" stroke-width="4"/>`);
            box.style.position = 'relative';
            s.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px`;
            addEventListener('resize', () => {
              s.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px`;
            });
            box.append(s);
            io.observe(box);
          }
          reveal(el, 'rcl-iris');
        }
      });
    }

    // Cabecera: la C da una vuelta y media de arriba abajo
    const cta = document.querySelectorAll('.elementor-location-header li.rcl-cta');
    let turn = 0;
    tasks.push(y => {
      const goal = 540 * y / Math.max(1, root.scrollHeight - vh);
      turn += (goal - turn) * .12;
      cta.forEach(c => c.style.setProperty('--rcl-turn', turn.toFixed(1) + 'deg'));
      return Math.abs(goal - turn) > .2;
    });

    // Pie: el logotipo se compone letra a letra y la C completa su giro
    const logo = document.querySelector('.elementor-location-footer a.e-image-link-base');
    const src = logo?.querySelector('img')?.src;
    if (src && below(logo)) fetch(src).then(r => r.ok ? r.text() : Promise.reject()).then(t => {
      const d = t.match(/ d="([^"]+)"/)[1];
      const letters = [];
      d.split(/(?=M)/).forEach(p => {
        const x = parseFloat(p.slice(1));
        const at = [900, 1900, 2850, 3700, 4640, 5700, 6560, 7350, 1e5].findIndex(e => x < e);
        (letters[at] ||= []).push(p);
      });
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', '0 0 7782 1024');
      s.setAttribute('aria-hidden', 'true');
      s.innerHTML = letters.map((p, i) => `<g class="rcl-l${i === 5 ? ' rcl-c' : ''}" style="--i:${i}"><path d="${p.join('')}"/></g>`).join('');
      logo.append(s);
      logo.classList.add('rcl-logo');
      io.observe(logo);
    }).catch(() => {});

    let busy = false;
    const frame = () => {
      const y = scrollY;
      busy = tasks.map(t => t(y)).some(Boolean);
      if (busy) requestAnimationFrame(frame);
    };
    const kick = () => { if (!busy) { busy = true; requestAnimationFrame(frame); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick, { passive: true });
    kick();
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();
