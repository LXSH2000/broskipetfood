/* BROSKI "Bro voice" motion (9 Dec 2026). No dependencies, ~3 KB.
   - draws a hand-drawn rust swoosh under every accent word (like the intro), with a little wiggle
   - walking paw trails, bone wag, count-up numbers, fade-up reveals
   - window.broPawBurst(x, y) for paw confetti
   Works on the React home page and the static pages. Respects reduced motion. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PAW = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="12" cy="16" rx="5" ry="4"/><ellipse cx="5" cy="10" rx="2" ry="3" transform="rotate(-25 5 10)"/><ellipse cx="10" cy="6" rx="2" ry="3"/><ellipse cx="16" cy="6" rx="2" ry="3"/><ellipse cx="20" cy="11" rx="2" ry="3" transform="rotate(25 20 11)"/></svg>';
  window.BRO_PAW_SVG = PAW;

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      io.unobserve(el);
      if (el.hasAttribute('data-count')) countUp(el);
      el.classList.add(el.matches('.bro-accent, section h2 .serif') ? 'is-drawn' : 'is-in');
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.2 }) : null;

  function watch(el) {
    if (!io || reduce) { el.classList.add('is-in', 'is-drawn'); return; }
    io.observe(el);
  }

  function countUp(el) {
    var to = parseFloat(el.getAttribute('data-count')) || 0;
    if (reduce || to <= 1) { el.textContent = to; return; }
    var t0 = null, dur = 900;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function swoosh(el) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'bro-swoosh');
    svg.setAttribute('viewBox', '0 0 200 20');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M4 13 C 50 5, 110 4, 196 9');
    p.setAttribute('pathLength', '1');
    svg.appendChild(p);
    el.appendChild(svg);
  }

  function paws(el) {
    var n = parseInt(el.getAttribute('data-paws') || '7', 10), html = '';
    for (var i = 0; i < n; i++) {
      var x = 4 + i * (92 / Math.max(1, n - 1));
      var y = i % 2 ? 4 : 22;
      html += '<i style="left:' + x + '%;top:' + y + 'px;--i:' + i + ';--r:' + (78 + (i % 2 ? -12 : 12)) + 'deg">' + PAW + '</i>';
    }
    el.innerHTML = html;
    el.setAttribute('aria-hidden', 'true');
  }

  function scan() {
    document.querySelectorAll('.bro-accent:not([data-bv]), #root section h2 .serif:not([data-bv])').forEach(function (el) {
      el.setAttribute('data-bv', '');
      // 11 Dec 2026 (Lakshay): underline only where a heading opts in with data-swoosh
      if (el.hasAttribute('data-swoosh')) swoosh(el);
      watch(el);
    });
    document.querySelectorAll('.bro-paws:not([data-bv])').forEach(function (el) { el.setAttribute('data-bv', ''); paws(el); watch(el); });
    document.querySelectorAll('[data-bro-reveal]:not([data-bv]), [data-count]:not([data-bv]), .bro-wag:not([data-bv]), .bro-wag-zone:not([data-bv]), .bk-pcard:not([data-bv])').forEach(function (el) {
      el.setAttribute('data-bv', ''); watch(el);
    });
  }

  window.broPawBurst = function (x, y, count) {
    if (reduce) return;
    count = count || 14;
    for (var i = 0; i < count; i++) {
      var s = document.createElement('span');
      s.className = 'bro-burst';
      var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
      s.style.left = (x - 11) + 'px'; s.style.top = (y - 11) + 'px';
      s.style.setProperty('--x', Math.cos(a) * d + 'px');
      s.style.setProperty('--y', (Math.sin(a) * d - 40) + 'px');
      s.style.setProperty('--r', (Math.random() * 120 - 60) + 'deg');
      s.style.color = ['#ad482b', '#e2a72e', '#5a4033'][i % 3];
      s.innerHTML = PAW;
      document.body.appendChild(s);
      setTimeout(function (n) { return function () { n.remove(); }; }(s), 1200);
    }
  };
  window.broPop = function (el) { if (!el || reduce) return; el.classList.remove('bro-pop'); void el.offsetWidth; el.classList.add('bro-pop'); };

  function start() {
    scan();
    // the home page is rendered by React after this script: keep scanning briefly, then on DOM changes
    var n = 0, t = setInterval(function () { scan(); if (++n > 20) clearInterval(t); }, 400);
    if ('MutationObserver' in window) {
      var pending = false;
      new MutationObserver(function () {
        if (pending) return; pending = true;
        requestAnimationFrame(function () { pending = false; scan(); });
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
