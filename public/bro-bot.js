/* BROSKI "Bro Bot" – free website chat helper (11 Dec 2026).
   Pure front-end, no paid API, no data stored. Answers from window.BROSKI_CONFIG.
   Rules: no health/vet claims, orders go to the website, humans via WhatsApp/email. */
(function () {
  if (window.__broBot) return;
  window.__broBot = true;

  var C = function () { return window.BROSKI_CONFIG || {}; };
  var AD = '/broski-product-motion-ad-720.mp4';
  var AD_POSTER = '/broski-hero-mobile-poster.webp';

  function track(name, extra) {
    try { window.BroskiAnalytics && window.BroskiAnalytics.trackEvent && window.BroskiAnalytics.trackEvent(name, extra || {}); } catch (e) {}
  }
  function product(id) {
    var list = C().PRODUCTS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function price(id, fallback) { var p = product(id); return p && p.price ? p.price : fallback; }
  function waUrl(text) {
    var n = (C().WHATSAPP_NUMBER || '').toString().replace(/\D/g, '');
    return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(text) : '';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- styles ---------- */
  var css = [
    '.whatsapp-float{display:none!important}',
    '.bb-launch{position:fixed;right:24px;bottom:96px;z-index:96;display:flex;align-items:center;gap:8px;border:0;cursor:pointer;',
    'background:#30180f;color:#fff9ed;font:700 20px/1 Gaegu,cursive;padding:10px 16px 10px 10px;border-radius:999px;',
    'box-shadow:0 10px 26px rgba(48,24,15,.35);transition:transform .25s ease}',
    '.bb-launch:hover{transform:translateY(-2px) rotate(-2deg)}',
    '.bb-face{width:36px;height:36px;border-radius:50%;background:#e2a72e;display:grid;place-items:center;font-size:22px;animation:bbWag 2.6s ease-in-out infinite}',
    '@keyframes bbWag{0%,80%,100%{transform:rotate(0)}85%{transform:rotate(-14deg)}90%{transform:rotate(12deg)}95%{transform:rotate(-6deg)}}',
    '.bb-tip{position:fixed;right:24px;bottom:150px;z-index:96;max-width:230px;background:#fff9ed;color:#30180f;border:2px solid #30180f;',
    'border-radius:16px 16px 4px 16px;padding:10px 30px 10px 12px;font:600 14px/1.35 "DM Sans",system-ui,sans-serif;box-shadow:0 8px 20px rgba(48,24,15,.2);animation:bbPop .35s ease}',
    '.bb-tip b{font-family:Gaegu,cursive;font-size:18px;color:#984b30}',
    '.bb-tip button{position:absolute;top:4px;right:6px;border:0;background:none;font-size:16px;cursor:pointer;color:#30180f}',
    '@keyframes bbPop{from{opacity:0;transform:translateY(10px) scale(.95)}to{opacity:1;transform:none}}',
    '.bb-panel{position:fixed;right:24px;bottom:24px;z-index:1000;width:370px;max-width:calc(100vw - 24px);height:560px;max-height:calc(100vh - 48px);',
    'display:flex;flex-direction:column;background:#fff9ed;color:#30180f;border:2px solid #30180f;border-radius:22px;overflow:hidden;',
    'box-shadow:0 18px 50px rgba(48,24,15,.35);font:15px/1.45 "DM Sans",system-ui,sans-serif;animation:bbPop .3s ease}',
    '.bb-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#30180f;color:#fff9ed}',
    '.bb-head h2{margin:0;font:700 26px/1 Gaegu,cursive;letter-spacing:-.5px}',
    '.bb-head h2 span{display:inline-block;color:#e2a72e;transform:rotate(-4deg)}',
    '.bb-head p{margin:2px 0 0;font-size:12px;opacity:.8}',
    '.bb-x{margin-left:auto;border:0;background:#fff9ed22;color:#fff9ed;width:34px;height:34px;border-radius:50%;font-size:18px;cursor:pointer}',
    '.bb-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}',
    '.bb-m{max-width:86%;padding:9px 12px;border-radius:16px;white-space:pre-line;animation:bbPop .25s ease;word-wrap:break-word}',
    '.bb-bot{align-self:flex-start;background:#fff;border:1.5px solid #62442c40;border-bottom-left-radius:4px}',
    '.bb-me{align-self:flex-end;background:#e2a72e;color:#30180f;font-weight:600;border-bottom-right-radius:4px}',
    '.bb-m a.bb-cta{display:inline-block;margin-top:8px;background:#984b30;color:#fff9ed;padding:7px 12px;border-radius:999px;text-decoration:none;font-weight:700}',
    '.bb-m a.bb-wa{background:#1f9d55}',
    '.bb-m video{display:block;width:100%;max-width:280px;border-radius:12px;margin-top:6px;background:#30180f}',
    '.bb-dots span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#984b30;animation:bbDot 1s infinite}',
    '.bb-dots span:nth-child(2){animation-delay:.15s}.bb-dots span:nth-child(3){animation-delay:.3s}',
    '@keyframes bbDot{0%,100%{opacity:.3;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}',
    '.bb-chips{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;border-top:1.5px dashed #62442c40}',
    '.bb-chip{border:1.5px solid #30180f;background:#fff;color:#30180f;border-radius:999px;padding:6px 10px;font:600 13px/1 "DM Sans",system-ui,sans-serif;cursor:pointer}',
    '.bb-chip:hover{background:#30180f;color:#fff9ed}',
    '.bb-form{display:flex;gap:6px;padding:10px 12px 12px}',
    '.bb-form input{flex:1;min-width:0;border:1.5px solid #30180f;border-radius:999px;padding:10px 14px;font:15px "DM Sans",system-ui,sans-serif;background:#fff;color:#30180f}',
    '.bb-form button{border:0;background:#984b30;color:#fff9ed;border-radius:999px;padding:0 16px;font:700 18px Gaegu,cursive;cursor:pointer}',
    '@media (max-width:768px){.bb-launch{right:12px;bottom:66px;padding:6px 12px 6px 6px;font-size:18px}.bb-face{width:32px;height:32px;font-size:19px}',
    '.bb-tip{right:12px;bottom:116px}.bb-panel{right:0;bottom:0;width:100vw;max-width:100vw;height:88vh;max-height:88vh;border-radius:22px 22px 0 0;border-bottom:0}}',
    '@media (prefers-reduced-motion:reduce){.bb-face,.bb-m,.bb-panel,.bb-tip{animation:none!important}}'
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- answers ---------- */
  var ORDER = '/#shop';
  function A() {
    var b = price('bro-bites', 149), m = price('bro-mix', 179), c = price('combo', 295);
    return {
      menu: { t: 'Hey bro! 🐶 I\'m Bro Bot. Ask me anything, or tap a button below.' },
      prices: { t: '🦴 Bro Bites – Classic Crunch (400 g): ₹' + b + '\n🦴 Bro Mix – Happy Mix (400 g): ₹' + m + '\n🎁 Bro Combo (both packs): ₹' + c + ' – 10% off', cta: ['Shop now', ORDER] },
      order: { t: 'Ordering takes 1 minute bro:\n1. Pick your pack in the shop\n2. Add your address\n3. Pay online – done! ✅\nFirst order gets a free 50 g taste pack inside 🎁', cta: ['Go to shop', ORDER] },
      delivery: { t: '🚚 We deliver around Nangloi, West Delhi.\nFree delivery on orders from ₹' + c + ' near Nangloi.\nType your 6-digit pincode and I\'ll check it for you.' },
      ingredients: { t: 'Bro Bites: Real Chicken, Egg Powder, Whole Wheat Flour, Rice Flour, Corn Flour, Fish Oil, Vegetable Oil, Sodium Bicarbonate, Flavours, Permitted Colours.\n\nBro Mix: Chicken Powder, Egg Powder, Whole Wheat Flour, Rice Flour, Corn Flour, Fish Oil, Vegetable Oil, Sodium Bicarbonate, Flavours, Colour.\n\n⚠️ Both contain chicken and egg (non-veg). Best before 12 months from packing.' },
      veg: { t: 'Not veg, bro – both Bro Bites and Bro Mix contain chicken and egg. 🍗🥚' },
      feed: { t: 'These are treats, not a full meal. Give a few biscuits as a reward and follow the feeding guide on the pack. If your dog has allergies or a special diet, check with your vet first.' },
      sample: { t: '🎁 Your first order on our site gets a free 50 g taste pack inside. No code needed.', cta: ['Order now', ORDER] },
      track: { t: 'Track your order with the order number from your confirmation 👇', cta: ['Track order', '/order/'] },
      shops: { t: 'Run a pet shop? 🏪 Bro, let\'s talk trade terms – tap below and Lakshay will reply.', wa: 'Hi BROSKI! We run a pet shop and want to know trade terms.' },
      ad: { t: 'Here\'s the BROSKI ad 🎬 turn the sound on!', video: true },
      human: { t: 'Sure bro! Lakshay replies on WhatsApp (Mon–Sat, 10 am – 7 pm). Or email ' + (C().EMAIL || 'support@broskipetfood.com') + '.', wa: 'Hi BROSKI! I have a question.' },
      thanks: { t: 'Anytime bro! 🐾 Give your good boy a pat from us.' },
      fallback: { t: 'Hmm, didn\'t get that bro 🐾 Try a button below, or talk to Lakshay.', wa: '' }
    };
  }
  var CHIPS = [['💰 Prices', 'prices'], ['🛒 How to order', 'order'], ['🚚 Delivery', 'delivery'], ['🦴 Ingredients', 'ingredients'],
    ['🎁 Free taste pack', 'sample'], ['📦 Track order', 'track'], ['🎬 Watch our ad', 'ad'], ['🏪 For shops', 'shops'], ['💬 Talk to Lakshay', 'human']];
  var RULES = [
    [/\b(hi|hello|hey|hii+|namaste|yo|menu|start)\b/, 'menu'],
    [/(price|cost|rate|kitn|kitna|kya rate|₹|rs\b|combo|offer|discount)/, 'prices'],
    [/(track|status|where.*order|kab aay|kab milega|order no)/, 'track'],
    [/(order|buy|kharid|purchase|pay|checkout|lena)/, 'order'],
    [/(deliver|shipping|pincode|pin code|courier|area|location|kaha)/, 'delivery'],
    [/(veg|vegetarian|non.?veg|egg|chicken|meat)/, 'veg'],
    [/(ingredient|contain|made of|kya hai|allerg|expiry|best before|shelf)/, 'ingredients'],
    [/(how much.*(give|feed)|kitne de|daily|feed|puppy|small dog|meal)/, 'feed'],
    [/(sample|free|taste|trial)/, 'sample'],
    [/(shop|wholesale|bulk|retail|dealer|distributor)/, 'shops'],
    [/(\bad\b|video|commercial|reel)/, 'ad'],
    [/(human|person|call|talk|whatsapp|contact|number|lakshay|help)/, 'human'],
    [/(thank|thanks|thx|shukriya|dhanyavad|ok\b|okay|cool|nice)/, 'thanks']
  ];

  /* ---------- UI ---------- */
  var panel, log, launcher, tip, input, history = [];

  function add(html, who) {
    var d = document.createElement('div');
    d.className = 'bb-m ' + (who === 'me' ? 'bb-me' : 'bb-bot');
    d.innerHTML = html;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }
  function reply(key, extra) {
    var a = A()[key] || A().fallback;
    track('bro_bot_answer', { topic: key });
    var dots = add('<span class="bb-dots"><span></span><span></span><span></span></span>', 'bot');
    setTimeout(function () {
      var h = esc(extra || a.t);
      if (a.cta) h += '<br><a class="bb-cta" href="' + a.cta[1] + '">' + esc(a.cta[0]) + ' →</a>';
      if (a.wa !== undefined) {
        var u = waUrl(a.wa || ('Hi BROSKI! ' + (history.slice(-1)[0] || '')));
        if (u) h += '<br><a class="bb-cta bb-wa" target="_blank" rel="noopener noreferrer" href="' + u + '">WhatsApp Lakshay</a>';
      }
      if (a.video) h += '<video src="' + AD + '" poster="' + AD_POSTER + '" controls playsinline preload="none"></video>';
      dots.innerHTML = h;
      log.scrollTop = log.scrollHeight;
    }, 450);
  }
  function pinReply(pin) {
    var ok = (C().DELIVERY_PINCODES || []).indexOf(pin) !== -1;
    track('bro_bot_pincode', { ok: ok });
    if (ok) return reply('delivery', '✅ Yes bro, we deliver to ' + pin + '! Free delivery on orders from ₹' + price('combo', 295) + '. Usually today or tomorrow.');
    reply('human', '😔 Not in ' + pin + ' yet – arriving soon! WhatsApp Lakshay and we\'ll check if we can still get it to you.');
  }
  function ask(text) {
    text = (text || '').trim();
    if (!text) return;
    history.push(text);
    add(esc(text), 'me');
    var pin = text.match(/\b(\d{6})\b/);
    if (pin) return pinReply(pin[1]);
    var q = text.toLowerCase();
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(q)) return reply(RULES[i][1]);
    reply('fallback');
  }
  function build() {
    panel = document.createElement('section');
    panel.className = 'bb-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Bro Bot chat');
    panel.innerHTML =
      '<div class="bb-head"><div class="bb-face" aria-hidden="true">🐶</div><div><h2>Bro <span>Bot</span></h2><p>BROSKI helper · replies instantly</p></div>' +
      '<button class="bb-x" type="button" aria-label="Close chat">✕</button></div>' +
      '<div class="bb-log" aria-live="polite"></div><div class="bb-chips"></div>' +
      '<form class="bb-form"><input type="text" placeholder="Ask, or type your pincode…" aria-label="Your message" maxlength="200"><button type="submit">Send</button></form>';
    log = panel.querySelector('.bb-log');
    input = panel.querySelector('input');
    var chips = panel.querySelector('.bb-chips');
    CHIPS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'bb-chip'; b.textContent = c[0];
      b.onclick = function () { history.push(c[0]); add(esc(c[0]), 'me'); reply(c[1]); };
      chips.appendChild(b);
    });
    panel.querySelector('form').onsubmit = function (e) { e.preventDefault(); ask(input.value); input.value = ''; };
    panel.querySelector('.bb-x').onclick = close;
    document.body.appendChild(panel);
    reply('menu');
  }
  function open() {
    hideTip();
    track('bro_bot_open');
    if (!panel) build(); else panel.style.display = '';
    launcher.style.display = 'none';
    if (window.matchMedia('(min-width:769px)').matches) setTimeout(function () { input.focus(); }, 50);
  }
  function close() {
    if (panel) panel.style.display = 'none';
    launcher.style.display = '';
    launcher.focus();
  }
  function hideTip() { if (tip) { tip.remove(); tip = null; } try { sessionStorage.setItem('bb_tip', '1'); } catch (e) {} }

  function init() {
    launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'bb-launch';
    launcher.setAttribute('aria-label', 'Open Bro Bot chat');
    launcher.innerHTML = '<span class="bb-face" aria-hidden="true">🐶</span><span>Bro Bot</span>';
    launcher.onclick = open;
    document.body.appendChild(launcher);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel && panel.style.display !== 'none') close(); });

    var seen = false;
    try { seen = sessionStorage.getItem('bb_tip') === '1'; } catch (e) {}
    if (!seen && !/\/admin/.test(location.pathname)) {
      setTimeout(function () {
        if (panel || tip) return;
        tip = document.createElement('div');
        tip.className = 'bb-tip';
        tip.innerHTML = '<b>Hey bro!</b> Prices, delivery, ingredients – ask me 🐾<button type="button" aria-label="Dismiss">✕</button>';
        tip.querySelector('button').onclick = function (e) { e.stopPropagation(); hideTip(); };
        tip.onclick = open;
        document.body.appendChild(tip);
      }, 9000);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
