/* =========================================================
   智慧冷链监控平台 V2 · 全局外壳交互（阶段一：全局视觉与导航）
   - 顶部横向主导航 / 悬停通栏二级面板 / 分组手风琴
   - 高亮滑块 / 页面转场 / 系统与口径抽屉 / 旧页签归并
   不修改原有数据层、适配器与业务渲染函数。
   ========================================================= */
(function () {
  'use strict';

  var V2 = window.V2 = window.V2 || {};
  V2.version = '2.0.0-stage1';
  V2.current = 'overview';

  var PAGES = ['overview', 'temp', 'energy', 'gas', 'alarm'];

  /* ---------- 图标（内联 SVG，统一线性风格） ---------- */
  function ic(name) {
    var p = {
      overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
      temp: '<path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z"/><path d="M12 8v6"/>',
      energy: '<path d="M13 2.8 5.5 13h5l-1 8.2L18 10h-5l0-7.2z" stroke-linejoin="round"/>',
      gas: '<path d="M4 8.5h9a2.5 2.5 0 1 0-2.5-2.5"/><path d="M4 12.5h13a2.5 2.5 0 1 1-2.5 2.5"/><path d="M4 16.5h6"/>',
      alarm: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
      status: '<path d="M12 3 4 6.5v5.4c0 4.6 3.2 7.6 8 9.1 4.8-1.5 8-4.5 8-9.1V6.5L12 3z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
      kpi: '<path d="M4 19V9"/><path d="M10 19V5"/><path d="M16 19v-7"/><path d="M22 19H2"/>',
      trend: '<path d="M3 17l5.5-6 4 3.5L21 6"/><path d="M15.5 6H21v5.5"/>',
      device: '<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
      cam: '<path d="M4 7.5h9a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z"/><path d="m15 10.5 5-2.5v8l-5-2.5"/>',
      plan: '<path d="M3.5 5.5 12 3l8.5 2.5v13L12 21l-8.5-2.5v-13z"/><path d="M12 3v18M3.5 12H12l8.5-3.5"/>',
      compare: '<path d="M4 6h10M4 12h16M4 18h7"/><circle cx="18" cy="6" r="1.6"/><circle cx="14" cy="18" r="1.6"/>',
      table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9 9.5v10M15 9.5v10"/>',
      history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5V9H8"/><path d="M12 8v4.5l3 1.8"/>',
      alert: '<path d="M12 3.5 2.8 19.5h18.4L12 3.5z" stroke-linejoin="round"/><path d="M12 9.5v4.5M12 17h.01"/>',
      gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 14 4-4"/><circle cx="12" cy="14" r="1.4"/>',
      wind: '<path d="M4 8.5h9a2.5 2.5 0 1 0-2.5-2.5"/><path d="M4 12.5h13a2.5 2.5 0 1 1-2.5 2.5"/><path d="M4 16.5h6"/>',
      clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
      rules: '<path d="M5 4h14v16H5z"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
      flush: '<path d="M4 7h16M4 12h10M4 17h13"/>',
      percent: '<circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/><path d="m19 5-14 14"/>',
      rank: '<path d="M5 19V11M12 19V5M19 19v-6"/>',
      home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.5V20h12v-9.5"/>',
      bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
      play: '<circle cx="12" cy="12" r="8.5"/><path d="m10 8.5 5 3.5-5 3.5z"/>',
      inject: '<path d="m14.5 4.5 5 5M12 7l5 5M5 19l8.5-8.5M4 20l1.5-1.5"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (p[name] || p.overview) + '</svg>';
  }

  /* ---------- 二级面板配置（全部对应真实已有区块） ---------- */
  var MENU = {
    overview: {
      en: 'OVERVIEW', title: '总览', desc: '全局监控中心，进入页面第一眼掌握库区运行状态、关键指标与实时设备。',
      groups: [
        { title: '运行态势', icon: 'trend', items: [
          { label: '库区状态', desc: '当前运行结论、更新时间与数据来源', icon: 'status', focus: '#kpis' },
          { label: '关键指标', desc: '批次、整库能耗、报警数量与更新时间', icon: 'kpi', focus: '#kpis' },
          { label: '实时状态', desc: '分区测点实时变化与报警提示', icon: 'device', focus: '#liveCard' }
        ]},
        { title: '设备与通知', icon: 'device', items: [
          { label: '库区视频', desc: '摄像头画面、状态与手动刷新', icon: 'cam', focus: '#camCard' },
          { label: '数据连接', desc: '数据源、连接状态与连接配置入口', icon: 'rules', focus: 'drawer' },
          { label: '设备在线', desc: '12 个测点在线状态与探头情况', icon: 'status', focus: '#liveCard' }
        ]}
      ]
    },
    temp: {
      en: 'TEMPERATURE', title: '温度监测', desc: '温度实时监控与历史分析，聚焦变化趋势、异常测点与库区温度分布。',
      groups: [
        { title: '实时监测', icon: 'temp', items: [
          { label: '库区温度分布', desc: '6 分区平面图与分区均温', icon: 'plan', focus: '#planCard' },
          { label: '实时温度趋势', desc: '多分区曲线、基准带与时间范围', icon: 'trend', focus: '#chartTemp' },
          { label: '测点对比与在线', desc: '12 测点状态分档与在线状态', icon: 'compare', focus: '#pointsCard' }
        ]},
        { title: '统计与追溯', icon: 'history', items: [
          { label: '测点明细表', desc: '温度、湿度、气体与越限时长', icon: 'table', focus: '#pointsCard' },
          { label: '温度历史追溯', desc: '批次全过程曲线与报警记录', icon: 'history', focus: 'alarm:#historyCard' },
          { label: '阈值与分档', desc: '状态分档说明与越限门槛', icon: 'rules', focus: 'alarm:#alarmCard' }
        ]}
      ]
    },
    energy: {
      en: 'ENERGY', title: '能耗分析', desc: '整库能耗与设备用电分析，展示累计电量、历史趋势与统计口径。',
      groups: [
        { title: '当前能耗', icon: 'energy', items: [
          { label: '整库能耗', desc: '累计电量曲线与分时用电', icon: 'energy', focus: '.env-energy' },
          { label: '能耗运行提示', desc: '当前功率、压缩机与占空比', icon: 'gauge', focus: '#energyCard' },
          { label: '统计口径明细', desc: '按日 / 按批次 / 按单库汇总', icon: 'table', focus: '#energyCard' }
        ]},
        { title: '历史与追溯', icon: 'history', items: [
          { label: '历史能耗趋势', desc: '会话内真实帧与演示曲线说明', icon: 'trend', focus: '.env-energy' },
          { label: '批次历史追溯', desc: '批次曲线、汇总与报警记录', icon: 'history', focus: 'alarm:#historyCard' },
          { label: '设备异常记录', desc: '计量模块未接入与数据状态', icon: 'alert', focus: '#energyCard' }
        ]}
      ]
    },
    gas: {
      en: 'GAS & VOC', title: '气体与 VOC', desc: '库区空气环境监测，集中查看 O₂ / CO₂ / 乙烯与 21VOC 指标。',
      groups: [
        { title: '气体监测', icon: 'gas', items: [
          { label: '气体变化趋势', desc: 'O₂ / CO₂ / 乙烯曲线与阈值带', icon: 'trend', focus: '#gasCard' },
          { label: 'O₂ / CO₂ 实时值', desc: '浓度判定区间与换气周期', icon: 'gauge', focus: '#gasCard' },
          { label: '超限与历史记录', desc: '气体类报警与越限记录', icon: 'alert', focus: 'alarm:#alarmCard' }
        ]},
        { title: 'VOC 与设备', icon: 'wind', items: [
          { label: 'VOC 指标', desc: 'VOC、甲醛、eCO₂ 与模块温湿度', icon: 'wind', focus: '#vocCard' },
          { label: '测点在线状态', desc: '气体探头与模块在线情况', icon: 'device', focus: '#vocCard' },
          { label: '阈值与换气口径', desc: '判定阈值、待标定与数据说明', icon: 'rules', focus: '#gasCard' }
        ]}
      ]
    },
    alarm: {
      en: 'ALARMS & HISTORY', title: '报警与历史', desc: '异常处理与数据追溯，统领待处理报警、处理记录与批次历史。',
      groups: [
        { title: '报警中心', icon: 'bell', items: [
          { label: '报警列表', desc: '按级别、类型筛选并确认处理', icon: 'alert', focus: '#alarmCard' },
          { label: '报警测试注入', desc: '七类报警模拟与声音测试', icon: 'inject', action: 'test' },
          { label: '越限门槛', desc: '持续时间门槛与状态分档说明', icon: 'rules', focus: '#gateBox' }
        ]},
        { title: '历史追溯', icon: 'history', items: [
          { label: '批次历史追溯', desc: '全过程曲线、批次汇总与记录', icon: 'history', focus: '#historyCard' },
          { label: '报警记录表', desc: '按批次查看历史报警明细', icon: 'table', focus: '#historyCard' },
          { label: '系统与口径', desc: '方案依据、口径声明与数据来源', icon: 'rules', action: 'drawer' }
        ]}
      ]
    }
  };

  /* ---------- 构建二级面板 ---------- */
  function buildMega() {
    var mega = document.getElementById('v2Mega');
    if (!mega) return;
    var html = '';
    PAGES.forEach(function (page) {
      var cfg = MENU[page];
      html += '<div class="v2-mega-page" data-mega-page="' + page + '">';
      html += '<div class="v2-mega-in">';
      html += '<div class="v2-mega-intro">';
      html += '<span class="v2-mega-eyebrow">' + cfg.en + '</span>';
      html += '<h3>' + cfg.title + '</h3>';
      html += '<p>' + cfg.desc + '</p>';
      html += '<button type="button" class="v2-mega-enter" data-enter="' + page + '">进入' + cfg.title + ' ' + ic('play') + '</button>';
      html += '</div><div class="v2-mega-groups">';
      cfg.groups.forEach(function (g, gi) {
        var open = gi === 0;
        html += '<div class="v2-mega-group' + (open ? ' is-open' : '') + '">';
        html += '<button type="button" class="v2-mega-group-head" aria-expanded="' + (open ? 'true' : 'false') + '">';
        html += '<span class="v2-mega-group-ico">' + ic(g.icon) + '</span>';
        html += '<span class="v2-mega-group-title">' + g.title + '</span>';
        html += '<span class="v2-mega-group-arrow">' + ic('play') + '</span>';
        html += '</button>';
        html += '<div class="v2-mega-group-body"><div class="v2-mega-links">';
        g.items.forEach(function (it, ii) {
          html += '<button type="button" class="v2-mega-link" style="--i:' + ii + '" data-menu-page="' + page + '"' +
            ' data-focus="' + (it.focus || '') + '"' + (it.action ? ' data-action="' + it.action + '"' : '') + '>';
          html += '<span class="v2-mega-link-ico">' + ic(it.icon) + '</span>';
          html += '<span class="v2-mega-link-txt"><b>' + it.label + '</b><em>' + it.desc + '</em></span>';
          html += '</button>';
        });
        html += '</div></div></div>';
      });
      html += '</div></div></div>';
    });
    mega.innerHTML = html;
  }

  /* ---------- 将旧 DOM 区块归并到 5 个页面 ---------- */
  function moveLegacyBlocks() {
    var paneStack = document.getElementById('paneStack');
    if (!paneStack) return;
    function mount(page, nodes) {
      var inner = document.querySelector('#page-' + page + ' .v2-page-inner');
      if (!inner) return;
      nodes.forEach(function (n) {
        if (!n) return;
        n.classList.remove('pane-on');
        inner.appendChild(n);
      });
    }
    function one(sel) { return paneStack.querySelector(sel); }
    function all(sel) { return Array.prototype.slice.call(paneStack.querySelectorAll(sel)); }

    var tempTrend = one('section.card[data-pane="temp"]:not(#pointsCard)');
    var alarmAside = one('aside.main-right[data-pane="alarm"]');
    var energyChart = one('.env-energy');

    mount('overview', [one('#kpis'), one('.toolbar[data-pane="overview"]'), one('#liveCard'), one('#camCard')]);
    mount('temp', [one('#planCard'), tempTrend, one('#pointsCard')]);
    mount('energy', [energyChart, one('#energyCard')]);
    mount('gas', [one('#gasCard'), one('#vocCard')]);
    mount('alarm', [alarmAside, one('#historyCard')]);

    /* 系统说明 / 方案目标 / 口径声明收进抽屉，不删除 */
    var drawerMount = document.getElementById('v2DrawerMount');
    if (drawerMount) {
      var thrSec = document.createElement('section');
      thrSec.className = 'v2-drawer-section';
      thrSec.innerHTML = '<h4>方案目标</h4>';
      var thr = one('#thrStrip');
      if (thr) { thrSec.appendChild(thr); drawerMount.appendChild(thrSec); }

      var docSec = document.createElement('section');
      docSec.className = 'v2-drawer-section';
      docSec.innerHTML = '<h4>方案依据与数据口径</h4>';
      [one('.info-band[data-pane="system"]'), one('.notice[data-pane="system"]'), one('footer.footer[data-pane="system"]')].forEach(function (n) {
        if (n) docSec.appendChild(n);
      });
      drawerMount.appendChild(docSec);
    }

    /* 旧区块已全部迁出，移除旧容器 */
    if (paneStack.parentNode) paneStack.parentNode.removeChild(paneStack);
    document.body.classList.remove('tabs-on');
    document.body.classList.add('v2-ready');
  }

  /* ---------- 高亮滑块 ---------- */
  var indicatorRAF = 0, indicatorTimer = 0;
  function moveIndicator(noAnim) {
    var nav = document.getElementById('v2Nav');
    var ind = document.getElementById('v2NavIndicator');
    var active = nav && nav.querySelector('.v2-nav-item.is-active');
    if (!nav || !ind || !active) return;
    if (noAnim) ind.classList.add('no-anim');
    var nr = nav.getBoundingClientRect();
    var ar = active.getBoundingClientRect();
    ind.style.width = ar.width + 'px';
    ind.style.height = ar.height + 'px';
    ind.style.transform = 'translate3d(' + (ar.left - nr.left) + 'px,' + (ar.top - nr.top) + 'px,0)';
    if (noAnim) {
      requestAnimationFrame(function () { requestAnimationFrame(function () { ind.classList.remove('no-anim'); }); });
      setTimeout(function () { ind.classList.remove('no-anim'); }, 120);
    }
  }
  function scheduleIndicator(noAnim) {
    cancelAnimationFrame(indicatorRAF);
    clearTimeout(indicatorTimer);
    var done = false;
    /* 与帧同步定位；若页面处于后台/无渲染帧（rAF 不触发），由 70ms 定时器兜底，避免滑块停在旧位置 */
    function run() {
      if (done) return;
      done = true;
      clearTimeout(indicatorTimer);
      cancelAnimationFrame(indicatorRAF);
      moveIndicator(noAnim);
    }
    indicatorRAF = requestAnimationFrame(run);
    indicatorTimer = setTimeout(run, 70);
  }
  /* 下一帧执行（带定时兜底）：用于初始定位/聚焦，避免 rAF 未触发时首屏聚焦失效 */
  function afterFrame(fn) {
    var done = false;
    function run() { if (done) return; done = true; try { fn(); } catch (e) {} }
    try { requestAnimationFrame(run); } catch (e) {}
    setTimeout(run, 80);
  }

  /* ---------- 页面路由与转场 ---------- */
  var TRANSITION_OUT = 190;
  var TRANSITION_IN = 360;
  var pageTimers = {};
  var firstShown = {};

  function normalizePage(p) {
    if (PAGES.indexOf(p) >= 0) return p;
    var map = { zone: 'temp', cam: 'overview', system: 'overview' };
    return map[p] || 'overview';
  }

  function pageFromHash() {
    var m = (location.hash || '').match(/^#\/([a-z]+)/i);
    return m ? m[1].toLowerCase() : '';
  }

  function initialRoute() {
    var hp = pageFromHash();
    if (hp) return normalizePage(hp);
    var q = '';
    try { q = (location.search.match(/[?&]tab=([a-z]+)/) || [])[1] || ''; } catch (e) {}
    if (q === 'system') return 'overview';
    if (q) return normalizePage(q);
    try { q = localStorage.getItem('precool_tab') || ''; } catch (e) {}
    return q ? normalizePage(q) : 'overview';
  }

  function reflowPage(page, focusSel) {
    try { if (typeof renderCharts === 'function') renderCharts(); } catch (e) {}
    try { if (typeof renderPlan === 'function') renderPlan(); } catch (e) {}
    if (focusSel) focusWithinPage(page, focusSel);
  }

  function focusWithinPage(page, sel) {
    var pageEl = document.getElementById('page-' + page);
    if (!pageEl) return;
    if (sel === 'drawer') { openDrawer(); return; }
    var targetEl = null;
    if (sel.indexOf('alarm:') === 0) {
      var sub = sel.slice(6);
      targetEl = document.querySelector('#page-alarm ' + sub);
    } else {
      targetEl = pageEl.querySelector(sel);
    }
    if (!targetEl) return;
    var top = targetEl.getBoundingClientRect().top - pageEl.getBoundingClientRect().top + pageEl.scrollTop - 14;
    try { pageEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { pageEl.scrollTop = Math.max(0, top); }
    targetEl.classList.remove('v2-focus-flash');
    void targetEl.offsetWidth;
    targetEl.classList.add('v2-focus-flash');
    setTimeout(function () { targetEl.classList.remove('v2-focus-flash'); }, 1400);
  }

  function go(page, opts) {
    opts = opts || {};
    page = normalizePage(page);
    if (opts.focus && opts.focus.indexOf('alarm:') === 0 && page !== 'alarm') {
      opts.pendingFocus = opts.focus;
      page = 'alarm';
    }
    var prev = V2.current;
    var initial = !!opts.initial;
    if (page === prev && !initial) {
      if (opts.focus) focusWithinPage(page, opts.focus);
      closeMega();
      syncHash(page, opts);
      return;
    }
    if (page === prev && initial) {
      var p0 = document.getElementById('page-' + page);
      if (p0) { p0.classList.add('is-active'); p0.removeAttribute('aria-hidden'); p0.inert = false; }
      firstShown[page] = true;
      finishInitial(page, opts);
      return;
    }
    V2.current = page;
    var oldEl = document.getElementById('page-' + prev);
    var newEl = document.getElementById('page-' + page);
    if (!newEl) return;

    /* 快速连续切换：立即清理所有中间态 */
    PAGES.forEach(function (p) {
      var el = document.getElementById('page-' + p);
      if (!el) return;
      if (pageTimers[p]) { clearTimeout(pageTimers[p]); pageTimers[p] = 0; }
      if (p !== page && p !== prev) {
        el.classList.remove('is-active', 'is-leaving');
        el.setAttribute('aria-hidden', 'true');
        el.inert = true;
      }
    });

    if (oldEl && oldEl !== newEl && oldEl.classList.contains('is-active')) {
      oldEl.classList.remove('is-active');
      oldEl.classList.add('is-leaving');
      oldEl.setAttribute('aria-hidden', 'true');
      oldEl.inert = true;
      pageTimers[prev] = setTimeout(function () {
        oldEl.classList.remove('is-leaving');
        pageTimers[prev] = 0;
      }, TRANSITION_OUT);
    }

    newEl.classList.remove('is-leaving');
    newEl.removeAttribute('aria-hidden');
    newEl.inert = false;
    /* 首次进入不播放入场动画，直接显示；后续切换为 0.36s 接力淡入 */
    if (!initial && firstShown[page]) {
      newEl.classList.remove('is-active');
      void newEl.offsetWidth;
      newEl.classList.add('is-active');
    } else {
      newEl.classList.add('is-active');
    }
    firstShown[page] = true;

    document.body.setAttribute('data-page', page);
    try { localStorage.setItem('precool_tab', page); } catch (e) {}
    TAB_STATE.current = page;
    syncNav(page);
    closeMega();
    syncHash(page, opts);
    finishInitial(page, opts);
  }

  function finishInitial(page, opts) {
    var pageEl = document.getElementById('page-' + page);
    var focusSel = opts.focus || opts.pendingFocus;
    if (opts.pendingFocus && opts.pendingFocus.indexOf('alarm:') === 0) focusSel = opts.pendingFocus.slice(6);
    afterFrame(function () {
      reflowPage(page, focusSel);
      if (opts.focus === 'drawer') openDrawer();
    });
    scheduleIndicator(!!opts.initial);
  }

  function syncHash(page, opts) {
    if (opts && opts.skipHash) return;
    var target = '#/' + page;
    if (location.hash !== target) {
      try { history.pushState({ page: page }, '', location.pathname + location.search + target); }
      catch (e) { location.hash = target; }
    }
  }

  function syncNav(page) {
    document.querySelectorAll('.v2-nav-item').forEach(function (b) {
      var on = b.getAttribute('data-page') === page;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    scheduleIndicator(false);
  }

  /* ---------- 二级面板交互 ---------- */
  var megaCloseTimer = 0;
  var megaCurrentPage = '';
  function openMega(page) {
    var header = document.getElementById('v2Header');
    var mega = document.getElementById('v2Mega');
    if (!header || !mega) return;
    clearTimeout(megaCloseTimer);
    megaCurrentPage = page;
    mega.querySelectorAll('.v2-mega-page').forEach(function (p) {
      p.classList.toggle('is-on', p.getAttribute('data-mega-page') === page);
    });
    header.classList.add('menu-open');
    mega.setAttribute('aria-hidden', 'false');
  }
  function closeMega() {
    var header = document.getElementById('v2Header');
    var mega = document.getElementById('v2Mega');
    if (!header || !mega) return;
    clearTimeout(megaCloseTimer);
    header.classList.remove('menu-open');
    mega.setAttribute('aria-hidden', 'true');
  }
  function scheduleCloseMega() {
    clearTimeout(megaCloseTimer);
    megaCloseTimer = setTimeout(closeMega, 160);
  }

  function bindMega() {
    var header = document.getElementById('v2Header');
    var mega = document.getElementById('v2Mega');
    if (!header || !mega) return;

    header.addEventListener('mouseenter', function () { clearTimeout(megaCloseTimer); });
    header.addEventListener('mouseleave', scheduleCloseMega);

    document.querySelectorAll('.v2-nav-item').forEach(function (btn) {
      var page = btn.getAttribute('data-page');
      btn.addEventListener('mouseenter', function () { openMega(page); });
      btn.addEventListener('focus', function () { openMega(page); });
      btn.addEventListener('click', function () {
        go(page, {});
        closeMega();
      });
    });

    mega.addEventListener('click', function (e) {
      var enter = e.target.closest('[data-enter]');
      if (enter) {
        go(enter.getAttribute('data-enter'), {});
        return;
      }
      var head = e.target.closest('.v2-mega-group-head');
      if (head) {
        var group = head.parentNode;
        var page = group.closest('.v2-mega-page');
        var wasOpen = group.classList.contains('is-open');
        page.querySelectorAll('.v2-mega-group').forEach(function (g) {
          g.classList.remove('is-open');
          var h = g.querySelector('.v2-mega-group-head');
          if (h) h.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          group.classList.add('is-open');
          head.setAttribute('aria-expanded', 'true');
          /* 重新触发子项错开淡入 */
          group.querySelectorAll('.v2-mega-link').forEach(function (l, i) {
            l.style.animation = 'none';
            void l.offsetWidth;
            l.style.animation = '';
            l.style.setProperty('--i', String(i));
          });
        }
        return;
      }
      var link = e.target.closest('.v2-mega-link');
      if (link) {
        var targetPage = link.getAttribute('data-menu-page');
        var action = link.getAttribute('data-action');
        var focus = link.getAttribute('data-focus');
        if (action === 'test') {
          closeMega();
          var tm = document.getElementById('testModal');
          if (tm) { if (typeof renderTestRows === 'function') renderTestRows(); tm.classList.add('open'); }
          return;
        }
        if (action === 'drawer') {
          if (targetPage !== V2.current) go(targetPage, {});
          openDrawer();
          return;
        }
        go(targetPage, { focus: focus });
      }
    });

    header.addEventListener('focusout', function (e) {
      if (!header.contains(e.relatedTarget)) scheduleCloseMega();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeMega();
        closeDrawer();
      }
    });
  }

  /* ---------- 抽屉 ---------- */
  var lastFocusBeforeDrawer = null;
  function openDrawer() {
    var d = document.getElementById('v2Drawer');
    var b = document.getElementById('v2DrawerBackdrop');
    if (!d) return;
    closeMega();
    lastFocusBeforeDrawer = document.activeElement;
    d.classList.add('is-open');
    d.setAttribute('aria-hidden', 'false');
    if (b) b.classList.add('is-open');
    document.body.classList.add('v2-drawer-open');
    var close = document.getElementById('v2DrawerClose');
    if (close) close.focus();
  }
  function closeDrawer() {
    var d = document.getElementById('v2Drawer');
    var b = document.getElementById('v2DrawerBackdrop');
    if (!d || !d.classList.contains('is-open')) return;
    d.classList.remove('is-open');
    d.setAttribute('aria-hidden', 'true');
    if (b) b.classList.remove('is-open');
    document.body.classList.remove('v2-drawer-open');
    if (lastFocusBeforeDrawer && lastFocusBeforeDrawer.focus) {
      try { lastFocusBeforeDrawer.focus(); } catch (e) {}
    }
  }
  function bindDrawer() {
    var u = document.getElementById('v2UserBtn');
    if (u) u.addEventListener('click', function () { if (document.getElementById('v2Drawer').classList.contains('is-open')) closeDrawer(); else openDrawer(); });
    var c = document.getElementById('v2DrawerClose');
    if (c) c.addEventListener('click', closeDrawer);
    var b = document.getElementById('v2DrawerBackdrop');
    if (b) b.addEventListener('click', closeDrawer);
  }

  /* ---------- 顶栏按钮细节 ---------- */
  function bindHeaderMisc() {
    var brand = document.getElementById('v2Brand');
    if (brand) brand.addEventListener('click', function (e) { e.preventDefault(); go('overview', {}); });

    var refresh = document.getElementById('btnRefresh');
    if (refresh) refresh.addEventListener('click', function () {
      refresh.classList.remove('is-spinning');
      void refresh.offsetWidth;
      refresh.classList.add('is-spinning');
      setTimeout(function () { refresh.classList.remove('is-spinning'); }, 600);
    });

    var histBtn = document.getElementById('btnHistory');
    if (histBtn) histBtn.addEventListener('click', function (e) {
      e.stopImmediatePropagation();
      go('alarm', { focus: 'alarm:#historyCard' });
    }, true);
  }

  /* ---------- 徽标（沿用原未处理计数；新增呼吸状态点） ---------- */
  var lastAlarmCount = -1;
  function updateBadge() {
    var list = (typeof state !== 'undefined' && state && state.alarms) ? state.alarms : [];
    var n = list.filter(function (a) { return !a.proc; }).length;
    var badge = document.getElementById('v2AlarmBadge');
    var nav = document.getElementById('v2NavAlarm');
    var dot = document.getElementById('v2AlarmDot');
    if (badge) {
      badge.hidden = n <= 0;
      badge.textContent = n > 99 ? '99+' : String(n);
    }
    if (nav) nav.classList.toggle('has-alarm', n > 0);
    if (lastAlarmCount >= 0 && n > lastAlarmCount && V2.current !== 'alarm' && dot) {
      dot.classList.add('is-breathing');
    }
    if (V2.current === 'alarm' && dot) dot.classList.remove('is-breathing');
    lastAlarmCount = n;
    /* 兼容旧隐藏徽标引用 */
    var oldB = document.getElementById('tabAlarmBadge');
    if (oldB) oldB.textContent = n > 99 ? '99+' : String(n);
  }

  /* ---------- 启动 ---------- */
  var started = false;
  function start() {
    if (started) return;
    started = true;
    buildMega();
    bindMega();
    bindDrawer();
    bindHeaderMisc();

    var page = initialRoute();
    var search = location.search || '';
    var tab = (search.match(/[?&]tab=([a-z]+)/) || [])[1] || '';
    var focus = '';
    if (tab === 'cam') focus = '#camCard';
    else if (tab === 'zone') focus = '#planCard';
    else if (tab === 'system') { setTimeout(openDrawer, 260); }

    /* 初始页面直接显示，不播放入场动画 */
    document.querySelectorAll('.v2-page').forEach(function (p) { p.classList.remove('is-active', 'is-leaving'); });
    V2.current = '';
    go(page, { initial: true, focus: focus, skipHash: false });
    /* 若 hash 为空且来自旧 ?tab=，不额外 push 历史 */
    if (!pageFromHash() && !/^#\//.test(location.hash || '')) {
      try { history.replaceState({ page: page }, '', location.pathname + location.search + '#/' + page); } catch (e) {}
    }
    try { updateTabBadge(); } catch (e) {}

    window.addEventListener('resize', function () {
      scheduleIndicator(true);
      clearTimeout(V2._rszT);
      V2._rszT = setTimeout(function () {
        var cur = document.getElementById('page-' + V2.current);
        if (cur) { try { renderCharts(); renderPlan(); } catch (e) {} }
      }, 180);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { scheduleIndicator(true); });
    }

    /* 进入报警页后清除呼吸点 */
    var origSyncNav = syncNav;
    syncNav = function (p) {
      origSyncNav(p);
      if (p === 'alarm') {
        var dot = document.getElementById('v2AlarmDot');
        if (dot) dot.classList.remove('is-breathing');
      }
    };
  }

  V2.go = go;
  V2.openDrawer = openDrawer;
  V2.closeDrawer = closeDrawer;
  V2.updateBadge = updateBadge;
  window.updateTabBadge = function () { updateBadge(); };
  /* 原报警确认只调用 renderAlarms/renderKPI，不刷新页签徽标；在导航层补齐即时同步（不改报警逻辑） */
  if (typeof renderAlarms === 'function' && !renderAlarms.__v2Wrapped) {
    var _origRenderAlarms = renderAlarms;
    var _wrappedRenderAlarms = function () {
      var r = _origRenderAlarms.apply(this, arguments);
      try { updateBadge(); } catch (e) {}
      return r;
    };
    _wrappedRenderAlarms.__v2Wrapped = true;
    window.renderAlarms = _wrappedRenderAlarms;
  }
  window.setTab = function (v) {
    var map = { zone: 'temp', cam: 'overview', system: 'overview' };
    var p = normalizePage(map[v] || v);
    go(p, {});
    if (v === 'system') openDrawer();
  };
  window.initTabs = start;

  /* 立即归并 DOM（必须在 DOMContentLoaded 之前完成，保证旧 boot 渲染后结构就绪） */
  buildMega();
  moveLegacyBlocks();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { if (!started) start(); });
  } else {
    start();
  }

  /* hash 前进/后退、手动修改 hash */
  window.addEventListener('popstate', function () {
    var p = normalizePage(pageFromHash() || 'overview');
    if (p !== V2.current) go(p, { skipHash: true });
  });
  window.addEventListener('hashchange', function () {
    var hp = normalizePage(pageFromHash() || 'overview');
    if (hp !== V2.current) go(hp, { skipHash: true });
  });

  /* 暴露给测试/后续阶段 */
  V2.pages = PAGES;
  V2.menu = MENU;
})();
