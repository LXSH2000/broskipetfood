/* BROSKI HQ – admin v2 behaviour (9 Dec 2026)
   Adds: page titles in Bro voice, drawer nav on phones, dashboard trend + "needs you" list,
   real Reports, and a CMP-08 quarter summary that actually filters by period.
   Works on top of the page's own functions (same globals, same data). */
(function () {
  'use strict';

  var TITLES = {
    today: ["Today's", 'hustle.'],
    orders: ['All', 'orders.'],
    packing: ['Pack it', 'up.'],
    billing: ['Bills &amp;', 'dues.'],
    reports: ['The', 'numbers.'],
    customers: ['Your', 'bros.'],
    samples: ['Taste', 'packs.'],
    waitlist: ['Next', 'areas.'],
    feedback: ['What bros', 'say.'],
    export: ['Export', 'data.'],
    settings: ['Shop', 'settings.']
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return (typeof escapeHtml === 'function') ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function inr(n) { return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN'); }
  function day(d) { return (typeof localDay === 'function') ? localDay(d) : new Date(d).toISOString().slice(0, 10); }
  function addDays(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; }
  function orders() { try { return cachedOrders || []; } catch (e) { return []; } }
  function docs() { try { return cachedDocuments || []; } catch (e) { return []; } }
  function liveOrders() { return orders().filter(function (o) { return o.status !== 'cancelled'; }); }
  function salesDocs() {
    return docs().filter(function (d) { return d.status !== 'cancelled' && d.status !== 'converted' && ['bill', 'estimate', 'daily'].indexOf(d.doc_type) > -1; });
  }
  function docBalance(d) {
    var total = Number(d.total || 0);
    var paid = Number(d.paid_amount || (d.payment_status === 'paid' ? total : 0));
    return Math.max(0, total - paid);
  }

  /* ---------- Header: greeting, title, drawer ---------- */
  function greet() {
    var h = new Date().getHours();
    var part = h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    var date = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    var el = $('admHello'); if (el) el.textContent = part + ', Lakshay · ' + date;
  }
  function setTitle(tab) {
    var t = TITLES[tab] || TITLES.today, el = $('admPageTitle');
    if (el) el.innerHTML = t[0] + ' <span class="bro-accent">' + t[1] + '</span>';
    document.title = 'BROSKI HQ · ' + (tab ? tab.charAt(0).toUpperCase() + tab.slice(1) : 'Today');
  }
  function openNav(open) {
    document.body.classList.toggle('adm-nav-open', !!open);
    var s = $('admScrim'); if (s) s.hidden = !open;
    var b = $('admBurger'); if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function goTab(tab) {
    var btn = document.querySelector('.adm-nav-tabs .adm-tab-btn[data-tab="' + tab + '"]');
    if (btn) btn.click();
  }

  function wire() {
    greet(); setInterval(greet, 60000);
    document.querySelectorAll('.adm-nav-tabs .adm-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.dataset.tab; if (!tab) return;
        setTitle(tab); openNav(false);
        var sec = $('tab-' + tab);
        if (sec) { sec.classList.remove('hq-enter'); void sec.offsetWidth; sec.classList.add('hq-enter'); }
        if (tab === 'today') renderDash();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    var burger = $('admBurger'); if (burger) burger.addEventListener('click', function () { openNav(!document.body.classList.contains('adm-nav-open')); });
    var scrim = $('admScrim'); if (scrim) scrim.addEventListener('click', function () { openNav(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') openNav(false); });
    var nb = $('admNewBill'); if (nb) nb.addEventListener('click', function () {
      goTab('billing'); if (typeof switchBillingSubTab === 'function') switchBillingSubTab('new');
    });
    var rf = $('admRefreshAll'); if (rf) rf.addEventListener('click', async function () {
      rf.disabled = true; rf.textContent = '↻ Refreshing…';
      try {
        await Promise.all([
          typeof loadTodayData === 'function' && loadTodayData(),
          typeof loadDocuments === 'function' && loadDocuments(),
          typeof loadSamples === 'function' && loadSamples(),
          typeof loadCustomers === 'function' && loadCustomers(),
          typeof loadWaitlist === 'function' && loadWaitlist(),
          typeof loadFeedback === 'function' && loadFeedback()
        ]);
      } catch (e) { /* each loader logs its own error */ }
      rf.disabled = false; rf.textContent = '↻ Refresh';
    });
    setTitle('today');
  }

  /* ---------- Charts (plain SVG, no library) ---------- */
  function barChart(points, opts) {
    opts = opts || {};
    var W = 640, H = 190, padL = 6, padB = 22, padT = 18;
    var n = points.length, max = Math.max.apply(null, points.map(function (p) { return p.v + (p.v2 || 0); }).concat([1]));
    var bw = (W - padL * 2) / n, gap = Math.min(10, bw * 0.28);
    var svg = '<svg class="hq-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.label || 'Chart') + '">';
    [0.5, 1].forEach(function (f) { var y = padT + (H - padT - padB) * (1 - f); svg += '<line class="grid" x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '"/>'; });
    points.forEach(function (p, i) {
      var x = padL + i * bw + gap / 2, w = bw - gap;
      var h1 = (H - padT - padB) * (p.v / max), h2 = (H - padT - padB) * ((p.v2 || 0) / max);
      var y1 = H - padB - h1, y2 = y1 - h2;
      svg += '<rect class="bar' + (p.today ? ' is-today' : '') + '" x="' + x + '" y="' + y1 + '" width="' + w + '" height="' + Math.max(h1, p.v ? 2 : 0) + '" rx="4"><title>' + esc(p.title || '') + '</title></rect>';
      if (h2 > 0) svg += '<rect x="' + x + '" y="' + y2 + '" width="' + w + '" height="' + h2 + '" rx="4" fill="#e2a72e"><title>' + esc(p.title || '') + '</title></rect>';
      if ((p.v + (p.v2 || 0)) > 0 && n <= 16) svg += '<text class="val" x="' + (x + w / 2) + '" y="' + (y2 - 5) + '" text-anchor="middle">' + esc(p.short || '') + '</text>';
      if (p.label) svg += '<text class="axis" x="' + (x + w / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(p.label) + '</text>';
    });
    return svg + '</svg>';
  }
  function short(n) { n = Math.round(n); return n >= 100000 ? (n / 100000).toFixed(1) + 'L' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n); }

  function dailySeries(days) {
    var map = {}, out = [];
    liveOrders().forEach(function (o) { if (o.created_at) { var k = day(o.created_at); map[k] = (map[k] || 0) + Number(o.total || 0); } });
    var dmap = {};
    salesDocs().forEach(function (d) { if (d.doc_date && !d.order_id && d.doc_type !== 'daily') { dmap[d.doc_date] = (dmap[d.doc_date] || 0) + Number(d.total || 0); } });
    var today = day();
    for (var i = days - 1; i >= 0; i--) {
      var dt = addDays(-i), k = day(dt), v = map[k] || 0, v2 = dmap[k] || 0;
      out.push({
        k: k, v: v, v2: v2, today: k === today,
        label: days <= 16 ? dt.toLocaleDateString('en-IN', { day: 'numeric' }) : (dt.getDate() === 1 || i === days - 1 || i === 0 ? dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''),
        short: short(v + v2),
        title: dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · Online ' + inr(v) + (v2 ? ' · Shop bills ' + inr(v2) : '')
      });
    }
    return out;
  }

  /* ---------- Today: trend + needs-you ---------- */
  function renderDash() {
    var trend = $('dashTrend'), attn = $('dashAttention');
    if (!trend || !attn) return;
    var s = dailySeries(14);
    var sum = s.reduce(function (a, p) { return a + p.v + p.v2; }, 0);
    var prev = 0, cutoff = day(addDays(-27)), start = day(addDays(-13));
    liveOrders().forEach(function (o) { var k = o.created_at && day(o.created_at); if (k && k >= cutoff && k < start) prev += Number(o.total || 0); });
    salesDocs().forEach(function (d) { if (!d.order_id && d.doc_type !== 'daily' && d.doc_date >= cutoff && d.doc_date < start) prev += Number(d.total || 0); });
    var delta = prev > 0 ? Math.round((sum - prev) / prev * 100) : null;
    trend.innerHTML =
      '<div class="adm-panel-head"><h3 class="adm-panel-title">Last 14 <span class="bro-accent">days.</span></h3>' +
      '<span class="adm-panel-sub">' + inr(sum) + ' sold' + (delta === null ? '' : ' · ' + (delta >= 0 ? '▲ ' : '▼ ') + Math.abs(delta) + '% vs the 14 days before') + '</span></div>' +
      barChart(s, { label: 'Sales for the last 14 days' }) +
      '<div class="hq-legend"><span><i style="background:#e9dcc8"></i>Online orders</span><span><i style="background:#e2a72e"></i>Shop bills</span><span><i style="background:#ad482b"></i>Today</span></div>';

    var o = orders(), items = [];
    var placed = o.filter(function (x) { return x.status === 'placed'; }).length;
    var toPack = o.filter(function (x) { return x.status === 'confirmed'; }).length;
    var onWay = o.filter(function (x) { return x.status === 'out_for_delivery'; }).length;
    var cod = o.filter(function (x) { return x.payment_method === 'cod' && x.payment_status === 'unpaid' && x.status === 'delivered'; });
    var codAmt = cod.reduce(function (a, x) { return a + Number(x.total || 0); }, 0);
    var today = day();
    var overdue = salesDocs().filter(function (d) { return d.due_date && d.due_date < today && docBalance(d) > 0; });
    var overdueAmt = overdue.reduce(function (a, d) { return a + docBalance(d); }, 0);
    var dues = salesDocs().filter(function (d) { return docBalance(d) > 0; }).reduce(function (a, d) { return a + docBalance(d); }, 0);
    var samples = 0; try { samples = (cachedSamples || []).filter(function (x) { return x.status === 'reserved'; }).length; } catch (e) {}

    if (placed) items.push(['🆕', 'rust', placed + ' new order' + (placed > 1 ? 's' : '') + ' to confirm', 'Call or WhatsApp, then confirm', 'orders']);
    if (toPack) items.push(['📦', '', toPack + ' to pack', 'Open the packing list', 'packing']);
    if (onWay) items.push(['🛵', '', onWay + ' out for delivery', 'Mark delivered when done', 'orders']);
    if (codAmt) items.push(['💵', 'rust', inr(codAmt) + ' COD not marked paid', cod.length + ' delivered order' + (cod.length > 1 ? 's' : ''), 'orders']);
    if (overdueAmt) items.push(['⏰', 'rust', inr(overdueAmt) + ' overdue from shops', overdue.length + ' bill' + (overdue.length > 1 ? 's' : '') + ' past due date', 'billing:dues']);
    else if (dues) items.push(['🧾', '', inr(dues) + ' pending on credit', 'Not due yet', 'billing:dues']);
    if (samples) items.push(['🎁', 'green', samples + ' taste pack' + (samples > 1 ? 's' : '') + ' reserved', 'Add to the next order', 'samples']);

    attn.innerHTML = '<div class="adm-panel-head"><h3 class="adm-panel-title">Needs <span class="bro-accent">you.</span></h3></div>' +
      (items.length ? '<ul class="hq-attn">' + items.map(function (it) {
        return '<li data-go="' + it[4] + '" tabindex="0"><span class="dot ' + it[1] + '">' + it[0] + '</span><span><b>' + esc(it[2]) + '</b><small>' + esc(it[3]) + '</small></span><span class="go">›</span></li>';
      }).join('') + '</ul>' : '<div class="hq-allgood">All clear, bro.<small>Nothing waiting on you right now.</small></div>');
    attn.querySelectorAll('[data-go]').forEach(function (li) {
      function go() {
        var g = li.getAttribute('data-go').split(':');
        goTab(g[0]); if (g[1] && typeof switchBillingSubTab === 'function') switchBillingSubTab(g[1]);
      }
      li.addEventListener('click', go);
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    });
  }

  /* ---------- Reports ---------- */
  var range = 30;
  function inRange(k) { return k >= day(addDays(-(range - 1))); }
  function renderReportsV2() {
    var wrap = $('reportsContent'); if (!wrap) return;
    var os = liveOrders().filter(function (o) { return o.created_at && inRange(day(o.created_at)); });
    var ds = salesDocs().filter(function (d) { return d.doc_date && inRange(d.doc_date) && !d.order_id && d.doc_type !== 'daily'; });
    var online = os.reduce(function (a, o) { return a + Number(o.total || 0); }, 0);
    var offline = ds.reduce(function (a, d) { return a + Number(d.total || 0); }, 0);
    var aov = os.length ? online / os.length : 0;

    var byPhone = {};
    os.forEach(function (o) { var k = o.phone || o.customer_phone || o.customer_id || o.address || o.id; byPhone[k] = (byPhone[k] || 0) + 1; });
    var buyers = Object.keys(byPhone).length, repeat = Object.keys(byPhone).filter(function (k) { return byPhone[k] > 1; }).length;

    var prod = {};
    os.forEach(function (o) { (Array.isArray(o.items) ? o.items : []).forEach(function (it) { var n = it.name || it.id || 'Item'; prod[n] = (prod[n] || 0) + Number(it.qty || 1); }); });
    ds.forEach(function (d) { (Array.isArray(d.items) ? d.items : []).forEach(function (it) { var n = it.name || it.id || 'Item'; prod[n] = (prod[n] || 0) + Number(it.qty || 1); }); });
    var prodList = Object.keys(prod).map(function (k) { return [k, prod[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
    var pmax = prodList.length ? prodList[0][1] : 1;

    var pay = {};
    os.forEach(function (o) { var k = (o.payment_method || 'other').toUpperCase(); pay[k] = (pay[k] || 0) + Number(o.total || 0); });
    ds.forEach(function (d) { var k = (d.payment_method || 'cash').toUpperCase(); pay[k] = (pay[k] || 0) + Number(d.total || 0); });
    var payList = Object.keys(pay).map(function (k) { return [k, pay[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    var paymax = payList.length ? payList[0][1] : 1;

    var shops = {};
    ds.forEach(function (d) { var n = (d.party && d.party.name) || (d.meta && (d.meta.customer_name || d.meta.name)); if (n && !/walk-?in/i.test(n)) shops[n] = (shops[n] || 0) + Number(d.total || 0); });
    var shopList = Object.keys(shops).map(function (k) { return [k, shops[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);

    var dues = salesDocs().filter(function (d) { return docBalance(d) > 0; }).reduce(function (a, d) { return a + docBalance(d); }, 0);
    var cancelled = orders().filter(function (o) { return o.status === 'cancelled' && o.created_at && inRange(day(o.created_at)); }).length;

    function bars(list, max, money) {
      if (!list.length) return '<div class="hq-empty">No sales in this period yet.</div>';
      return '<div class="hq-bars">' + list.map(function (r) {
        return '<div class="r"><span>' + esc(r[0]) + '</span><span class="t"><i style="width:' + Math.max(4, r[1] / max * 100) + '%"></i></span><b>' + (money ? inr(r[1]) : r[1]) + '</b></div>';
      }).join('') + '</div>';
    }

    wrap.innerHTML =
      '<div class="adm-toolbar"><div class="hq-range" id="hqRange">' + [7, 30, 90].map(function (n) { return '<button type="button" data-r="' + n + '" class="' + (n === range ? 'on' : '') + '">' + n + ' days</button>'; }).join('') + '</div>' +
      '<span class="adm-panel-sub">Cancelled orders are left out.</span></div>' +
      '<div class="adm-kpi-grid">' +
      kpi('Total sales', inr(online + offline), 'Online + shop bills') +
      kpi('Online orders', os.length, inr(online)) +
      kpi('Shop bills', ds.length, inr(offline)) +
      kpi('Avg online order', inr(aov), 'per order') +
      kpi('Repeat buyers', buyers ? Math.round(repeat / buyers * 100) + '%' : '–', repeat + ' of ' + buyers + ' bought again') +
      kpi('Pending dues', inr(dues), 'all time, all shops') +
      '</div>' +
      '<div class="adm-panel" style="margin-bottom:16px"><div class="adm-panel-head"><h3 class="adm-panel-title">Sales, day by <span class="bro-accent">day.</span></h3><span class="adm-panel-sub">' + cancelled + ' cancelled in this period</span></div>' +
      barChart(dailySeries(range), { label: 'Daily sales' }) +
      '<div class="hq-legend"><span><i style="background:#e9dcc8"></i>Online orders</span><span><i style="background:#e2a72e"></i>Shop bills</span></div></div>' +
      '<div class="hq-grid-2">' +
      '<div class="adm-panel"><div class="adm-panel-head"><h3 class="adm-panel-title">Best <span class="bro-accent">sellers.</span></h3><span class="adm-panel-sub">packs sold</span></div>' + bars(prodList, pmax, false) + '</div>' +
      '<div class="adm-panel"><div class="adm-panel-head"><h3 class="adm-panel-title">How bros <span class="bro-accent">pay.</span></h3><span class="adm-panel-sub">by amount</span></div>' + bars(payList, paymax, true) + '</div>' +
      '</div>' +
      '<div class="adm-panel"><div class="adm-panel-head"><h3 class="adm-panel-title">Top <span class="bro-accent">shops.</span></h3><span class="adm-panel-sub">from bills, this period</span></div>' +
      (shopList.length ? '<ul class="hq-list">' + shopList.map(function (r) { return '<li><span>' + esc(r[0]) + '</span><b>' + inr(r[1]) + '</b></li>'; }).join('') + '</ul>' : '<div class="hq-empty">No pet-shop bills in this period yet.</div>') +
      '<p class="hq-note">Shop bills that came from an online order, and end-of-day bills, are not counted twice.</p></div>';

    wrap.querySelectorAll('#hqRange button').forEach(function (b) {
      b.addEventListener('click', function () { range = Number(b.getAttribute('data-r')); renderReportsV2(); });
    });
  }
  function kpi(label, value, hint) {
    return '<div class="adm-kpi-card"><span class="adm-kpi-label">' + esc(label) + '</span><span class="adm-kpi-value">' + esc(value) + '</span><span class="adm-kpi-hint">' + esc(hint) + '</span></div>';
  }

  /* ---------- CMP-08 (quarterly) ---------- */
  function fyQuarters() {
    var out = [], now = new Date();
    for (var i = 0; i < 6; i++) {
      var d = new Date(now.getFullYear(), now.getMonth() - i * 3, 1);
      var m = d.getMonth(), fyStart = m >= 3 ? d.getFullYear() : d.getFullYear() - 1;
      var q = m >= 3 ? Math.floor((m - 3) / 3) + 1 : 4;
      var startMonth = [3, 6, 9, 0][q - 1], startYear = q === 4 ? fyStart + 1 : fyStart;
      var key = fyStart + '-Q' + q;
      if (out.some(function (x) { return x.key === key; })) continue;
      var s = new Date(startYear, startMonth, 1), e = new Date(startYear, startMonth + 3, 0);
      out.push({
        key: key, from: day(s), to: day(e),
        label: 'Q' + q + ' ' + fyStart + '-' + String(fyStart + 1).slice(2) + ' (' + s.toLocaleDateString('en-IN', { month: 'short' }) + '–' + e.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) + ')',
        due: new Date(e.getFullYear(), e.getMonth() + 1, 18)
      });
    }
    return out;
  }
  function renderCmpV2() {
    var sel = $('cmpMonthSelect'), res = $('cmpSummaryResults'); if (!sel || !res) return;
    var qs = fyQuarters();
    if (!sel.options.length || sel.getAttribute('data-hq') !== '1') {
      sel.innerHTML = qs.map(function (q) { return '<option value="' + q.key + '">' + q.label + '</option>'; }).join('');
      sel.setAttribute('data-hq', '1');
      var lbl = sel.closest('.bk-card'); if (lbl) { var h = lbl.querySelector('h2'); if (h) h.textContent = 'CMP-08 quarter summary'; }
    }
    var q = qs.filter(function (x) { return x.key === sel.value; })[0] || qs[0];
    var list = docs().filter(function (d) {
      return (d.doc_type === 'bill' || d.doc_type === 'estimate' || d.doc_type === 'daily') && d.status === 'active' && d.doc_date >= q.from && d.doc_date <= q.to;
    });
    var months = {};
    list.forEach(function (d) { var k = d.doc_date.slice(0, 7); months[k] = (months[k] || 0) + Number(d.total || 0); });
    var total = list.reduce(function (a, d) { return a + Number(d.total || 0); }, 0);
    var tax = total * 0.01;
    res.innerHTML =
      '<div class="adm-kpi-grid" style="margin:16px 0;">' +
      kpi('Turnover this quarter', inr(total), list.length + ' sales documents') +
      kpi('Tax at 1% (estimate)', inr(tax), 'CGST ' + inr(tax / 2) + ' + SGST ' + inr(tax / 2)) +
      kpi('CMP-08 due by', q.due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), 'for this quarter') +
      '</div>' +
      '<ul class="hq-list">' + Object.keys(months).sort().map(function (k) {
        var d = new Date(k + '-01T12:00:00');
        return '<li><span>' + d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) + '</span><b>' + inr(months[k]) + '</b></li>';
      }).join('') + (Object.keys(months).length ? '' : '<li><span>No active bills or estimates in this quarter.</span><b>₹0</b></li>') + '</ul>' +
      '<p class="hq-note">Counts active Bills, Estimates and end-of-day bills by document date. Leaves out quotations, challans and cancelled documents. ' +
      'The 1% rate is the usual composition rate for traders – confirm the final figure with your CA before filing.</p>';
  }

  /* ---------- Hook into the page's own functions ---------- */
  function hook() {
    if (typeof loadTodayData === 'function') {
      var origToday = loadTodayData;
      loadTodayData = async function () { var r = await origToday.apply(this, arguments); try { renderDash(); } catch (e) { console.warn('[hq dash]', e); } return r; };
    }
    if (typeof loadDocuments === 'function') {
      var origDocs = loadDocuments;
      loadDocuments = async function () { var r = await origDocs.apply(this, arguments); try { renderDash(); } catch (e) {} return r; };
    }
    if (typeof loadSamples === 'function') {
      var origSamples = loadSamples;
      loadSamples = async function () { var r = await origSamples.apply(this, arguments); try { renderDash(); } catch (e) {} return r; };
    }
    if (typeof renderReports === 'function') { renderReports = renderReportsV2; }
    if (typeof renderCmpSummary === 'function') { renderCmpSummary = renderCmpV2; }
  }

  hook();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();

/* ---------- Orders as cards + order side panel + one-tap WhatsApp (round 2) ---------- */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return (typeof escapeHtml === 'function') ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function inr(n) { return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN'); }
  function all() { try { return cachedOrders || []; } catch (e) { return []; } }
  function cust(o) { try { return (cachedCustomers || []).filter(function (c) { return c.id === o.customer_id; })[0] || null; } catch (e) { return null; } }
  function phone10(o) { var c = cust(o); var p = (c && c.phone) || o.phone || ''; p = String(p).replace(/\D/g, '').slice(-10); return p.length === 10 ? p : ''; }
  function nameOf(o) { var c = cust(o); var n = (c && c.name) || ''; return n.trim() || 'Customer'; }
  function first(o) { var n = nameOf(o); return n === 'Customer' ? 'there' : n.split(' ')[0]; }
  function itemsLine(o) { return (Array.isArray(o.items) ? o.items : []).map(function (it) { return (it.name || 'Item').replace(/ – .*/, '') + ' × ' + (it.qty || 1); }).join(', '); }
  function ago(ts) {
    if (!ts) return '';
    var m = Math.round((Date.now() - new Date(ts).getTime()) / 60000);
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60); if (h < 24) return h + ' h ago';
    return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  var STATUS = { placed: 'New', confirmed: 'Confirmed', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
  var STEPS = ['placed', 'confirmed', 'out_for_delivery', 'delivered'];

  /* WhatsApp messages in Bro voice. No health claims. */
  function waText(kind, o) {
    var no = o.public_no || '', tot = inr(o.total), paid = o.payment_status === 'paid';
    if (kind === 'confirm') return 'Hi ' + first(o) + '! 🐾 Your BROSKI order ' + no + ' is confirmed.\n' + itemsLine(o) + ' · ' + tot + '\nWe\'ll deliver in the ' + (o.slot || 'next') + ' slot. Treat right, bro!\n– Team BROSKI';
    if (kind === 'out') return 'Hi ' + first(o) + '! Your BROSKI order ' + no + ' is out for delivery 🛵' + (paid ? '' : '\nPlease keep ' + tot + ' ready (cash or UPI).') + '\nSee you soon, bro!\n– Team BROSKI';
    if (kind === 'thanks') return 'Delivered! 🎉 Hope your bro loves it, ' + first(o) + '.\nPost a photo with #MyBroski and your dog could make our Top Bros board: https://broskipetfood.com/bros/\n– Team BROSKI';
    if (kind === 'pay') return 'Hi ' + first(o) + ', a gentle reminder: ' + tot + ' for BROSKI order ' + no + ' is still pending. You can pay by UPI or cash. Thanks, bro!\n– Team BROSKI';
    return '';
  }
  function waUrl(kind, o) { var p = phone10(o); return p ? 'https://wa.me/91' + p + '?text=' + encodeURIComponent(waText(kind, o)) : ''; }
  function suggestedWa(o) {
    if (o.status === 'placed' || o.status === 'confirmed') return ['confirm', 'Confirmed', 'WhatsApp: order confirmed'];
    if (o.status === 'out_for_delivery') return ['out', 'On the way', 'WhatsApp: out for delivery'];
    if (o.status === 'delivered' && o.payment_status !== 'paid') return ['pay', 'Remind', 'WhatsApp: payment reminder'];
    if (o.status === 'delivered') return ['thanks', 'Thank you', 'WhatsApp: thank-you + Top Bros'];
    return null;
  }
  function primary(o) {
    var id = o.id;
    if (o.status === 'placed') return '<button type="button" class="adm-action-btn adm-action-btn--primary" data-act="setOrderStatus(\'' + id + '\', \'confirmed\')">Confirm</button>';
    if (o.status === 'confirmed') return '<button type="button" class="adm-action-btn adm-action-btn--rust" data-act="setOrderStatus(\'' + id + '\', \'out_for_delivery\')">Dispatch</button>';
    if (o.status === 'out_for_delivery') return '<button type="button" class="adm-action-btn adm-action-btn--green" data-act="setOrderStatus(\'' + id + '\', \'delivered\')">Delivered</button>';
    if (o.status === 'delivered' && o.payment_status !== 'paid') return '<button type="button" class="adm-action-btn adm-action-btn--green" data-act="markOrderPaid(\'' + id + '\', \'cash\')">Mark paid</button>';
    if (o.status === 'delivered' && !o.bill_no) return '<button type="button" class="adm-action-btn" data-act="adminIssueBill(\'' + id + '\')">Issue bill</button>';
    return '';
  }
  function payChip(o) {
    if (o.status === 'cancelled') return '';
    if (o.payment_status === 'paid') return '<span class="hq-pay ok">Paid' + (o.payment_method === 'upi' ? ' online' : '') + '</span>';
    if (o.online_attempt_at) return '<span class="hq-pay warn">Online payment not finished</span>';
    return '<span class="hq-pay">Collect ' + inr(o.total) + '</span>';
  }

  function card(o) {
    var wa = suggestedWa(o), url = wa && waUrl(wa[0], o);
    return '<article class="hq-ocard is-' + esc(o.status) + '" data-oid="' + esc(o.id) + '" tabindex="0">' +
      '<header><b class="no">' + esc(o.public_no || String(o.id).slice(0, 8)) + '</b><span class="bk-badge bk-badge--' + esc(o.status) + '">' + esc(STATUS[o.status] || o.status) + '</span><span class="when">' + esc(ago(o.created_at)) + '</span></header>' +
      '<div class="who"><b>' + esc(nameOf(o)) + '</b><span>' + esc((o.address || '').slice(0, 60)) + (o.pincode ? ' · ' + esc(o.pincode) : '') + '</span></div>' +
      '<div class="what">' + esc(itemsLine(o) || '–') + '</div>' +
      '<div class="money"><b>' + inr(o.total) + '</b>' + payChip(o) + (o.slot ? '<span class="slot">' + esc(o.slot) + '</span>' : '') + '</div>' +
      '<footer>' + primary(o) +
      (url ? '<a class="adm-action-btn hq-wa" href="' + url + '" target="_blank" rel="noopener" title="' + esc(wa[2]) + '" data-stop>' + WA + '<span>' + esc(wa[1]) + '</span></a>' : '') +
      '<button type="button" class="adm-action-btn hq-more" data-open="' + esc(o.id) + '" aria-label="Order details">›</button></footer>' +
      '</article>';
  }
  var WA = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.7 2.6 4.1 3.6 1.5.7 2.1.7 2.9.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';

  function grid(list, emptyText) {
    if (!list.length) return '<div class="hq-empty-big">' + emptyText + '</div>';
    return '<div class="hq-ocards">' + list.map(card).join('') + '</div>';
  }

  function renderOrdersCards() {
    var wrap = $('ordersTableWrap'); if (!wrap) return;
    var q = (($('orderSearchInput') || {}).value || '').toLowerCase().trim();
    var f = ($('orderStatusFilter') || {}).value || 'all';
    var list = all().filter(function (o) {
      if (f !== 'all' && o.status !== f) return false;
      if (!q) return true;
      var c = cust(o) || {};
      return [o.public_no, o.address, o.pincode, o.status, c.name, c.phone, c.customer_code, itemsLine(o)].join(' ').toLowerCase().indexOf(q) > -1;
    });
    wrap.classList.add('hq-cards-host');
    wrap.innerHTML = grid(list, 'No orders match. <small>Try another search or status.</small>');
  }
  var lastToday = [];
  function renderTodayCards(orders) {
    var wrap = $('todayOrdersWrap'); if (!wrap) return;
    lastToday = orders || [];
    wrap.classList.add('hq-cards-host');
    wrap.innerHTML = grid(orders || [], 'No orders yet today. <small>New orders show up here by themselves (checked every 30 seconds).</small>');
  }

  /* ---------- Side panel ---------- */
  var openId = null;
  function ensurePanel() {
    if ($('hqDrawer')) return;
    var d = document.createElement('div');
    d.innerHTML = '<div class="hq-drawer-scrim" id="hqDrawerScrim" hidden></div><aside class="hq-drawer" id="hqDrawer" aria-hidden="true" role="dialog" aria-label="Order details"><div class="hq-drawer-in" id="hqDrawerIn"></div></aside>';
    document.body.appendChild(d);
    $('hqDrawerScrim').addEventListener('click', closePanel);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });
  }
  function closePanel() {
    openId = null;
    var d = $('hqDrawer'); if (d) { d.classList.remove('is-open'); d.setAttribute('aria-hidden', 'true'); }
    var s = $('hqDrawerScrim'); if (s) s.hidden = true;
  }
  function openPanel(id) {
    ensurePanel();
    var o = all().filter(function (x) { return x.id === id; })[0]; if (!o) return;
    openId = id;
    var c = cust(o) || {}, p = phone10(o);
    var stepIdx = STEPS.indexOf(o.status);
    var items = (Array.isArray(o.items) ? o.items : []).map(function (it) {
      var price = Number(it.price || it.rate || 0), qty = Number(it.qty || 1);
      return '<tr><td><b>' + esc(it.name || 'Item') + '</b></td><td class="r">× ' + qty + '</td><td class="r">' + (price ? inr(price * qty) : '') + '</td></tr>';
    }).join('');
    var tl = [];
    if (o.created_at) tl.push(['Order placed', o.created_at]);
    if (o.online_attempt_at) tl.push(['Tried paying online', o.online_attempt_at]);
    if (o.paid_at) tl.push(['Paid' + (o.payment_method ? ' (' + String(o.payment_method).toUpperCase() + ')' : '') + (o.utr ? ' · UTR ' + o.utr : ''), o.paid_at]);
    if (o.bill_no) tl.push(['Bill ' + o.bill_no + ' issued', o.bill_date]);
    if (o.updated_at && o.updated_at !== o.created_at) tl.push(['Last update: ' + (STATUS[o.status] || o.status), o.updated_at]);
    tl.sort(function (a, b) { return String(a[1]).localeCompare(String(b[1])); });
    var waBtns = ['confirm', 'out', 'thanks', 'pay'].map(function (k) {
      if (k === 'pay' && o.payment_status === 'paid') return '';
      var label = { confirm: 'Order confirmed', out: 'Out for delivery', thanks: 'Thank-you + Top Bros', pay: 'Payment reminder' }[k];
      return p ? '<a class="hq-wa-pill" target="_blank" rel="noopener" href="' + waUrl(k, o) + '">' + WA + label + '</a>' : '';
    }).join('');

    $('hqDrawerIn').innerHTML =
      '<header class="hq-dh"><div><span class="hq-dk">Order</span><h3>' + esc(o.public_no || String(o.id).slice(0, 8)) + '</h3><span class="hq-dsub">' + esc(new Date(o.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) + ' · ' + esc(o.channel || 'site') + '</span></div>' +
      '<button type="button" class="hq-x" id="hqDrawerClose" aria-label="Close">×</button></header>' +
      (o.status === 'cancelled'
        ? '<div class="hq-cancel">Cancelled' + (o.cancel_reason ? ' – ' + esc(o.cancel_reason) : '') + '</div>'
        : '<ol class="hq-steps">' + STEPS.map(function (s, i) { return '<li class="' + (i <= stepIdx ? 'done' : '') + (i === stepIdx ? ' now' : '') + '"><i></i><span>' + STATUS[s] + '</span></li>'; }).join('') + '</ol>') +
      '<section class="hq-dsec"><div class="hq-dk">Customer</div><b class="hq-big">' + esc(nameOf(o)) + '</b>' +
      (c.customer_code ? '<span class="hq-dsub">' + esc(c.customer_code) + '</span>' : '') +
      '<p>' + esc(o.address || '') + (o.landmark ? '<br><small>' + esc(o.landmark) + '</small>' : '') + '<br><small>Pincode ' + esc(o.pincode || '–') + ' · Slot ' + esc(o.slot || '–') + '</small></p>' +
      (p ? '<div class="hq-row"><a class="adm-action-btn" href="tel:+91' + p + '">📞 Call</a><a class="adm-action-btn hq-wa" target="_blank" rel="noopener" href="https://wa.me/91' + p + '">' + WA + ' WhatsApp</a><span class="hq-dsub">+91 ' + p.slice(0, 5) + ' ' + p.slice(5) + '</span></div>' : '<span class="hq-dsub">No phone on this order.</span>') + '</section>' +
      '<section class="hq-dsec"><div class="hq-dk">Items</div><table class="hq-items">' + items +
      (o.delivery_fee ? '<tr><td>Delivery</td><td></td><td class="r">' + inr(o.delivery_fee) + '</td></tr>' : '') +
      '<tr class="tot"><td>Total</td><td></td><td class="r">' + inr(o.total) + '</td></tr></table>' +
      '<div class="hq-row">' + payChip(o) + '<span class="hq-dsub">' + esc(String(o.payment_method || '').toUpperCase()) + '</span></div></section>' +
      (waBtns ? '<section class="hq-dsec"><div class="hq-dk">Quick WhatsApp</div><div class="hq-wa-list">' + waBtns + '</div><p class="hq-dsub">Opens WhatsApp with the message typed. You press send.</p></section>' : '') +
      '<section class="hq-dsec"><div class="hq-dk">Actions</div><div class="hq-drawer-actions">' + (typeof renderOrderActionButtons === 'function' ? renderOrderActionButtons(o) : '') + '</div></section>' +
      '<section class="hq-dsec"><div class="hq-dk">Timeline</div><ul class="hq-tl">' + tl.map(function (t) { return '<li><b>' + esc(t[0]) + '</b><span>' + esc(t[1] ? new Date(t[1]).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '') + '</span></li>'; }).join('') + '</ul></section>';
    $('hqDrawerClose').addEventListener('click', closePanel);
    var d = $('hqDrawer'); d.classList.add('is-open'); d.setAttribute('aria-hidden', 'false');
    $('hqDrawerScrim').hidden = false;
    if (!(history.state && history.state.hq === 'panel')) { try { history.pushState({ hq: 'panel', tab: (history.state || {}).tab }, ''); } catch (e) {} }
  }

  /* one click handler for all cards */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var act = t.closest && t.closest('[data-act]');
    if (act) { e.stopPropagation(); try { (new Function(act.getAttribute('data-act')))(); } catch (err) { console.warn(err); } return; }
    if (t.closest && t.closest('[data-stop]')) return;
    var op = t.closest && t.closest('[data-open]');
    if (op) { openPanel(op.getAttribute('data-open')); return; }
    var cardEl = t.closest && t.closest('.hq-ocard');
    if (cardEl && !t.closest('a,button')) openPanel(cardEl.getAttribute('data-oid'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('hq-ocard')) openPanel(e.target.getAttribute('data-oid'));
  });

  function refreshPanel() { if (openId) { var id = openId; setTimeout(function () { if (openId === id) openPanel(id); }, 0); } }

  if (typeof renderOrdersTable === 'function') renderOrdersTable = renderOrdersCards;
  if (typeof renderTodayOrdersTable === 'function') renderTodayOrdersTable = renderTodayCards;
  ['loadOrders', 'loadTodayData', 'loadCustomers'].forEach(function (fn) {
    if (typeof window[fn] !== 'function') return;
    var orig = window[fn];
    var wrapped = async function () { var r = await orig.apply(this, arguments); try { refreshPanel(); if (fn === 'loadCustomers') { renderOrdersCards(); renderTodayCards(lastToday); } } catch (e) {} return r; };
    if (fn === 'loadOrders') loadOrders = wrapped; else if (fn === 'loadTodayData') loadTodayData = wrapped; else loadCustomers = wrapped;
  });
  window.hqOpenOrder = openPanel;
})();

/* ---------- Phone back button: one step back inside HQ (panel → menu → previous tab) ---------- */
(function () {
  'use strict';
  var silent = false;
  function tabBtn(t) { return document.querySelector('.adm-nav-tabs .adm-tab-btn[data-tab="' + t + '"]'); }
  function drawerOpen() { var d = document.getElementById('hqDrawer'); return d && d.classList.contains('is-open'); }
  function start() {
    try { history.replaceState({ hq: 'tab', tab: 'today' }, '', location.pathname + location.search); } catch (e) {}
    document.querySelectorAll('.adm-nav-tabs .adm-tab-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (silent || !b.dataset.tab) return;
        var st = history.state || {};
        if (st.tab !== b.dataset.tab) history.pushState({ hq: 'tab', tab: b.dataset.tab }, '', location.pathname + location.search);
      });
    });

    // closing the panel / menu by tap also removes its back step
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest && (t.closest('#hqDrawerClose') || t.id === 'hqDrawerScrim') && history.state && history.state.hq === 'panel') { silent = true; history.back(); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawerOpen() && history.state && history.state.hq === 'panel') { silent = true; history.back(); }
    }, true);
    window.addEventListener('popstate', function (e) {
      if (silent) { silent = false; return; }
      var st = e.state || {};
      if (drawerOpen()) { var x = document.getElementById('hqDrawerClose'); if (x) x.click(); return; }
      if (document.body.classList.contains('adm-nav-open')) {
        var s = document.getElementById('admScrim'); if (s) s.click();
        var act = document.querySelector('.adm-nav-tabs .adm-tab-btn.active');
        history.pushState({ hq: 'tab', tab: act ? act.dataset.tab : 'today' }, '', location.pathname + location.search);
        return;
      }
      var active = document.querySelector('.adm-nav-tabs .adm-tab-btn.active');
      if (st.tab && (!active || active.dataset.tab !== st.tab)) { var b = tabBtn(st.tab); if (b) { silent = true; b.click(); silent = false; } }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
