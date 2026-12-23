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
  V2.view = '';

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
      inject: '<path d="m14.5 4.5 5 5M12 7l5 5M5 19l8.5-8.5M4 20l1.5-1.5"/>',
      chev: '<path d="m9 6 6 6-6 6"/>',
      refresh: '<path d="M20 11a8 8 0 0 0-14.4-4.8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.4 4.8"/><path d="M20 20v-4h-4"/>',
      auto: '<path d="M4 12a8 8 0 0 1 13.7-5.6"/><path d="M18 3.5V7h-3.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6"/><path d="M6 20.5V17h3.5"/>',
      '3d': '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
      user: '<circle cx="12" cy="8" r="3.2"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
      close: '<path d="M6 6l12 12M18 6 6 18"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (p[name] || p.overview) + '</svg>';
  }

  /* ---------- 二级面板配置（全部对应真实已有区块） ---------- */
  var MENU = {
    overview: {
      en: 'OVERVIEW', title: '总览', desc: '全局监控中心，进入页面第一眼掌握库区运行状态、关键指标与实时设备。',
      groups: [
        { title: '运行态势', icon: 'trend', items: [
          { label: '库区状态', desc: '当前运行结论、更新时间与数据来源', icon: 'status', focus: '#ovBanner' },
          { label: '关键指标', desc: '批次、整库能耗、报警数量与更新时间', icon: 'kpi', focus: '#ovKpis' },
          { label: '环境趋势', desc: '温湿度综合走势与示意基准带', icon: 'trend', focus: '#ovTrendCard' }
        ]},
        { title: '设备与通知', icon: 'device', items: [
          { label: '设备运行状态', desc: '测温、气体、计量、摄像头与链路', icon: 'device', focus: '#ovDevices' },
          { label: '实时报警与通知', desc: '未处理报警确认与帧间变化动态', icon: 'bell', focus: '#ovAlertsCard' },
          { label: '库区视频', desc: '摄像头画面、状态与手动刷新', icon: 'cam', focus: '#camCard' }
        ]}
      ]
    },
    temp: {
      en: 'TEMPERATURE', title: '温度监测', desc: '温度实时监控与历史分析，聚焦变化趋势、异常测点与库区温度分布。',
      groups: [
        { title: '实时监测', icon: 'temp', items: [
          { label: '库区温度分布', desc: '5 个库区均温与状态分档', icon: 'plan', focus: '#tpZoneCard' },
          { label: '温湿度综合趋势', desc: '库内均温、湿度均值、分区区间与时间范围', icon: 'trend', focus: '#tpTrendCard' },
          { label: '测点在线状态', desc: '5 个温湿度探头在线、故障与读数', icon: 'device', focus: '#tpProbeCard' }
        ]},
        { title: '对比与追溯', icon: 'history', items: [
          { label: '测点对比与参考区间', desc: '各测点温度对比与上下限示意', icon: 'compare', focus: '#tpCompareCard' },
          { label: '温度异常与报警', desc: '异常统计、温度类报警与帧间变化', icon: 'bell', focus: '#tpAlertCard' },
          { label: '测点明细与历史追溯表', desc: '测点明细表与温度历史追溯表', icon: 'table', focus: '#tpTableCard' },
          { label: '批次历史追溯', desc: '跳转报警与历史页的批次追溯曲线', icon: 'history', focus: 'alarm:historyCard' }
        ]}
      ]
    },
    energy: {
      en: 'ENERGY', title: '能耗分析', desc: '整库总体能耗与设备用电分析：按 4 台风机合计（单台实测 × 4），展示累计电量、历史趋势与统计口径。',
      groups: [
        { title: '整库能耗', icon: 'energy', items: [
          { label: '总体能耗', desc: '4 台风机合计总体能耗大字 + 横向分时用电条形图', icon: 'energy', focus: '#enCoreCard' },
          { label: '历史能耗趋势', desc: '分时用电柱与累计增量曲线（时间范围切换）', icon: 'trend', focus: '#enTrendCard' },
          { label: '能耗构成环形图', desc: '各单库用电占比与悬停明细', icon: 'percent', focus: '#enDonutCard' },
          { label: '能耗统计明细', desc: '按日 / 按批次 / 按单库汇总表', icon: 'table', focus: '#enTableCard' }
        ]},
        { title: '设备与异常', icon: 'device', items: [
          { label: '设备能耗横向排名', desc: '各单库用电量横向条形排名', icon: 'rank', focus: '#enRankCard' },
          { label: '不同设备能耗对比', desc: '单位耗电 kWh/t 与均值对比', icon: 'compare', focus: '#enCmpCard' },
          { label: '能耗异常分析', desc: '尖峰帧、零用电、累计回退与计量缺失', icon: 'alert', focus: '#enAnomalyCard' },
          { label: '设备运行状态', desc: 'INA219 计量、压缩机、控制输出与链路', icon: 'device', focus: '#enDevCard' },
          { label: '实时报警与通知', desc: '断电 / 探头故障类报警确认与能耗动态', icon: 'bell', focus: '#enAlertCard' }
        ]}
      ]
    },
    gas: {
      en: 'GAS & VOC', title: '气体与 VOC', desc: '库区空气环境监测，集中查看 O₂ / CO₂ / C₂H₄ 与 21VOC（VOC / HCHO / eCO₂）指标。',
      groups: [
        { title: '气体监测', icon: 'gas', items: [
          { label: '库区状态', desc: '当前气体状态、数据来源与更新时间', icon: 'status', focus: '#gaBanner' },
          { label: '气体关键指标', desc: 'O₂ / CO₂ / C₂H₄ 均值与超限测点', icon: 'kpi', focus: '#gaKpis' },
          { label: '气体变化趋势', desc: 'O₂ / CO₂ / 乙烯曲线与阈值带', icon: 'trend', focus: '#gaTrendCard' },
          { label: '浓度实时监测', desc: '3 个气体测点 O₂ 仪表盘与读数', icon: 'gauge', focus: '#gaConcCard' },
          { label: '超限与历史记录', desc: '气体测点明细与历史记录', icon: 'alert', focus: '#gaTableCard' }
        ]},
        { title: 'VOC 与设备', icon: 'wind', items: [
          { label: 'VOC 指标', desc: 'VOC、甲醛、eCO₂ 与模块温湿度', icon: 'wind', focus: '#gaVocCard' },
          { label: '多测点对比', desc: '3 个气体测点各指标条形对比', icon: 'compare', focus: '#gaCompareCard' },
          { label: '设备运行状态', desc: '气体探头、21VOC 模块与采集链路', icon: 'device', focus: '#gaDeviceCard' },
          { label: '实时报警与通知', desc: '气体类报警确认与帧间变化动态', icon: 'bell', focus: '#gaAlertCard' },
          { label: '阈值与换气口径', desc: '判定阈值、待标定与数据说明', icon: 'rules', action: 'drawer' }
        ]}
      ]
    },
    alarm: {
      en: 'ALARMS & HISTORY', title: '报警与历史', desc: '异常处理与数据追溯，统领待处理报警、处理记录与批次历史。',
      groups: [
        { title: '报警中心', icon: 'bell', items: [
          { label: '库区状态', desc: '当前报警状态、数据来源与更新时间', icon: 'status', focus: '#alBanner' },
          { label: '报警关键指标', desc: '待处理 / 处理中 / 已闭环与分类计数', icon: 'kpi', focus: '#alKpis' },
          { label: '报警列表', desc: '按级别、类型筛选并确认处理', icon: 'alert', focus: '#alAlarmCard' },
          { label: '实时报警与通知', desc: '最新报警日志与帧间变化动态', icon: 'bell', focus: '#alNoticeCard' },
          { label: '报警测试注入', desc: '七类报警模拟与声音测试', icon: 'inject', action: 'test' }
        ]},
        { title: '历史追溯', icon: 'history', items: [
          { label: '批次全过程曲线', desc: '按入库批次追溯均温 / O₂ / CO₂ 曲线', icon: 'history', focus: '#alTrendCard' },
          { label: '设备运行状态', desc: '采集链路、报警源、声光推送与声音通道', icon: 'device', focus: '#alDevCard' },
          { label: '报警记录与批次汇总', desc: '报警记录表、批次汇总与门槛分档', icon: 'table', focus: '#alTableCard' },
          { label: '系统与口径', desc: '方案依据、口径声明与数据来源', icon: 'rules', action: 'drawer' }
        ]}
      ]
    }
  };

  /* ---------- 旧块归并映射 ---------- */
  var PAGE_ORDER = {
    overview: ['kpis', 'toolbar', 'liveCard', 'camCard'],
    temp: ['planCard', 'tempTrend', 'pointsCard'],
    energy: ['envEnergy', 'energyCard'],
    gas: ['gasCard', 'vocCard'],
    alarm: ['mainRight', 'historyCard']
  };
  var LEGACY_TAB = {
    overview: { page: 'overview', params: {} },
    temp: { page: 'temp', params: {} },
    zone: { page: 'temp', params: {} },
    alarm: { page: 'alarm', params: {} },
    cam: { page: 'overview', params: { view: 'cam' } },
    energy: { page: 'energy', params: {} },
    gas: { page: 'gas', params: {} },
    system: { page: 'overview', params: { drawer: '1' } }
  };

  /* ---------- 内部状态 ---------- */
  var navEl, mega, megaPanel, drawer, mask, pagesEl;
  var pageEls = {};
  var megaPage = '', megaTimer = null, drawerOpen = false, drawerTimer = null, resizeTimer = null, focusTimer = null;
  var leaveEl = null, leaveTimer = null, motionInited = false;
  var pendingOpts = null, inited = false;
  /* 阶段九：数据交互与业务联动内部状态 */
  var autoAnchor = 0, lastAutoOn = false, lastAutoInt = 0;
  var locateTimer = null, locateClsTimer = null, locateFor = '', locateTries = 0;
  var highlightT = null, toastTimer = null, lastDataKind = '';

  /* ---------- 小工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function byId(id) { return document.getElementById(id); }
  function parseQuery(q) {
    var o = {};
    if (!q) return o;
    q.split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      var k = i < 0 ? kv : kv.slice(0, i);
      var v = i < 0 ? '' : kv.slice(i + 1);
      try { k = decodeURIComponent(k); v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) {}
      if (k) o[k] = v;
    });
    return o;
  }
  function buildHash(page, params) {
    var qs = [];
    Object.keys(params || {}).forEach(function (k) {
      var v = params[k];
      if (v === undefined || v === null || v === '') return;
      qs.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)));
    });
    return '#/' + page + (qs.length ? '?' + qs.join('&') : '');
  }
  function parseHash() {
    var h = String(location.hash || '');
    var m = h.match(/^#\/([a-z]+)(?:\?(.*))?$/);
    if (!m) return null;
    var page = PAGES.indexOf(m[1]) >= 0 ? m[1] : null;
    return { page: page, params: parseQuery(m[2] || ''), raw: h };
  }
  function initialRoute() {
    var r = parseHash();
    if (r && r.page) return { page: r.page, params: r.params };
    var q = (location.search.match(/[?&]tab=([a-z]+)/) || [])[1];
    if (q && LEGACY_TAB[q]) {
      var l = LEGACY_TAB[q];
      return { page: l.page, params: Object.assign({}, l.params) };
    }
    var saved = '';
    try { saved = localStorage.getItem('precool_tab') || ''; } catch (e) {}
    if (saved && LEGACY_TAB[saved]) {
      var l2 = LEGACY_TAB[saved];
      return { page: l2.page, params: Object.assign({}, l2.params) };
    }
    return { page: 'overview', params: {} };
  }

  /* ---------- 构建：页面标题行 ---------- */
  function buildPageHeads() {
    PAGES.forEach(function (p) {
      var host = pageEls[p];
      if (!host) return;
      var cfg = MENU[p];
      var head = document.createElement('div');
      head.className = 'v2-page-head';
      /* 阶段九：页头统一承载「数据状态」与「自动刷新状态（状态/间隔/更新时间/倒计时）」 */
      head.innerHTML =
        '<div class="v2-ph-main"><span class="v2-ph-eyebrow">' + esc(cfg.en) + '</span><h2>' + esc(cfg.title) + '</h2></div>' +
        '<span class="v2-ph-state" data-v2-state="sim" role="status" aria-live="polite" title="数据状态"></span>' +
        '<span class="v2-ph-auto" data-v2-auto-meta title="自动刷新状态"></span>' +
        '<p>' + esc(cfg.desc) + '</p>';
      host.insertBefore(head, host.firstChild);
    });
  }

  /* ---------- 构建：旧 DOM 块归并（移动节点，保留 ID 与事件） ---------- */
  function moveLegacyBlocks() {
    var stack = byId('paneStack');
    if (!stack) return;
    var q = function (sel) {
      try { return stack.querySelector(sel); } catch (e) { return null; }
    };
    var blocks = {
      kpis: q('#kpis'),
      toolbar: q('.toolbar'),
      liveCard: q('#liveCard'),
      camCard: q('#camCard'),
      planCard: q('#planCard'),
      tempTrend: q('section[data-pane="temp"]:not(#pointsCard)'),
      pointsCard: q('#pointsCard'),
      envEnergy: q('.env-energy'),
      energyCard: q('#energyCard'),
      gasCard: q('#gasCard'),
      vocCard: q('#vocCard'),
      mainRight: q('.main-right'),
      historyCard: q('#historyCard'),
      thrStrip: q('#thrStrip'),
      infoBand: q('.info-band'),
      notice: q('.notice'),
      footer: q('footer.footer')
    };
    PAGES.forEach(function (p) {
      var host = pageEls[p];
      if (!host) return;
      PAGE_ORDER[p].forEach(function (k) {
        var el = blocks[k];
        if (!el) return;
        if (k === 'camCard') el.classList.add('v2-subview');
        host.appendChild(el);
      });
    });
    var db = byId('v2DrawerBody');
    if (db) {
      var addSection = function (text) {
        var d = document.createElement('div');
        d.className = 'v2-drawer-section';
        d.textContent = text;
        db.appendChild(d);
      };
      if (blocks.thrStrip) { addSection('方案目标与口径'); db.appendChild(blocks.thrStrip); }
      if (blocks.infoBand) { addSection('系统说明'); db.appendChild(blocks.infoBand); }
      if (blocks.notice) db.appendChild(blocks.notice);
      if (blocks.footer) db.appendChild(blocks.footer);
    }
    /* 旧 stack 仅余空壳（.main / .main-left / .env / .aux），已无业务节点 → 清理 */
    try { stack.innerHTML = ''; } catch (e) {}
  }

  /* ---------- 构建：二级面板 ---------- */
  function buildMega() {
    if (!megaPanel) return;
    var html = '';
    PAGES.forEach(function (page) {
      var cfg = MENU[page];
      html += '<div class="v2-mega-page" data-mega-page="' + page + '">';
      html += '<div class="v2-mega-intro">';
      html += '<span class="v2-mega-eyebrow">' + esc(cfg.en) + '</span>';
      html += '<h3>' + esc(cfg.title) + '</h3>';
      html += '<p>' + esc(cfg.desc) + '</p>';
      html += '<button type="button" class="v2-mega-enter" data-enter="' + page + '">进入' + esc(cfg.title) + ' ' + ic('play') + '</button>';
      html += '</div><div class="v2-mega-groups">';
      cfg.groups.forEach(function (g, gi) {
        html += '<div class="v2-mega-group' + (gi === 0 ? ' is-open' : '') + '">';
        html += '<button type="button" class="v2-mega-group-head" aria-expanded="' + (gi === 0 ? 'true' : 'false') + '">';
        html += '<span class="v2-mg-ico">' + ic(g.icon) + '</span><span class="v2-mg-title">' + esc(g.title) + '</span>';
        html += '<span class="v2-mg-count">' + g.items.length + '</span>';
        html += '<span class="v2-mg-arrow">' + ic('chev') + '</span></button>';
        html += '<div class="v2-mega-items">';
        g.items.forEach(function (it, ii) {
          var attrs = ' style="--mi:' + ii + '"';
          if (it.focus) attrs += ' data-focus="' + esc(it.focus) + '"';
          if (it.action) attrs += ' data-action="' + esc(it.action) + '"';
          html += '<button type="button" class="v2-mega-item"' + attrs + '>';
          html += '<span class="v2-mi-ico">' + ic(it.icon) + '</span>';
          html += '<span class="v2-mi-text"><span class="v2-mi-label">' + esc(it.label) + '</span>';
          html += '<span class="v2-mi-desc">' + esc(it.desc) + '</span></span></button>';
        });
        html += '</div></div>';
      });
      html += '</div></div>';
    });
    megaPanel.innerHTML = html;
  }

  function setMegaPage(page) {
    if (!megaPanel) return;
    if (PAGES.indexOf(page) < 0) page = V2.current;
    megaPage = page;
    var list = megaPanel.querySelectorAll('.v2-mega-page');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('is-shown', list[i].getAttribute('data-mega-page') === page);
    }
  }

  /* ---------- 二级面板开关 ---------- */
  function openMega(page) {
    if (!mega) return;
    clearTimeout(megaTimer);
    if (page && page !== megaPage) setMegaPage(page);
    if (!megaPage) setMegaPage(V2.current);
    if (!mega.classList.contains('is-open')) {
      if (!megaPage) setMegaPage(V2.current);
      mega.classList.add('is-open');
    }
  }
  function closeMega(now) {
    if (!mega) return;
    clearTimeout(megaTimer);
    if (now) {
      mega.classList.remove('is-open');
      var items = megaPanel ? megaPanel.querySelectorAll('.v2-mega-item') : [];
      for (var i = 0; i < items.length; i++) items[i].blur();
    } else {
      megaTimer = setTimeout(function () { if (mega) mega.classList.remove('is-open'); }, 160);
    }
  }

  /* ---------- 导航高亮滑块 ---------- */
  function moveIndicator(instant) {
    var ind = byId('v2NavIndicator');
    if (!ind || !navEl) return;
    var act = navEl.querySelector('.v2-nav-item.is-active');
    if (!act) { ind.classList.remove('is-ready'); return; }
    var nr = navEl.getBoundingClientRect();
    var ar = act.getBoundingClientRect();
    if (!ar.width) return;
    if (instant) ind.classList.add('no-anim');
    ind.style.width = ar.width + 'px';
    ind.style.height = ar.height + 'px';
    ind.style.transform = 'translate(' + (ar.left - nr.left) + 'px,' + (ar.top - nr.top) + 'px)';
    ind.classList.add('is-ready');
    if (instant) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { ind.classList.remove('no-anim'); });
      });
    }
  }
  function updateChrome() {
    if (!navEl) return;
    var list = navEl.querySelectorAll('.v2-nav-item');
    for (var i = 0; i < list.length; i++) {
      var p = list[i].getAttribute('data-page');
      list[i].classList.toggle('is-active', p === V2.current);
    }
    moveIndicator(false);
  }

  /* ---------- 路由与转场 ---------- */
  function refreshCharts() {
    try { if (typeof renderCharts === 'function') renderCharts(); } catch (e) {}
    try { if (typeof renderPlan === 'function') renderPlan(); } catch (e) {}
  }
  function setTabState() {
    try {
      if (window.TAB_STATE) {
        window.TAB_STATE.current = (V2.current === 'overview' && V2.view === 'cam') ? 'cam' : V2.current;
      }
    } catch (e) {}
  }
  function activate(page, opts) {
    opts = opts || {};
    var prev = V2.current;
    var changed = page !== prev;
    var oldEl = pageEls[prev];
    var newEl = pageEls[page];
    if (!newEl) return;
    /* 页面转场（接力）：旧页淡出上移 180ms；新页延迟 140ms 淡入上移 260ms，总时长约 400ms。
       离场定时器全模块只保留一个，避免连续切页时叠加残留。 */
    if (changed && oldEl && oldEl.classList.contains('is-active')) {
      if (leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null; }
      if (leaveEl && leaveEl !== oldEl) leaveEl.classList.remove('is-leaving');
      oldEl.classList.remove('is-active');
      oldEl.classList.add('is-leaving');
      leaveEl = oldEl;
      leaveTimer = setTimeout(function () {
        oldEl.classList.remove('is-leaving');
        if (leaveEl === oldEl) leaveEl = null;
        leaveTimer = null;
      }, 190);
    }
    if (changed || opts.initial) {
      if (opts.initial) {
        Object.keys(pageEls).forEach(function (k) { pageEls[k].classList.remove('is-active', 'is-leaving'); });
        if (leaveEl) { leaveEl = null; }
        if (leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null; }
      }
      newEl.classList.remove('is-leaving');
      newEl.classList.add('is-active');
      newEl.style.animation = 'none';
      void newEl.offsetWidth;
      newEl.style.animation = '';
      try { localStorage.setItem('precool_tab', page); } catch (e) {}
    }
    V2.current = page;
    setTabState();
    if (changed || opts.initial) {
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    updateChrome();
    if (changed || opts.initial) {
      requestAnimationFrame(function () { refreshCharts(); });
      setTimeout(function () { refreshCharts(); }, 200);
    }
  }
  function applyRoute(page, params, opts) {
    opts = opts || {};
    params = params || {};
    if (PAGES.indexOf(page) < 0) page = 'overview';
    V2.view = params.view || '';
    if (pageEls.overview) pageEls.overview.classList.toggle('v2-view-cam', V2.view === 'cam');
    activate(page, opts);
    if (params.drawer === '1') setTimeout(openDrawer, 40);
    /* 阶段九：报警页参数（filter / find / point）→ 筛选并高亮定位；#/alarm 无参数时保持原行为 */
    if (page === 'alarm') {
      setTimeout(function () {
        try { if (V2.alarm && typeof V2.alarm.applyParams === 'function') V2.alarm.applyParams(params); } catch (e) {}
      }, 50);
    }
    /* 阶段九：其它页 point 参数 → 等待该页渲染完成后定位并高亮测点 */
    if (page !== 'alarm' && params.point) scheduleLocate(params.point, 0);
    var focusSel = opts.focus || params.focus || '';
    if (focusSel) setTimeout(function () { focusSelector(focusSel); }, 320);
  }
  function onHashChange() {
    var r = parseHash();
    var o = pendingOpts || {};
    pendingOpts = null;
    if (!r || !r.page) {
      try { history.replaceState(null, '', location.pathname + location.search + '#/overview'); } catch (e) {}
      r = { page: 'overview', params: {} };
    }
    applyRoute(r.page, r.params, o);
  }
  V2.go = function (page, params, opts) {
    if (PAGES.indexOf(page) < 0) page = 'overview';
    params = params || {};
    opts = opts || {};
    closeMega(true);
    var hash = buildHash(page, params);
    if (location.hash === hash) {
      applyRoute(page, params, opts);
    } else {
      pendingOpts = opts;
      location.hash = hash;
    }
  };

  /* ---------- 定位/高亮 ---------- */
  function focusSelector(sel) {
    if (!sel) return;
    var el = null;
    try { el = document.querySelector(sel); } catch (e) { return; }
    if (!el) return;
    var pg = el.closest('.v2-page');
    if (pg && !pg.classList.contains('is-active')) return;
    if (el.closest('#v2Drawer') && !drawerOpen) return;
    el.classList.remove('v2-focus');
    void el.offsetWidth;
    el.classList.add('v2-focus');
    clearTimeout(focusTimer);
    focusTimer = setTimeout(function () { el.classList.remove('v2-focus'); }, 1600);
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
  }
  function navigateFocus(raw) {
    var page = V2.current, sel = raw;
    var m = /^alarm:(.+)$/.exec(raw);
    if (m) {
      page = 'alarm';
      sel = m[1];
      if (sel.charAt(0) !== '#' && sel.charAt(0) !== '.') sel = '#' + sel;
    }
    if (sel === '#camCard') {
      V2.go('overview', { view: 'cam' }, { focus: '#camCard' });
      return;
    }
    var el = null;
    try { el = document.querySelector(sel); } catch (e) {}
    if (el) {
      var host = el.closest('.v2-page');
      if (host) page = host.getAttribute('data-page');
    }
    if (page && page !== V2.current) {
      V2.go(page, {}, { focus: sel });
      return;
    }
    if (V2.current === 'overview' && V2.view === 'cam') {
      /* 从摄像头子视图回到总览块 */
      V2.go('overview', {}, { focus: sel });
      return;
    }
    focusSelector(sel);
  }

  /* ---------- 抽屉 ---------- */
  function openDrawer() {
    if (!drawer) return;
    clearTimeout(drawerTimer);
    drawerOpen = true;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    if (mask) {
      mask.hidden = false;
      requestAnimationFrame(function () { mask.classList.add('is-show'); });
    }
    document.body.classList.add('v2-drawer-open');
  }
  function closeDrawer() {
    if (!drawer || !drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('v2-drawer-open');
    if (mask) {
      mask.classList.remove('is-show');
      clearTimeout(drawerTimer);
      drawerTimer = setTimeout(function () { if (!drawerOpen && mask) mask.hidden = true; }, 250);
    }
  }

  /* ---------- 旧功能桥接 ---------- */
  function syncBadge() {
    var badge = byId('v2AlarmBadge');
    if (!badge) return;
    var n = 0;
    try {
      if (typeof state !== 'undefined' && state && state.alarms) {
        n = state.alarms.filter(function (a) { return a && !a.proc; }).length;
      }
    } catch (e) {}
    badge.textContent = n > 99 ? '99+' : String(n);
    badge.hidden = n <= 0;
    /* 阶段九：旧 tab 徽标与导航徽标同源同步（注入/确认/实机帧重建后不出现口径差） */
    var legacy = byId('tabAlarmBadge');
    if (legacy && legacy.textContent !== (n > 99 ? '99+' : String(n))) legacy.textContent = n > 99 ? '99+' : String(n);
    var legacyTab = byId('tabAlarm');
    if (legacyTab) legacyTab.classList.toggle('has-alarm', n > 0);
    if (navEl) {
      var item = navEl.querySelector('.v2-nav-item[data-page="alarm"]');
      if (item) {
        item.classList.toggle('has-alarm', n > 0);
        var dot = item.querySelector('.v2-nav-dot');
        if (dot) {
          var was = dot.classList.contains('is-breathing');
          dot.classList.toggle('is-breathing', n > 0);
          /* 状态点出现/隐藏会改变导航项宽度，同步滑块位置（不重复绑定） */
          if (was !== (n > 0)) moveIndicator(false);
        }
      }
    }
  }
  function pad2s(n) { return (n < 10 ? '0' : '') + n; }
  function fmtClock(d) {
    d = (d instanceof Date && !isNaN(d.getTime())) ? d : new Date();
    return pad2s(d.getHours()) + ':' + pad2s(d.getMinutes()) + ':' + pad2s(d.getSeconds());
  }
  function getSt() { try { return (typeof state !== 'undefined') ? state : null; } catch (e) { return null; } }
  function getConnCfg() { try { return (window.Conn && window.Conn.cfg) || null; } catch (e) { return null; } }

  /* 自动刷新：状态 / 间隔 / 倒计时 / 最后更新时间（写入各页页头 .v2-ph-auto）
     - 倒计时锚点与 setInterval 同节拍：锚点按间隔整拍推前，不累积漂移
     - #v2AutoLabel 文本保持「自动刷新 开/关」不变（阶段一回归依赖） */
  function syncAutoUI() {
    var st = getSt() || {};
    var on = !!st.auto, interval = Number(st.interval) || 0, now = Date.now();
    if (on && (!lastAutoOn || lastAutoInt !== interval || !autoAnchor)) autoAnchor = now;
    if (on && interval > 0 && autoAnchor && autoAnchor + interval <= now) {
      var k = Math.floor((now - autoAnchor) / interval);
      autoAnchor = autoAnchor + k * interval;
      if (autoAnchor + interval <= now) autoAnchor += interval;
    }
    if (!on) autoAnchor = 0;
    lastAutoOn = on; lastAutoInt = interval;
    var lab = byId('v2AutoLabel');
    if (lab) lab.textContent = on ? '自动刷新 开' : '自动刷新 关';
    var b = byId('v2Auto');
    if (b) {
      b.classList.toggle('is-on', on);
      b.title = on ? ('自动刷新已开启' + (interval ? '（间隔 ' + Math.round(interval / 1000) + ' 秒）' : '') + ' · 点击关闭') : '自动刷新已关闭 · 点击开启';
    }
    var last = fmtClock(st.lastUpdate);
    var secs = Math.max(1, Math.round((interval || 0) / 1000));
    var left = (on && interval > 0 && autoAnchor) ? Math.max(0, Math.ceil((autoAnchor + interval - now) / 1000)) : 0;
    var txt = on
      ? ('自动刷新 开 · 间隔 ' + secs + 's · 下次 ' + left + 's · 最后更新 ' + last)
      : ('自动刷新 关 · 间隔 ' + (secs || '—') + 's · 最后更新 ' + last);
    var meta = document.querySelectorAll('.v2-ph-auto[data-v2-auto-meta]');
    for (var i = 0; i < meta.length; i++) {
      var el = meta[i];
      if (el.textContent !== txt) el.textContent = txt;
      if (el.getAttribute('data-mode') !== (on ? 'on' : 'off')) el.setAttribute('data-mode', on ? 'on' : 'off');
      var tt = '自动刷新：' + (on ? ('开启 · 间隔 ' + secs + ' 秒 · 下次刷新约 ' + left + ' 秒后') : ('关闭 · 间隔 ' + (secs || '—') + ' 秒（开启后生效）')) + ' · 最后更新 ' + last + '（数据帧时间）';
      if (el.title !== tt) el.title = tt;
    }
  }

  /* 数据状态口径：唯一来源为现有 state.connStatus / state.connText / state.frame / state.real 与 Conn.cfg.dataSource；
     不伪造成功：连接失败、等待首帧（设备离线）、帧内无有效读数（无数据）、模拟数据源（演示）分别如实标注 */
  function dataStateInfo() {
    var st = getSt() || {};
    var cfg = getConnCfg() || {};
    var cs = st.connStatus || 'disconnected';
    var ct = String(st.connText || '');
    var simCfg = (cfg.dataSource === 'simulation' || cs === 'simulation' || !cfg.dataSource) && !st.real;
    if (cs === 'error') return { kind: 'error', text: '数据加载失败 · ' + (ct || '连接失败，请检查连接配置'), short: '加载失败' };
    if (cs === 'connecting') return { kind: 'connecting', text: '连接中 · 等待数据帧', short: '连接中' };
    if (simCfg) return { kind: 'sim', text: '演示数据源 · 非实测', short: '演示' };
    if (st.real || cs === 'connected') {
      if (cs === 'disconnected' && !st.real) return { kind: 'offline', text: '设备离线 · 未连接', short: '设备离线' };
      if (!st.frame) return { kind: 'offline', text: '设备离线 · 已连接但尚未收到数据帧', short: '设备离线' };
      var hasVal = false;
      try {
        var pts = st.frame.points || {};
        Object.keys(pts).forEach(function (k) {
          var v = pts[k] || {};
          if (v.temp != null || v.o2 != null || v.co2 != null || v.c2h4 != null || v.vent != null) hasVal = true;
        });
      } catch (e) {}
      if (!hasVal) return { kind: 'empty', text: '无数据 · 数据帧未包含有效读数', short: '无数据' };
      return { kind: 'ok', text: '实机数据 · 已连接', short: '实机' };
    }
    if (st.real) return { kind: 'ok', text: '实机数据 · 已连接', short: '实机' };
    return { kind: 'offline', text: '设备离线 · 等待连接', short: '设备离线' };
  }
  function syncDataState() {
    var info = dataStateInfo();
    var nodes = document.querySelectorAll('.v2-ph-state');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.getAttribute('data-v2-state') !== info.kind) el.setAttribute('data-v2-state', info.kind);
      if (el.textContent !== info.text) el.textContent = info.text;
      var tt = info.text + '（' + info.short + '）';
      if (el.title !== tt) el.title = tt;
    }
    if (info.kind === 'error' && lastDataKind !== 'error') {
      setDataToast('数据加载失败：' + ((getSt() || {}).connText || '请检查连接配置'), 'err');
    }
    lastDataKind = info.kind;
    return info;
  }

  /* 临时状态提示条（顶部居中，~2.6s 自动消失；不写业务状态） */
  function setDataToast(msg, tone) {
    if (!msg) return;
    var el = byId('v2DataToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v2DataToast';
      el.className = 'v2-data-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.setAttribute('data-tone', tone || 'info');
    el.textContent = String(msg);
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2600);
  }

  /* ---------- 测点定位（报警 → 测点 / 库区；异常测点 → 报警中心） ---------- */
  function cssAttr(v) { return String(v == null ? '' : v).replace(/["\\]/g, '\\$&'); }
  function pointTarget(point) {
    var p = String(point == null ? '' : point).trim();
    if (!p) return null;
    if (/^T-/i.test(p)) return { kind: 'probe', page: 'temp', sel: '#tpProbeList .tp-probe[data-point="' + cssAttr(p.toUpperCase()) + '"]', point: p.toUpperCase() };
    if (/^G-/i.test(p)) return { kind: 'gas', page: 'gas', sel: '#gaConcList .ga-pt[data-point="' + cssAttr(p.toUpperCase()) + '"]', point: p.toUpperCase() };
    if (/^Z[1-5]$/i.test(p)) return { kind: 'zone', page: 'temp', sel: '#tpZoneList .tp-zone[data-tp-zone="' + cssAttr(p.toUpperCase()) + '"]', point: p.toUpperCase() };
    return null;
  }
  function addLoc(sel) { try { var x = document.querySelector(sel); if (x) x.classList.add('is-loc'); } catch (e) {} }
  function clearLocate() {
    clearTimeout(locateClsTimer); locateClsTimer = null;
    var old = document.querySelectorAll('.is-loc');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('is-loc');
    locateFor = '';
  }
  function paintLocate(point) {
    var tg = pointTarget(point);
    if (!tg) return false;
    var el = null;
    try { el = document.querySelector(tg.sel); } catch (e) { return false; }
    if (!el) return false;
    var pg = el.closest('.v2-page');
    if (pg && !pg.classList.contains('is-active')) return false;
    clearLocate();
    el.classList.add('is-loc');
    if (tg.page === 'temp') {
      var zone = el.getAttribute('data-tp-zone') || '';
      if (zone) {
        addLoc('#tpZoneList .tp-zone[data-tp-zone="' + cssAttr(zone) + '"]');
        addLoc('#tpCompare .tp-c-row[data-tp-zone="' + cssAttr(zone) + '"]');
        addLoc('#tpCompare .tp-c-z5[data-tp-zone="' + cssAttr(zone) + '"]');
      }
      if (tg.kind === 'probe') addLoc('#tpTableBody tr[data-pt="' + cssAttr(tg.point) + '"]');
    }
    if (tg.kind === 'gas') addLoc('#gaTableBody tr[data-pt="' + cssAttr(tg.point) + '"]');
    try { el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
    locateFor = tg.point;
    locateClsTimer = setTimeout(clearLocate, 2800);
    return true;
  }
  function scheduleLocate(point, tries) {
    if (!point) return;
    clearTimeout(locateTimer);
    locateTries = tries || 0;
    locateTimer = setTimeout(function () {
      var ok = false;
      try { ok = paintLocate(point); } catch (e) {}
      if (ok) { locateTries = 0; return; }
      if (locateTries < 16) scheduleLocate(point, locateTries + 1);
    }, locateTries === 0 ? 300 : 110);
  }

  function syncConnUI() {
    var pill = byId('v2ConnPill');
    if (!pill) return;
    var oldPill = byId('connPill'), oldTxt = byId('connPillText');
    var txt = oldTxt ? oldTxt.textContent : '等待数据接入…';
    var ct = byId('v2ConnText');
    if (ct && ct.textContent !== txt) ct.textContent = txt;
    var cls = 'v2-pill';
    var oc = oldPill ? String(oldPill.className || '') : '';
    var st = '';
    try { if (typeof state !== 'undefined' && state) st = state.connStatus || ''; } catch (e) {}
    if (/\berr\b/.test(oc) || st === 'error') cls += ' is-err';
    else if (/\bconnecting\b/.test(oc) || st === 'connecting') cls += ' is-connecting';
    else if (/\bon\b/.test(oc) || st === 'connected') cls += ' is-on';
    else cls += ' is-sim';
    if (pill.className !== cls) pill.className = cls;
    pill.title = txt;
  }
  function syncClock() {
    var ck = byId('v2Clock');
    if (!ck) return;
    var tc = byId('topClock');
    var t = tc && tc.textContent ? tc.textContent : '';
    if (!t || t === '--:--:--') {
      var d = new Date();
      var pad = function (x) { return (x < 10 ? '0' : '') + x; };
      t = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }
    if (ck.textContent !== t) ck.textContent = t;
  }
  function syncAll() {
    syncBadge();
    syncAutoUI();
    syncConnUI();
    syncClock();
    syncDataState();
  }
  function wrapLegacy() {
    var wrap = function (name, after) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__v2wrapped) return;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        try { after(); } catch (e) {}
        return r;
      };
      wrapped.__v2wrapped = true;
      window[name] = wrapped;
    };
    wrap('setAuto', syncAutoUI);
    wrap('renderAlarms', syncBadge);
    wrap('updateTabBadge', syncBadge);
    wrap('renderConnBar', function () { syncConnUI(); syncDataState(); });
  }

  /* ---------- 对外 API：定位 / 打开报警中心 / 卡片高亮 / 状态 ---------- */
  V2.locatePoint = function (point, opts) {
    opts = opts || {};
    var tg = pointTarget(point);
    if (!tg) {
      setDataToast('该报警为设备类（' + point + '），无对应测点；已高亮设备状态卡', 'info');
      return false;
    }
    /* 已在目标页：直接定位；跨页：经路由参数 point 进入，由 applyRoute 在页面渲染后定位 */
    if (V2.current === tg.page) {
      clearTimeout(locateTimer);
      scheduleLocate(tg.point, 0);
    } else {
      V2.go(tg.page, { point: tg.point });
    }
    return true;
  };
  V2.openAlarm = function (opts) {
    opts = opts || {};
    var params = {};
    if (opts.filter) params.filter = opts.filter;
    if (opts.find) params.find = opts.find;
    if (opts.point) params.point = opts.point;
    V2.go('alarm', params);
  };
  V2.highlightCard = function (id) {
    var el = byId(id);
    if (!el) return false;
    var pg = el.closest('.v2-page');
    if (pg && !pg.classList.contains('is-active')) return false;
    el.classList.remove('v2-focus');
    void el.offsetWidth;
    el.classList.add('v2-focus');
    clearTimeout(highlightT);
    highlightT = setTimeout(function () { el.classList.remove('v2-focus'); }, 1800);
    try { el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
    return true;
  };
  V2.setDataToast = setDataToast;
  V2.dataStateInfo = dataStateInfo;
  V2.pointTarget = pointTarget;
  function openTestModal() {
    var b = byId('btnAlarmTest');
    if (b) { b.click(); return; }
    var m = byId('testModal');
    if (m) {
      try { if (typeof window.renderTestRows === 'function') window.renderTestRows(); } catch (e) {}
      m.classList.add('open');
    }
  }
  function triggerD3() {
    var b = byId('btn3dShow');
    if (b) { try { b.click(); } catch (e) {} }
  }
  function openConn() {
    var b = byId('btnConn');
    if (b) { try { b.click(); } catch (e) {} }
  }

  /* =========================================================
     全局交互动画（阶段八，统一由偏好/曲线令牌驱动）
     - 水波：document 级 pointerdown 委托（鼠标 / 触屏 / 笔），单监听
     - 数字滚动：MutationObserver 监听渲染结果，rAF 合并扫描，不改旧渲染函数
     - 3D 演练按钮按下 92% / 释放弹簧过冲：pointer 事件 + CSS 过渡
     - 统一遵守 prefers-reduced-motion；V2.init 幂等，不会重复创建
     ========================================================= */
  var RIPPLE_SEL = 'button, [role="button"], .v2-brand';
  function prefersReducedMotion() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function spawnRipple(e) {
    if (!e || e.button > 0 || prefersReducedMotion()) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var host = t.closest(RIPPLE_SEL);
    if (!host || host.disabled || host.getAttribute('aria-disabled') === 'true' || host.hasAttribute('data-no-ripple')) return;
    var r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    /* 绝对定位子元素以宿主 padding box 为原点：先扣掉边框宽度，水波圆心才与指针实际落点重合 */
    var bl = host.clientLeft || 0, bt = host.clientTop || 0;
    var W = host.clientWidth || r.width, H = host.clientHeight || r.height;
    var x = W / 2, y = H / 2;
    var pt = e.pointerType || '';
    if (pt !== 'keyboard' && typeof e.clientX === 'number' && (e.clientX !== 0 || e.clientY !== 0)) {
      x = e.clientX - r.left - bl; y = e.clientY - r.top - bt;
      if (x < 0 || y < 0 || x > W || y > H) { x = W / 2; y = H / 2; }
    }
    host.classList.add('v2-ripple-host');
    for (var i = host.children.length - 1; i >= 0; i--) {
      if (host.children[i].classList && host.children[i].classList.contains('v2-ripple')) host.removeChild(host.children[i]);
    }
    var dx = Math.max(x, W - x), dy = Math.max(y, H - y);
    var rad = Math.sqrt(dx * dx + dy * dy);
    var span = document.createElement('span');
    span.className = 'v2-ripple';
    span.setAttribute('aria-hidden', 'true');
    span.style.width = span.style.height = Math.ceil(rad * 2) + 'px';
    span.style.left = (x - rad) + 'px';
    span.style.top = (y - rad) + 'px';
    host.appendChild(span);
    /* 每次水波一个短生命周期定时器，动画结束即自清理，不累积 */
    setTimeout(function () { if (span.parentNode) span.parentNode.removeChild(span); }, 700);
  }

  function bindPressScale(el) {
    if (!el || el.__v2press) return;
    el.__v2press = true;
    var down = function () { el.classList.add('is-pressed'); };
    var up = function () { el.classList.remove('is-pressed'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('blur', up);
  }

  var rollSnap = null, rollRaf = 0, rollSeedUntil = 0;
  function rollNum(t) {
    var s = String(t == null ? '' : t).trim();
    if (!s || s.indexOf(':') >= 0) return null;
    s = s.replace(/,/g, '');
    if (!/^[-+]?(\d+(\.\d+)?|\.\d+)$/.test(s)) return null;
    return Number(s);
  }
  function rollNow() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }
  function rollScan() {
    rollRaf = 0;
    if (!pagesEl) return;
    var seeding = rollNow() < rollSeedUntil || prefersReducedMotion();
    var hostCount = {}, next = {};
    var nodes = pagesEl.querySelectorAll('.ov-num');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var host = el.closest('[id]');
      var hid = host ? host.id : 'x';
      var idx = hostCount[hid] || 0;
      hostCount[hid] = idx + 1;
      var key = hid + '|' + idx;
      var txt = (el.textContent || '').trim();
      next[key] = txt;
      if (seeding || !rollSnap) continue;
      var prev = rollSnap[key];
      if (prev === undefined || prev === txt) continue;
      if (el.closest('.v2-page:not(.is-active)')) continue;
      var a = rollNum(prev), b = rollNum(txt);
      if (a === null || b === null || a === b) continue;
      var dir = b > a ? 'up' : 'down';
      el.classList.remove('v2-roll', 'v2-roll-up', 'v2-roll-down');
      void el.offsetWidth;
      el.setAttribute('data-prev', prev);
      el.classList.add('v2-roll', 'v2-roll-' + dir);
    }
    rollSnap = next;
  }
  function rollSchedule() { if (!rollRaf) rollRaf = requestAnimationFrame(rollScan); }
  function initNumberRoll() {
    if (!pagesEl || !window.MutationObserver) return;
    rollSeedUntil = rollNow() + 900;
    rollScan();
    var mo = new MutationObserver(rollSchedule);
    mo.observe(pagesEl, { childList: true, subtree: true, characterData: true });
    document.addEventListener('animationend', function (e) {
      var t = e.target;
      if (!t || !t.classList || !t.classList.contains('v2-roll')) return;
      if (e.animationName !== 'v2NumInUp' && e.animationName !== 'v2NumInDown') return;
      t.classList.remove('v2-roll', 'v2-roll-up', 'v2-roll-down');
      t.removeAttribute('data-prev');
    });
  }
  function initMotion() {
    if (motionInited) return;
    motionInited = true;
    document.addEventListener('pointerdown', spawnRipple, { capture: true, passive: true });
    bindPressScale(byId('v2D3'));
    bindPressScale(byId('v2Open3D'));
    initNumberRoll();
  }

  /* ---------- 事件绑定 ---------- */
  function bindUI() {
    /* 图标注入（header 静态占位） */
    var iconEls = document.querySelectorAll('.v2-header [data-ic]');
    for (var i = 0; i < iconEls.length; i++) {
      var nm = iconEls[i].getAttribute('data-ic');
      iconEls[i].innerHTML = ic(nm);
    }

    /* 品牌 */
    var brand = document.querySelector('.v2-brand');
    if (brand) brand.addEventListener('click', function (e) {
      e.preventDefault();
      V2.go('overview');
    });

    /* 主导航 */
    if (navEl) {
      navEl.addEventListener('mouseenter', function () {
        openMega(megaPage || V2.current);
      });
      navEl.addEventListener('mouseleave', function () {
        closeMega(false);
      });
      navEl.addEventListener('mouseover', function (e) {
        var it = e.target.closest ? e.target.closest('.v2-nav-item') : null;
        if (!it) return;
        var p = it.getAttribute('data-page');
        if (mega && mega.classList.contains('is-open')) setMegaPage(p);
        else openMega(p);
      });
      navEl.addEventListener('click', function (e) {
        var it = e.target.closest ? e.target.closest('.v2-nav-item') : null;
        if (!it) return;
        V2.go(it.getAttribute('data-page'));
      });
      navEl.addEventListener('focusin', function (e) {
        var it = e.target.closest ? e.target.closest('.v2-nav-item') : null;
        if (it) openMega(it.getAttribute('data-page'));
      });
      navEl.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var it = e.target.closest ? e.target.closest('.v2-nav-item') : null;
        if (!it) return;
        var items = Array.prototype.slice.call(navEl.querySelectorAll('.v2-nav-item'));
        var idx = items.indexOf(it);
        var next = items[(idx + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length];
        if (next) { e.preventDefault(); next.focus(); }
      });
    }

    /* 二级面板 */
    if (mega) {
      mega.addEventListener('mouseenter', function () { clearTimeout(megaTimer); });
      mega.addEventListener('mouseleave', function () { closeMega(false); });
      mega.addEventListener('click', function (e) {
        if (e.target === mega) { closeMega(true); return; }
        var enter = e.target.closest ? e.target.closest('.v2-mega-enter') : null;
        if (enter) {
          var pg = enter.getAttribute('data-enter');
          closeMega(true);
          V2.go(pg);
          return;
        }
        var gh = e.target.closest ? e.target.closest('.v2-mega-group-head') : null;
        if (gh) {
          var grp = gh.closest('.v2-mega-group');
          var wrapEl = grp.closest('.v2-mega-page');
          var wasOpen = grp.classList.contains('is-open');
          var all = wrapEl.querySelectorAll('.v2-mega-group');
          for (var j = 0; j < all.length; j++) {
            all[j].classList.remove('is-open');
            var h = all[j].querySelector('.v2-mega-group-head');
            if (h) h.setAttribute('aria-expanded', 'false');
          }
          if (!wasOpen) {
            grp.classList.add('is-open');
            gh.setAttribute('aria-expanded', 'true');
          }
          return;
        }
        var item = e.target.closest ? e.target.closest('.v2-mega-item') : null;
        if (item) {
          var action = item.getAttribute('data-action');
          var focus = item.getAttribute('data-focus');
          closeMega(true);
          if (action === 'test') { openTestModal(); return; }
          if (action === 'drawer') { openDrawer(); return; }
          if (focus) navigateFocus(focus);
        }
      });
    }

    /* 顶部工具区 */
    var on = function (id, fn) {
      var el = byId(id);
      if (el) el.addEventListener('click', fn);
    };
    on('v2Refresh', function () {
      var b = byId('btnRefresh');
      var self = byId('v2Refresh');
      if (self) { self.classList.add('is-busy'); setTimeout(function () { self.classList.remove('is-busy'); }, 420); }
      if (b) { try { b.click(); } catch (e) {} }
      setTimeout(syncAll, 80);
    });
    on('v2Auto', function () {
      try {
        if (typeof window.setAuto === 'function') window.setAuto(!(typeof state !== 'undefined' && state && state.auto));
        else { var ob = byId('btnAuto'); if (ob) ob.click(); }
      } catch (e) {}
      setTimeout(syncAutoUI, 40);
    });
    on('v2D3', triggerD3);
    on('v2User', openDrawer);
    on('v2ConnPill', openConn);

    /* 抽屉 */
    on('v2DrawerClose', closeDrawer);
    if (mask) mask.addEventListener('click', closeDrawer);
    on('v2OpenConn', function () { closeDrawer(); setTimeout(openConn, 80); });
    on('v2OpenTest', function () { closeDrawer(); setTimeout(openTestModal, 60); });
    on('v2Open3D', function () { closeDrawer(); setTimeout(triggerD3, 60); });

    /* 全局：Esc 关闭 / 点击外部关闭面板 */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (drawerOpen) { closeDrawer(); return; }
      if (mega && mega.classList.contains('is-open')) closeMega(true);
    });
    document.addEventListener('click', function (e) {
      if (!mega || !mega.classList.contains('is-open')) return;
      var t = e.target;
      if (t && t.closest && (t.closest('.v2-header') || t.closest('.v2-mega'))) return;
      closeMega(true);
    });
  }

  /* ---------- 初始化 ---------- */
  V2.init = function () {
    if (inited) return;
    inited = true;
    document.body.classList.remove('v2-boot');
    document.body.classList.add('v2-ready');

    navEl = byId('v2Nav');
    mega = byId('v2Mega');
    megaPanel = byId('v2MegaPanel');
    drawer = byId('v2Drawer');
    mask = byId('v2DrawerMask');
    pagesEl = byId('v2Pages');
    PAGES.forEach(function (p) {
      pageEls[p] = pagesEl ? pagesEl.querySelector('.v2-page[data-page="' + p + '"]') : null;
    });

    buildPageHeads();
    moveLegacyBlocks();
    buildMega();
    bindUI();
    wrapLegacy();

    /* 摄像头通道（原 initTabs 内的步骤） */
    try {
      if (typeof window.initCam === 'function' && !window.__v2CamInit) {
        window.__v2CamInit = true;
        window.initCam();
      }
    } catch (e) { if (window.console) console.error('[V2] initCam', e); }

    syncAll();

    var r = initialRoute();
    try { history.replaceState(null, '', location.pathname + location.search + buildHash(r.page, r.params)); } catch (e) {}
    applyRoute(r.page, r.params, { initial: true });
    initMotion();

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { moveIndicator(true); }, 120);
    });

    setInterval(function () { syncClock(); syncConnUI(); syncAutoUI(); syncDataState(); }, 1000);
    setTimeout(function () { moveIndicator(true); }, 420);
  };

  /* 接管旧初始化入口 */
  window.initTabs = function () { V2.init(); };
  if (document.readyState !== 'loading') setTimeout(V2.init, 0);
})();
