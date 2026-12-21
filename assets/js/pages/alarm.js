/* =========================================================
   智慧冷链监控平台 V2 · 报警与历史页（阶段七）
   - 库区状态横幅 / 4 个 KPI 标准指标卡 / 批次全过程追溯曲线
   - 设备运行状态（采集链路 / 报警源 / 声光与推送 / 声音通道）
   - 实时报警与通知（报警日志 + 帧间变化）
   - 报警中心（通栏 2 列报警行：筛选 / 确认处理闭环）
   - 报警记录表 / 批次汇总 / 门槛与分档（整行页签）
   - 数据全部来自既有数据层：state.alarms / state.alarmLog / state.changes /
     state.histData（由旧 renderHistory 同源缓存）/ BATCHES / Sound 等，
     只读复用，不虚构实测数据；空值显示「—」，演示数据明确标注「演示」
   - 旧 #alarmCard / #historyCard / 门槛 / 分档旧卡保留 DOM 但隐藏；
     原下拉 #selHistoryBatch、#btnHistoryQuery、声音按钮 #btnSound /
     #btnSoundTest / #btnAlarmTest / #soundState、#gateBox /
     #statusLegend / #legendNote 移入新页对应卡位，沿用原 ID 与原监听
   ========================================================= */
(function () {
  'use strict';

  var V2 = window.V2;
  if (!V2) return;
  var doc = document;

  /* ---------- 基础工具 ---------- */
  function byId(id) { return doc.getElementById(id); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v) {
    if (v === null || v === undefined || v === '' || !isFinite(Number(v))) return null;
    return Number(v);
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toDate(d) {
    if (d instanceof Date && !isNaN(d.getTime())) return d;
    var x = d ? new Date(d) : new Date();
    return isNaN(x.getTime()) ? new Date() : x;
  }
  function fmtTimeSafe(d) {
    d = toDate(d);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  function fmtDateSafe(d) {
    d = toDate(d);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function climb(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  /* ---------- 内联线性图标（与总览 / 温度 / 能耗 / 气体页同一套） ---------- */
  var ICON = {
    shield: '<path d="M12 3 4.5 6.2v5.2c0 4.4 3.1 7.4 7.5 8.8 4.4-1.4 7.5-4.4 7.5-8.8V6.2L12 3z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.4"/>',
    alert: '<path d="M12 3.5 2.8 19.5h18.4L12 3.5z" stroke-linejoin="round"/><path d="M12 9.5v4.5M12 17h.01"/>',
    plug: '<path d="M9 3.5v4M15 3.5v4M7 7.5h10v3.2a5 5 0 0 1-10 0V7.5z"/><path d="M12 15.7v4.8"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>',
    wifi: '<path d="M3.5 9.5a13 13 0 0 1 17 0"/><path d="M6.5 13a8.2 8.2 0 0 1 11 0"/><path d="M9.5 16.4a3.6 3.6 0 0 1 5 0"/><circle cx="12" cy="19.4" r="1"/>',
    bolt: '<path d="M13 2.8 5.5 13h5l-1 8.2L18 10h-5l0-7.2z" stroke-linejoin="round"/>',
    arrow: '<path d="M5 12h13"/><path d="m13 6.5 5.5 5.5-5.5 5.5"/>',
    trend: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 14 3.5-4 3 2.2L18 7"/>',
    chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 14 3.5-4 3 2.2L18 7"/>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5V9H8"/><path d="M12 8v4.5l3 1.8"/>',
    table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9 9.5v10M15 9.5v10"/>',
    device: '<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    inbox: '<path d="M4 13.5 6.5 5h11L20 13.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5.5z"/><path d="M4 13.5h4.5l1.2 2.2h4.6l1.2-2.2H20"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[name] || ICON.shield) + '</svg>';
  }

  /* ---------- 既有数据层访问（只读） ---------- */
  function getState() { try { return state; } catch (e) { return null; } }
  function getBatchList() { try { return BATCHES || []; } catch (e) { return []; } }
  function getAlarms() { var st = getState(); return (st && st.alarms) ? st.alarms.slice() : []; }
  function getAlarmLog() { var st = getState(); return (st && st.alarmLog) ? st.alarmLog.slice() : []; }
  function getHistData() { var st = getState(); return (st && st.histData) ? st.histData : null; }
  function isEth() { var st = getState(); return !st || st.ethylene !== false; }
  function soundOn() {
    try { return !!(window.Sound && window.Sound.enabled); } catch (e) { return false; }
  }
  function currentBatch() {
    var st = getState() || {};
    var list = getBatchList();
    var id = st.historyBatch || (list[0] && list[0].id) || '';
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
    return list[0] || { id: id, name: '', start: '', variety: '', tons: 0, chamber: '' };
  }

  /* ---------- 报警口径（与旧 renderAlarms 保持一致） ---------- */
  var PROC_TXT = ['未处理', '处理中', '已处理'];
  var PROC_TONE = ['bad', 'warn', 'ok'];
  /* 阶段九：追溯曲线拾取点（跨重绘保留，批次变化自动失效） */
  var tracePick = -1, tracePickSig = '';
  var LV_WORD = { high: '报警', warn: '警告', info: '提示' };
  var GAS_TYPES = ['超限', '氧气偏低', '二氧化碳偏高'];
  var DEV_TYPES = ['探头故障', '断电', '开门超时'];
  function lvOf(a) { return a && a.lv === 'high' ? 'high' : (a && a.lv === 'warn' ? 'warn' : 'info'); }
  function catOf(a) {
    if (!a) return '其他';
    if (a.type === '超温') return '超温';
    if (GAS_TYPES.indexOf(a.type) >= 0) return '气体';
    if (DEV_TYPES.indexOf(a.type) >= 0) return '设备';
    return '其他';
  }
  function filterAlarms(list, f) {
    if (f === '未处理') return list.filter(function (a) { return a.proc === 0; });
    if (f === '超温' || f === '气体' || f === '设备') return list.filter(function (a) { return catOf(a) === f; });
    return list;
  }
  function valTxt(a) {
    var val = (a && a.value !== null && a.value !== undefined) ? String(a.value) : '—';
    if (!isEth() && val.indexOf('乙烯') >= 0) val = '换气周期 58 min（替代判定）';
    return val;
  }
  function counts(alarms) {
    var c = { total: alarms.length, pending: 0, doing: 0, done: 0, active: 0, high: 0, warn: 0, info: 0, test: 0,
      pLv: { high: 0, warn: 0, info: 0 }, cat: { '超温': 0, '气体': 0, '设备': 0, '其他': 0 } };
    alarms.forEach(function (a) {
      var p = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
      if (p === 0) { c.pending++; c.pLv[lvOf(a)]++; }
      else if (p === 1) c.doing++;
      else c.done++;
      if (p < 2) { c.active++; c[lvOf(a)]++; }
      c.cat[catOf(a)]++;
      if (a.test) c.test++;
    });
    return c;
  }
  function sigCounts(alarms) {
    var r = { triggered: 0, muted: 0, other: 0, pushed: 0, pushNa: 0 };
    alarms.forEach(function (a) {
      if (a.siren === '已触发') r.triggered++;
      else if (a.siren === '已静音' || a.siren === '静音') r.muted++;
      else r.other++;
      if (a.push === '已推送') r.pushed++;
      else if (a.push === '未接入') r.pushNa++;
    });
    return r;
  }
  function lastNonNull(arr) {
    if (!arr) return null;
    for (var i = arr.length - 1; i >= 0; i--) {
      var v = num(arr[i]);
      if (v !== null) return v;
    }
    return null;
  }

  /* =========================================================
     1. 库区状态横幅
     ========================================================= */
  function renderBanner() {
    var el = byId('alBanner'); if (!el) return;
    var st = getState() || {};
    var alarms = getAlarms();
    var c = counts(alarms);
    var offline = !!st.real && !st.frame;
    var level = offline ? 'offline' : (c.pending > 0 ? 'alarm' : (c.doing > 0 ? 'warn' : 'ok'));
    var pre, word;
    if (offline) { pre = '实机'; word = '数据未接入'; }
    else {
      pre = st.real ? '实机' : '预冷中';
      word = c.pending > 0 ? '报警待处理' : (c.doing > 0 ? '报警处理中' : '无未闭环报警');
    }
    var b = currentBatch();
    var srcLabel = st.real ? '实机数据' : '演示数据';
    var srcTone = st.real ? 'ok' : 'sim';
    var btnTxt = c.pending > 0 ? ('查看未处理 · ' + c.pending) : '查看全部报警';
    var btnJump = c.pending > 0 ? '未处理' : '全部';

    el.setAttribute('data-level', level);
    el.innerHTML =
      '<span class="ov-banner-ico" aria-hidden="true">' + icon(level === 'ok' ? 'shield' : (level === 'offline' ? 'plug' : 'alert')) + '</span>' +
      '<div class="ov-banner-main">' +
        '<div class="ov-banner-line1">' +
          '<span class="ov-banner-pre">' + pre + '</span>' +
          '<strong class="ov-banner-title">' + word + '</strong>' +
          '<span class="ov-tag tone-' + srcTone + '">' + srcLabel + '</span>' +
          '<span class="ov-tag tone-cal">判定阈值·待标定</span>' +
        '</div>' +
        '<div class="ov-banner-meta">' +
          '未闭环 <b>' + c.active + '</b><i class="ov-dot-sep"></i>' +
          '待处理 <b>' + c.pending + '</b>' +
          '<span class="ov-chip tone-' + (c.pending > 0 ? 'bad' : 'ok') + '">' + (c.pending > 0 ? '需确认' : '无待办') + '</span>' +
          '<i class="ov-dot-sep"></i>处理中 <b>' + c.doing + '</b>' +
          '<i class="ov-dot-sep"></i>已闭环 <b>' + c.done + '</b>' +
          '<i class="ov-dot-sep"></i>当前批次 <b>' + esc(b.id) + '</b>' +
          '<i class="ov-dot-sep"></i>数据源 <b>' + esc(st.real ? '实机数据帧' : '模拟/演示数据') + '</b>' +
        '</div>' +
      '</div>' +
      '<div class="ov-banner-right">' +
        '<div class="ov-banner-time"><span class="ov-btk">最后更新</span><b class="ov-num">' + fmtTimeSafe(st.lastUpdate) + '</b><span class="ov-btd">' + fmtDateSafe(st.lastUpdate) + '</span></div>' +
        '<button type="button" class="ov-btn ov-btn-' + (c.pending > 0 ? 'primary' : 'ghost') + '" data-al-jump="' + btnJump + '">' + icon(c.pending > 0 ? 'bell' : 'check') + '<span>' + btnTxt + '</span></button>' +
      '</div>';
  }

  /* =========================================================
     2. 四个 KPI 标准指标卡
     ========================================================= */
  function kpiCard(o) {
    return '<article class="ov-kpi ' + (o.cls || '') + '"' + (o.attrs || '') + '>' +
      '<div class="ov-kpi-top">' +
        '<span class="ov-kpi-ico" aria-hidden="true">' + icon(o.icon) + '</span>' +
        '<span class="ov-kpi-label">' + esc(o.label) + '</span>' +
        (o.tag ? '<span class="ov-mini">' + esc(o.tag) + '</span>' : '') +
      '</div>' +
      '<div class="ov-kpi-val"><span class="ov-num">' + o.value + '</span>' + (o.unit ? '<span class="ov-kpi-unit">' + esc(o.unit) + '</span>' : '') + '</div>' +
      '<div class="ov-kpi-sub" title="' + esc(o.subTitle || '') + '">' + o.sub + '</div>' +
    '</article>';
  }
  function renderKpis() {
    var el = byId('alKpis'); if (!el) return;
    var st = getState() || {};
    var alarms = getAlarms();
    var c = counts(alarms);
    var rate = c.total ? (c.done / c.total * 100) : null;
    var pendingList = alarms.filter(function (a) { return a.proc === 0; });
    var doingList = alarms.filter(function (a) { return a.proc === 1; });

    var sub1, sub1T;
    if (c.pending > 0) {
      sub1 = '占未闭环 <b>' + c.active + '</b> 条 · 高 <b>' + c.pLv.high + '</b> · 警告 <b>' + c.pLv.warn + '</b> · 提示 <b>' + c.pLv.info + '</b> · 点击筛选未处理';
      sub1T = '待处理（未确认）' + c.pending + ' 条：' + pendingList.map(function (a) { return LV_WORD[lvOf(a)] + ' ' + a.type + ' ' + a.point + ' ' + valTxt(a); }).join('、') + ' · 点击卡片筛选「未处理」';
    } else {
      sub1 = '当前无待处理报警 · 共 <b>' + c.total + '</b> 条记录 · 点击筛选未处理';
      sub1T = '当前无待处理（未确认）报警；共 ' + c.total + ' 条报警记录。点击卡片筛选「未处理」。';
    }

    var sub2, sub2T;
    if (c.doing > 0) {
      var dtypes = [];
      doingList.forEach(function (a) { if (dtypes.indexOf(a.type) < 0) dtypes.push(a.type); });
      sub2 = '已确认未闭环 · ' + esc(dtypes.join(' / ')) + ' · 再次确认即闭环并静音';
      sub2T = '处理中（已确认一次）' + c.doing + ' 条：' + doingList.map(function (a) { return a.type + ' ' + a.point + ' ' + valTxt(a); }).join('、') + ' · 再次点击「确认处理」→ 已处理并静音';
    } else {
      sub2 = '当前无处理中报警 · 待处理确认后进入处理中';
      sub2T = '当前无处理中（已确认一次、未闭环）报警。';
    }

    var sub3, sub3T;
    if (c.total > 0) {
      sub3 = '闭环率 <b>' + rate.toFixed(1) + '%</b>（' + c.done + '/' + c.total + '）· 已静音 · 记录保留在报警记录表';
      sub3T = '已处理（闭环）' + c.done + ' 条，闭环率 ' + rate.toFixed(1) + '%（' + c.done + '/' + c.total + '）；闭环后声光标记为已静音，记录保留在「报警记录表」。';
    } else {
      sub3 = '闭环率 <b>—</b> · 暂无报警记录';
      sub3T = '暂无报警记录，闭环率不可计算（不以 0 代替）。';
    }

    var addon = st.real ? '板端 raw.alarms 上报' : ('演示种子' + (c.test ? ' + 测试注入 ' + c.test : ''));
    var sub4 = '超温 <b>' + c.cat['超温'] + '</b> · 气体 <b>' + c.cat['气体'] + '</b> · 设备 <b>' + c.cat['设备'] + '</b>' + (c.cat['其他'] ? ' · 其他 <b>' + c.cat['其他'] + '</b>' : '') + ' · ' + esc(addon) + ' · 点击查看全部';
    var sub4T = '报警总数 ' + c.total + ' 条：超温 ' + c.cat['超温'] + '、气体类（超限 / 氧气偏低 / 二氧化碳偏高）' + c.cat['气体'] + '、设备类（探头故障 / 断电 / 开门超时）' + c.cat['设备'] + (c.cat['其他'] ? '、其他 ' + c.cat['其他'] : '') + '；来源：' + addon + '。点击卡片筛选「全部」。';

    el.innerHTML =
      kpiCard({
        cls: 'al-kpi-pending ov-kpi-alarm' + (c.pending > 0 ? ' is-alarm' : '') + ' is-clickable', icon: 'alert', label: '待处理报警',
        tag: c.pending > 0 ? '优先处置' : '无待办', value: String(c.pending), unit: '条', sub: sub1, subTitle: sub1T,
        attrs: ' data-al-kpi="未处理" role="button" tabindex="0" aria-label="待处理报警 ' + c.pending + ' 条，点击筛选未处理"'
      }) +
      kpiCard({
        cls: 'al-kpi-doing', icon: 'clock', label: '处理中报警',
        tag: c.doing > 0 ? '跟进中' : '无处理中', value: String(c.doing), unit: '条', sub: sub2, subTitle: sub2T
      }) +
      kpiCard({
        cls: 'al-kpi-done', icon: 'check', label: '已闭环报警',
        tag: '已处理', value: String(c.done), unit: '条', sub: sub3, subTitle: sub3T
      }) +
      kpiCard({
        cls: 'al-kpi-total is-clickable', icon: 'bell', label: '报警总数',
        tag: st.real ? '实机' : '演示', value: String(c.total), unit: '条', sub: sub4, subTitle: sub4T,
        attrs: ' data-al-kpi="全部" role="button" tabindex="0" aria-label="报警总数 ' + c.total + ' 条，点击查看全部"'
      });
  }

  /* =========================================================
     3. 批次全过程追溯曲线（全库平均温度 / 氧气 / 二氧化碳）
       数据源：state.histData（旧 renderHistory 同源缓存）
     ========================================================= */
  function drawTrace(host, d) {
    var W = Math.max(280, Math.round(host.clientWidth || 0));
    var H = Math.max(120, Math.round(host.clientHeight || 0));
    var n = d.labels.length;
    var P = { l: 36, r: 14, t: 14, b: 22 };
    var iw = W - P.l - P.r, ih = H - P.t - P.b;
    if (iw < 80 || ih < 40) return;
    var YMAX = d.yMax;
    var X = function (i) { return P.l + (n <= 1 ? iw / 2 : iw * i / (n - 1)); };
    var Y = function (v) { return P.t + ih * (1 - climb(v, 0, YMAX) / YMAX); };
    var baseY = P.t + ih;
    var parts = [];
    var labels = [];

    /* 网格与左轴刻度 */
    d.ticks.forEach(function (tv) {
      var gy = Y(tv);
      parts.push('<line x1="' + P.l + '" y1="' + gy.toFixed(1) + '" x2="' + (W - P.r) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(15,30,51,.06)" stroke-width="1"/>');
      parts.push('<text x="' + (P.l - 7) + '" y="' + (gy + 3.4).toFixed(1) + '" text-anchor="end" class="ov-axis">' + tv + '</text>');
    });
    parts.push('<text x="' + (P.l - 7) + '" y="' + (P.t - 4) + '" text-anchor="end" class="ov-axis-t">' + esc(d.unit) + '</text>');

    /* O₂ 2%—5% 正常带（界面示意 · 待标定） */
    var bTop = Y(5), bBot = Y(2);
    var bh = Math.abs(bBot - bTop);
    parts.push('<rect x="' + P.l + '" y="' + Math.min(bTop, bBot).toFixed(1) + '" width="' + iw + '" height="' + bh.toFixed(1) + '" fill="#CDE9DD" opacity=".38"/>');
    if (bh >= 14 && ih >= 120) {
      /* 标签放在正常带内侧底部，避开带内温度 / CO₂ 曲线 */
      labels.push('<text x="' + (P.l + 6) + '" y="' + (Math.max(bTop, bBot) - 4).toFixed(1) + '" class="ov-band-t">O₂ 2%—5% 正常带（待标定）</text>');
    }

    /* CO₂ 5% 阈值线（中性灰蓝虚线，与 CO₂ 橙色数据线区分） */
    var yT = Y(5);
    parts.push('<line x1="' + P.l + '" y1="' + yT.toFixed(1) + '" x2="' + (W - P.r) + '" y2="' + yT.toFixed(1) + '" stroke="rgba(100,116,139,.78)" stroke-width="1" stroke-dasharray="5 4"/>');
    if (ih >= 120) {
      labels.push('<text x="' + (W - P.r - 4) + '" y="' + (yT - 3).toFixed(1) + '" text-anchor="end" class="al-thr-t">CO₂ 5% 阈值</text>');
    }

    function segsOf(vals) {
      var out = [], cur = [];
      for (var i = 0; i < vals.length; i++) {
        var v = num(vals[i]);
        if (v === null) { if (cur.length) { out.push(cur); cur = []; } }
        else cur.push(i);
      }
      if (cur.length) out.push(cur);
      return out;
    }
    function lineD(seg, vals) {
      return seg.map(function (i, k) { return (k ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(vals[i]).toFixed(1); }).join(' ');
    }
    function drawSeries(vals, color, width, dash) {
      segsOf(vals).forEach(function (seg) {
        parts.push('<path d="' + lineD(seg, vals) + '" fill="none" stroke="' + color + '" stroke-width="' + width + '"' +
          (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linejoin="round" stroke-linecap="round"/>');
        if (seg.length === 1) {
          parts.push('<circle cx="' + X(seg[0]).toFixed(1) + '" cy="' + Y(vals[seg[0]]).toFixed(1) + '" r="3" fill="#fff" stroke="' + color + '" stroke-width="2"/>');
        }
      });
      /* 末端标记 */
      for (var i = vals.length - 1; i >= 0; i--) {
        var v = num(vals[i]);
        if (v !== null) {
          parts.push('<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="3" fill="#fff" stroke="' + color + '" stroke-width="2"/>');
          break;
        }
      }
    }
    drawSeries(d.co2, '#E08A2E', 2, '2 3');
    drawSeries(d.o2, '#2F9E8F', 2.1, '5 3');
    drawSeries(d.tavg, '#D9534F', 2.4, '');

    if (labels.length) parts.push('<g class="al-thr-labels">' + labels.join('') + '</g>');

    /* 横轴时间标签 */
    var step = Math.max(1, Math.ceil(n / 7));
    for (var xi = 0; xi < n; xi += step) {
      var lb = d.labels[xi]; if (!lb) continue;
      var anchor = xi === 0 ? 'start' : (xi + step >= n ? 'end' : 'middle');
      parts.push('<text x="' + X(xi).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="' + anchor + '" class="ov-axis ov-axis-x">' + esc(lb) + '</text>');
    }
    if (n > 1 && (n - 1) % step !== 0) {
      parts.push('<text x="' + X(n - 1).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="end" class="ov-axis ov-axis-x">' + esc(d.labels[n - 1] || '') + '</text>');
    }

    host.innerHTML =
      '<svg class="ov-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(d.aria) + '">' +
        parts.join('') +
        '<g class="ov-hover"></g>' +
        '<line class="ov-cross" x1="0" y1="' + P.t + '" x2="0" y2="' + baseY + '" stroke="rgba(15,30,51,.28)" stroke-width="1" stroke-dasharray="3 3" style="display:none"/>' +
        '<rect class="ov-hit" x="' + P.l + '" y="' + P.t + '" width="' + iw + '" height="' + ih + '" fill="transparent"/>' +
      '</svg><div class="ov-tip" role="status"></div>';

    var svg = host.querySelector('svg');
    var tip = host.querySelector('.ov-tip');
    var hov = host.querySelector('.ov-hover');
    var cross = host.querySelector('.ov-cross');
    var hit = host.querySelector('.ov-hit');
    if (!svg || !tip || !hit) return;
    /* 阶段九：追溯曲线数据点拾取（点击常驻 / 键盘方向键 / Esc 取消）；范围由所选批次全过程 29 帧确定，不伪造额外范围接口 */
    var sig = (d.labels || []).length + '|' + (d.labels || []).join(',') + '|' + (d.aria || '');
    if (tracePickSig !== sig) { tracePick = -1; tracePickSig = sig; }
    var pickIdx = tracePick >= 0 && tracePick < n ? tracePick : -1;
    function paint(idx) {
      var x = X(idx);
      cross.setAttribute('x1', x.toFixed(1)); cross.setAttribute('x2', x.toFixed(1)); cross.style.display = '';
      var h = '';
      [['#D9534F', d.tavg], ['#2F9E8F', d.o2], ['#E08A2E', d.co2]].forEach(function (s) {
        var v = num(s[1][idx]);
        if (v !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="3.6" fill="#fff" stroke="' + s[0] + '" stroke-width="2"/>';
      });
      hov.innerHTML = h;
      var tv = num(d.tavg[idx]), ov = num(d.o2[idx]), cv = num(d.co2[idx]);
      tip.innerHTML = '<div class="ov-tip-t">' + esc(d.full[idx] || d.labels[idx] || '') + '</div>' +
        '<div class="ov-tip-r"><i style="background:#D9534F"></i><span>全库平均温度</span><b>' + (tv === null ? '—' : tv.toFixed(1) + ' ℃') + '</b></div>' +
        '<div class="ov-tip-r"><i style="background:#2F9E8F"></i><span>氧气 O₂</span><b>' + (ov === null ? '—' : ov.toFixed(2) + ' %') + '</b></div>' +
        '<div class="ov-tip-r"><i style="background:#E08A2E"></i><span>二氧化碳 CO₂</span><b>' + (cv === null ? '—' : cv.toFixed(2) + ' %') + '</b></div>' +
        (pickIdx >= 0 ? '<div class="ov-tip-pick">已拾取数据点 · 按 Esc 取消</div>' : '');
      tip.setAttribute('data-idx', String(idx));
      tip.style.display = 'block';
    }
    function place(e) {
      var hr = host.getBoundingClientRect();
      var tw = tip.offsetWidth || 164, th = tip.offsetHeight || 96;
      var tx = Math.min(hr.width - tw - 4, Math.max(4, e.clientX - hr.left + 14));
      var ty = Math.max(4, Math.min(hr.height - th - 4, e.clientY - hr.top - 12));
      tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
    }
    function hide() { if (pickIdx >= 0) return; tip.style.display = 'none'; cross.style.display = 'none'; hov.innerHTML = ''; }
    function setPick(idx) {
      if (idx < 0 || idx >= n) {
        tracePick = -1; pickIdx = -1;
        tip.classList.remove('is-pin'); host.classList.remove('is-picked'); hide(); return;
      }
      tracePick = idx; pickIdx = idx;
      paint(idx);
      tip.classList.add('is-pin'); host.classList.add('is-picked');
      tip.style.left = '6px'; tip.style.top = '6px';
    }
    function idxOf(e) {
      var rect = svg.getBoundingClientRect();
      if (!rect.width) return 0;
      var px = (e.clientX - rect.left) / rect.width * W;
      var i = Math.round((px - P.l) / iw * (n - 1));
      return Math.max(0, Math.min(n - 1, i));
    }
    function move(e) { if (pickIdx >= 0) return; paint(idxOf(e)); place(e); }
    hit.addEventListener('mousemove', move);
    hit.addEventListener('mouseleave', hide);
    hit.addEventListener('touchmove', function (e) { if (e.touches && e.touches[0]) move(e.touches[0]); }, { passive: true });
    hit.addEventListener('touchend', hide);
    hit.addEventListener('click', function (e) { var i = idxOf(e); setPick(i === pickIdx ? -1 : i); });
    host.setAttribute('tabindex', '0');
    host.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'Home' && k !== 'End' && k !== 'Escape') return;
      e.preventDefault();
      if (k === 'Escape') { setPick(-1); return; }
      var cur = pickIdx >= 0 ? pickIdx : (k === 'End' ? n - 1 : 0);
      if (k === 'Home') cur = 0; else if (k === 'End') cur = n - 1;
      else cur = Math.max(0, Math.min(n - 1, cur + (k === 'ArrowLeft' ? -1 : 1)));
      setPick(cur);
    });
    if (pickIdx >= 0) setPick(pickIdx);
    else { tip.classList.remove('is-pin'); host.classList.remove('is-picked'); }
  }

  function renderTrend() {
    var st = getState() || {};
    var real = !!st.real;
    var hd = getHistData();
    var sel = byId('selHistoryBatch');
    if (sel && st.historyBatch && sel.value !== st.historyBatch) sel.value = st.historyBatch;

    var hasHd = !!(hd && hd.labels && hd.labels.length && hd.tavg && hd.o2 && hd.co2);
    var hasAny = false;
    if (hasHd) {
      for (var i = 0; i < hd.labels.length; i++) {
        if (num(hd.tavg[i]) !== null || num(hd.o2[i]) !== null || num(hd.co2[i]) !== null) { hasAny = true; break; }
      }
    }
    var drawable = !!(hasHd && hasAny && (hd.live || !real));

    /* 图例 */
    var legend = byId('alLegend');
    if (legend) {
      legend.innerHTML =
        '<span class="ov-lg"><i class="ov-sw" style="background:#D9534F"></i>全库平均温度<em>℃ · 左轴</em></span>' +
        '<span class="ov-lg"><i class="ov-sw ov-sw-dash" style="border-color:#2F9E8F"></i>氧气 O₂<em>% · 左轴</em></span>' +
        '<span class="ov-lg"><i class="ov-sw ov-sw-dash" style="border-color:#E08A2E"></i>二氧化碳 CO₂<em>% · 左轴</em></span>' +
        '<span class="ov-lg"><i class="ov-sw-band" style="background:#D9F0E8;border-color:rgba(47,158,143,.35)"></i>O₂ 2%—5% 正常带<em>待标定</em></span>' +
        '<span class="ov-lg al-lg-thr"><i class="ov-sw" style="background:none;border-top:2px dashed #64748B;height:0"></i>阈值线<em>CO₂ 5%</em></span>';
    }
    /* 当前值（序列末端非空值） */
    var nowEl = byId('alNow');
    if (nowEl) {
      var lT = drawable ? lastNonNull(hd.tavg) : null, lO = drawable ? lastNonNull(hd.o2) : null, lC = drawable ? lastNonNull(hd.co2) : null;
      nowEl.innerHTML =
        '<span class="ov-now-item" title="全过程曲线末端：全库平均温度"><span class="ov-now-k">当前均温</span><b class="ov-num">' + (lT === null ? '—' : lT.toFixed(1)) + '</b><span class="ov-now-u">℃</span></span>' +
        '<span class="ov-now-item" title="全过程曲线末端：氧气 O₂ 均值"><span class="ov-now-k">当前 O₂</span><b class="ov-num">' + (lO === null ? '—' : lO.toFixed(2)) + '</b><span class="ov-now-u">%</span></span>' +
        '<span class="ov-now-item" title="全过程曲线末端：二氧化碳 CO₂ 均值"><span class="ov-now-k">当前 CO₂</span><b class="ov-num">' + (lC === null ? '—' : lC.toFixed(2)) + '</b><span class="ov-now-u">%</span></span>';
    }

    /* 说明行：先读旧 #histRange（同源），再说明口径 */
    var rangeTxt = '';
    var hr = byId('histRange'); if (hr) rangeTxt = (hr.textContent || '').replace(/\s+/g, ' ').trim();
    var note = byId('alTrendNote');
    if (note) {
      var bits = [];
      if (hasHd) bits.push(rangeTxt || ('批次 ' + hd.batchId + ' 起'));
      else bits.push('批次 ' + (st.historyBatch || '—'));
      if (!hasHd) bits.push('暂无追溯数据（等待批次渲染）');
      else if (real && !hd.live) bits.push(hd.batchId === st.batch ? '当前批次实机帧数不足，暂无可用的实机数据帧，不绘制演示曲线、不以 0 代替' : '该批次暂无实机数据帧（历史批次需板端存储支持），不绘制演示曲线、不以 0 代替');
      else if (!hasAny) bits.push('暂无可用的数据帧，不绘制曲线、不以 0 代替');
      else if (hd.live) bits.push(real ? '实机数据帧绘制（最近 ' + hd.n + ' 帧 × ' + hd.step + ' min，未覆盖时段留空）' : '演示数据帧绘制（当前批次模拟帧，非实测）');
      else bits.push('界面演示曲线（非实测批次记录）');
      bits.push('追溯口径：按入库批次查询全过程曲线（全库平均温度 / 氧气 / 二氧化碳）与报警记录；超限次数、运行时长与单位耗电为方案要求自动生成项，待加装计量模块后由实机数据生成，当前显示「—（未接计量）」或演示值');
      note.textContent = bits.join(' · ');
      note.title = note.textContent;
    }

    var host = byId('alTrendChart'); if (!host) return;
    if (!drawable) {
      var title, sub;
      if (!hasHd) { title = '暂无追溯数据'; sub = '等待批次追溯渲染完成（批次曲线 / 批次汇总 / 报警记录同源）。'; }
      else if (real && !hd.live) {
        if (hd.batchId === st.batch) { title = '暂无可用的实机数据帧（当前批次帧数不足）'; sub = '实机追溯需要至少 3 帧当前批次数据帧；当前不绘制演示曲线、不以 0 代替，随实机帧累积自动生成。'; }
        else { title = '该批次暂无实机数据帧'; sub = '历史批次全过程曲线需板端存储支持；当前仅可追溯当前批次实机帧序列，不绘制演示曲线、不以 0 代替。'; }
      } else { title = '暂无可用的温度 / 气体数据帧'; sub = '当前批次数据帧未包含读数；未覆盖时段留空，不绘制虚拟曲线、不以 0 代替。'; }
      host.innerHTML = '<div class="ov-empty"><span class="ov-empty-ico">' + icon('chart') + '</span><b>' + title + '</b><span>' + sub + '</span></div>';
      return;
    }

    var labels = hd.labels.slice();
    var fulls = (hd.fullLabels || hd.labels).slice();
    /* 纵轴上限按实际数据自适应（不改变数据本身）：读数较低时不被 0—24 压到底部；
       初始演示衰减曲线（O₂ 自 ~20.7% 下降）仍按 0—24 刻度呈现 */
    var maxV = 0;
    [hd.tavg, hd.o2, hd.co2].forEach(function (arr) {
      for (var i = 0; i < arr.length; i++) { var v = num(arr[i]); if (v !== null && v > maxV) maxV = v; }
    });
    var tStep = maxV <= 12 ? 2 : 4;
    var yMax = Math.max(8, Math.ceil(maxV * 1.08 / tStep) * tStep);
    var ticks = [];
    for (var tv = 0; tv <= yMax; tv += tStep) ticks.push(tv);
    drawTrace(host, {
      labels: labels, full: fulls,
      tavg: hd.tavg, o2: hd.o2, co2: hd.co2,
      yMax: yMax, ticks: ticks, unit: '%/℃',
      aria: '批次全过程追溯曲线：全库平均温度（℃）、氧气 O₂ 均值（%）与二氧化碳 CO₂ 均值（%），横轴为批次时间'
    });
  }

  /* =========================================================
     4. 设备运行状态（采集链路 / 报警源 / 声光与推送 / 声音通道）
     ========================================================= */
  function renderDevices() {
    var el = byId('alDevList'); if (!el) return;
    var st = getState() || {};
    var alarms = getAlarms();
    var c = counts(alarms);
    var sg = sigCounts(alarms);
    var on = soundOn();
    var frames = st.frameCount || 0;

    var linkSub = st.real
      ? ('实机数据帧 · 本会话 ' + frames + ' 帧 · 来源 ' + (st.source || 'hardware'))
      : ('模拟/演示数据源 · 本会话 ' + frames + ' 帧 · 未接入真实硬件');
    var srcSub = st.real
      ? ('板端 raw.alarms 上报 · 当前 ' + c.total + ' 条' + (c.test ? '（含测试注入 ' + c.test + ' 条）' : '') + ' · 未上报时为 0')
      : ('ALARM_SEED 演示种子 · 当前 ' + c.total + ' 条' + (c.test ? '（含测试注入 ' + c.test + ' 条）' : ''));
    var pushTxt = sg.pushNa > 0 ? ('未接入' + (sg.pushed ? ' / 已推送 ' + sg.pushed : '')) : ('已推送 ' + sg.pushed + ' 条');
    var sigSub = '声光已触发 ' + sg.triggered + ' 条 · 已静音 ' + sg.muted + ' 条' +
      (sg.other ? ' · 未接入 ' + sg.other + ' 条' : '') + ' · 推送 ' + pushTxt;
    var sigTone = sg.triggered > 0 ? 'warn' : (sg.other > 0 ? 'off' : 'ok');
    var sigChip = sg.triggered > 0 ? '声光已触发' : (sg.other > 0 ? '未接入' : '已静音');
    var sndSub = on
      ? '电脑模拟蜂鸣已开启（WebAudio 880/660 Hz）· 板端蜂鸣器未接入时由扬声器模拟'
      : '电脑模拟蜂鸣未开启 · 点击「开启声音」后新报警发声；板端蜂鸣器未接入';

    function row(tone, ic, name, sub, chip, chipTone) {
      return '<div class="ov-dev al-dev-row" data-tone="' + tone + '" title="' + esc(name + ' · ' + sub + ' · ' + chip) + '">' +
        '<span class="ov-dev-ico" aria-hidden="true">' + icon(ic) + '</span>' +
        '<span class="ov-dev-main"><span class="ov-dev-name">' + esc(name) + '</span><span class="ov-dev-sub">' + esc(sub) + '</span></span>' +
        '<span class="ov-dev-side"><span class="ov-chip tone-' + chipTone + '">' + esc(chip) + '</span></span>' +
      '</div>';
    }
    el.innerHTML =
      row(st.real ? 'ok' : 'sim', 'wifi', '采集链路 · 数据帧', linkSub, st.real ? '实机' : '演示', st.real ? 'ok' : 'sim') +
      row(st.real ? 'ok' : 'sim', 'bell', '报警源 · 事件输入', srcSub, st.real ? '实机' : '演示', st.real ? 'ok' : 'sim') +
      row(sigTone, 'alert', '声光与推送', sigSub, sigChip, sigTone) +
      row(on ? 'ok' : 'off', 'bolt', '蜂鸣器 · 声音通道', sndSub, on ? '已开启' : '未开启', on ? 'ok' : 'off');

    var tag = byId('alDevTag');
    if (tag) {
      tag.textContent = (st.real ? '实机' : '演示') + ' · 帧 ' + frames + ' · 声光触发 ' + sg.triggered + ' · 蜂鸣' + (on ? '已开' : '未开');
      tag.title = '采集链路：' + linkSub + '；报警源：' + srcSub + '；声光与推送：' + sigSub + '；声音通道：' + sndSub;
    }
    var note = byId('alDevNote');
    if (note) {
      note.textContent = '由当前数据帧与报警源推导：声光 / 推送为报警条目自带字段（' + (st.real ? '实机板端上报' : '演示种子') + '），蜂鸣器未接入时以电脑扬声器模拟；不虚构硬件在线状态。';
      note.title = note.textContent;
    }
  }

  /* =========================================================
     5. 实时报警与通知（最新报警日志 + 帧间变化）
     ========================================================= */
  function renderNotice() {
    var st = getState() || {};
    var alarms = getAlarms();
    var c = counts(alarms);
    var log = getAlarmLog();
    var ctl = byId('alNoticeCtl');
    if (ctl) {
      ctl.innerHTML = '<span class="ov-head-count" title="未闭环 ' + c.active + ' 条 · 报警日志 ' + log.length + ' 条（含演示种子 / 状态升级 / 测试注入）">未闭环 <b>' + c.active + '</b> · 日志 <b>' + log.length + '</b></span>';
    }
    var listEl = byId('alNoticeList');
    if (listEl) {
      var items = log.slice(0, 3);
      if (!items.length) {
        listEl.innerHTML = '<div class="ov-empty ov-empty-sm"><span class="ov-empty-ico">' + icon('inbox') + '</span><b>暂无报警日志</b><span>数据源未上报报警事件；点击「报警测试」可注入七类演示报警</span></div>';
      } else {
        listEl.innerHTML = items.map(function (a) {
          var lv = lvOf(a);
          var proc = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
          var val = valTxt(a);
          var title = (a.type || '—') + ' · ' + (a.point || '—') + ' · ' + val + ' · ' + (a.time || '—') + ' · ' + PROC_TXT[proc];
          return '<div class="al-notice-row" data-lv="' + lv + '" title="' + esc(title) + '">' +
            '<span class="ov-alarm-dot" aria-hidden="true"></span>' +
            '<span class="al-n-type">' + esc(a.type || '—') + '</span>' +
            '<span class="al-n-pt">' + esc(a.point || '—') + '</span>' +
            '<span class="al-n-val">' + esc(val) + '</span>' +
            '<span class="al-n-time">' + esc(a.time || '—') + '</span>' +
          '</div>';
        }).join('');
      }
    }
    /* 帧间变化：全部测点（新增/升级、恢复、状态变化），过滤仅读数漂移（from===to） */
    var ch = st.changes || null;
    var parts = [];
    if (ch) {
      var news = ch.new || [], cleared = ch.cleared || [], changed = ch.changed || [];
      news.forEach(function (x) { if (x) parts.push('新增/升级 ' + x.id + ' ' + x.from + '→' + x.to); });
      cleared.forEach(function (x) { if (x) parts.push('恢复 ' + x.id + ' ' + x.from + '→' + x.to); });
      changed.forEach(function (x) {
        if (!x || news.indexOf(x) >= 0 || cleared.indexOf(x) >= 0) return;
        if (x.from === x.to) return;
        parts.push(x.id + ' ' + x.from + '→' + x.to);
      });
    }
    var nEl = byId('alNotice');
    if (nEl) {
      /* 实机未接入 / 首帧到达（无上一帧可比）时不伪造帧间变化 */
      var noCmp = !!st.real && (!st.frame || !st.prevFrame);
      if (!ch || noCmp) nEl.innerHTML = '<span class="al-nt-k">较上一帧</span>暂无帧间变化记录';
      else if (!parts.length) nEl.innerHTML = '<span class="al-nt-k">较上一帧</span>无状态变化（读数在阈值内波动）';
      else {
        nEl.innerHTML = '<span class="al-nt-k">较上一帧 ' + parts.length + ' 处</span>' + esc(parts.join(' · '));
        nEl.title = '较上一帧 ' + parts.length + ' 处状态变化：' + parts.join(' · ');
      }
    }
  }

  /* =========================================================
     6. 报警中心（通栏 2 列报警行：筛选 / 确认处理）
     ========================================================= */
  function alarmRowHTML(a) {
    var lv = lvOf(a);
    var proc = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
    var val = valTxt(a);
    var dur = (a.dur === null || a.dur === undefined || a.dur === '') ? '—' : (a.dur + ' min');
    var time = a.time || '—';
    var snd = a.siren === '已触发' ? '已触发' : ((a.siren === '已静音' || a.siren === '静音') ? '已静音' : '未接入');
    var pt = String(a.point || '');
    var canLoc = /^(T-|G-|Z[1-5]$)/i.test(pt);
    var title = LV_WORD[lv] + ' · ' + a.type + ' · ' + a.point + ' · ' + val + ' · 持续 ' + dur + ' · ' + time +
      ' · 声光 ' + snd + ' · 推送 ' + (a.push || '—') + ' · ' + PROC_TXT[proc] + (a.test ? ' · 测试注入' : '') +
      (canLoc ? ' · 点击定位对应测点' : ' · 设备类报警，无对应测点');
    return '<div class="al-row' + (proc === 2 ? ' is-done' : '') + (canLoc ? ' is-locatable' : '') + '"' +
      (canLoc ? ' data-al-loc="' + esc(pt) + '" tabindex="0" role="button" aria-label="定位测点 ' + esc(pt) + ' 的报警"'
              : ' data-al-locdev="' + esc(pt) + '" tabindex="0" role="button" aria-label="设备类报警 ' + esc(pt) + '，无对应测点"') +
      ' data-lv="' + lv + '" data-proc="' + proc + '" title="' + esc(title) + '">' +
      '<span class="ov-alarm-dot" aria-hidden="true"></span>' +
      '<span class="al-r-type">' + esc(a.type) + '</span>' +
      '<span class="al-r-pt">' + esc(a.point) + '</span>' +
      '<span class="al-r-val">' + esc(val) + '</span>' +
      '<span class="al-r-dur">' + esc(dur) + '</span>' +
      '<span class="al-r-time">' + esc(time) + '</span>' +
      '<span class="ov-chip tone-' + PROC_TONE[proc] + ' al-r-proc">' + PROC_TXT[proc] + '</span>' +
      (proc < 2
        ? '<button type="button" class="ov-ack al-r-ack" data-al-ack="' + esc(String(a.id)) + '" title="' + (proc === 0 ? '确认处理：未处理 → 处理中' : '再次确认：处理中 → 已处理并静音') + '">确认处理</button>'
        : '<span class="al-r-done">已闭环</span>') +
    '</div>';
  }
  function renderAlarmCenter() {
    var st = getState() || {};
    var alarms = getAlarms();
    var f = st.alarmFilter || '全部';
    if (['全部', '未处理', '超温', '气体', '设备'].indexOf(f) < 0) f = '全部';
    var list = filterAlarms(alarms, f);
    var seg = byId('alFilterSeg');
    if (seg) {
      var bs = seg.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        var bf = bs[i].getAttribute('data-al-filter');
        var cnt = bf === '全部' ? alarms.length : filterAlarms(alarms, bf).length;
        bs[i].innerHTML = esc(bf) + '<b>' + cnt + '</b>';
        bs[i].classList.toggle('is-on', bf === f);
        bs[i].setAttribute('aria-pressed', bf === f ? 'true' : 'false');
      }
    }
    var cntEl = byId('alAlarmCount');
    if (cntEl) {
      cntEl.innerHTML = '显示 <b>' + list.length + '</b> / ' + alarms.length + ' 条' + (f !== '全部' ? ' · 筛选「' + esc(f) + '」' : '') + ' · ' + (st.real ? '实机报警源' : '演示种子');
      cntEl.title = '当前筛选「' + f + '」：' + list.length + ' 条 / 共 ' + alarms.length + ' 条；列表顺序与 state.alarms 一致（新注入在前），筛选口径沿用旧报警中心。';
    }
    var listEl = byId('alAlarmList');
    if (listEl) {
      if (!list.length) {
        listEl.innerHTML = '<div class="ov-empty ov-empty-sm al-empty"><span class="ov-empty-ico">' + icon('check') + '</span><b>当前筛选下无报警记录</b><span>' +
          (f === '全部' ? '数据源未上报报警事件；点击「报警测试」可注入七类演示报警' : '筛选「' + esc(f) + '」下共 0 条（共 ' + alarms.length + ' 条记录），切换「全部」查看') + '</span></div>';
      } else {
        listEl.innerHTML = list.map(alarmRowHTML).join('');
        /* 阶段九：按测点高亮（来自温度异常测点 / 路由 find 参数） */
        if (alFind) {
          var hits = listEl.querySelectorAll('.al-row[data-al-loc]');
          for (var q = 0; q < hits.length; q++) {
            if (hits[q].getAttribute('data-al-loc') === alFind) hits[q].classList.add('is-loc');
          }
        }
      }
    }
    var note = byId('alAlarmNote');
    if (note) {
      note.textContent = '筛选口径：未处理=待处理（未确认）；超温=超温；气体=超限 / 氧气偏低 / 二氧化碳偏高；设备=探头故障 / 断电 / 开门超时。点击「确认处理」未处理→处理中→已处理并静音（状态写入 ackMap，与旧报警中心 / 导航徽标同步）；未配置乙烯时含「乙烯」的数值改按换气周期替代判定。' + (st.real ? '当前为实机报警源（板端 raw.alarms）。' : '当前为演示种子数据（非实测报警）。');
      note.title = note.textContent;
    }
  }

  /* =========================================================
     7. 整行表页签：报警记录表 / 批次汇总 / 门槛与分档
     ========================================================= */
  var tableTab = 'log';
  /* 阶段九：报警中心按测点定位的高亮目标（只影响 DOM 类，不改业务数据） */
  var alFind = '', findTimer = 0;
  /* 阶段九：报警记录筛选条件（仅作用于本会话已缓存的最近 6 条报警日志；默认值 = 旧口径） */
  function logFilterDefault() { return { type: '', proc: '', from: '', to: '', kw: '', active: false }; }
  var logFilter = logFilterDefault();
  var logFilterOpen = false;
  function hmMin(s) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(s || ''));
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }
  function readLogFilter() {
    var box = byId('alLogFilter'); if (!box) return;
    function val(k) { var el = box.querySelector('[data-al-hf="' + k + '"]'); return el ? String(el.value || '').trim() : ''; }
    var f = { type: val('type'), proc: val('proc'), from: val('from'), to: val('to'), kw: val('kw'), active: false };
    f.active = !!(f.type || f.proc || f.from || f.to || f.kw);
    logFilter = f;
    schedule();
  }
  function resetLogFilter() {
    logFilter = logFilterDefault();
    var box = byId('alLogFilter');
    if (box) { var es = box.querySelectorAll('[data-al-hf]'); for (var i = 0; i < es.length; i++) es[i].value = ''; }
    schedule();
  }
  var TABS = {
    log: { title: '报警记录表', en: 'ALARM LOG' },
    sum: { title: '批次汇总', en: 'BATCH SUMMARY' },
    rules: { title: '门槛与分档', en: 'GATES & STATUS' }
  };
  /* 阶段九：报警日志筛选（同源 hd.alarms / state.alarmLog，仅条件匹配，不生成新记录） */
  function logFilteredRows(hd) {
    var base = hd && hd.alarms ? hd.alarms.slice() : getAlarmLog().slice(0, 6).map(function (a) {
      return { time: a.time, type: a.type, point: a.point, value: a.value, proc: a.proc };
    });
    if (!logFilter.active) return base;
    return base.filter(function (a) {
      var proc = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
      if (logFilter.proc && PROC_TXT[proc] !== logFilter.proc) return false;
      var typ = String(a.type || '');
      if (logFilter.type) {
        if (logFilter.type === '气体' && !(/氧气|二氧化碳|乙烯|超限/.test(typ))) return false;
        else if (logFilter.type === '设备' && !(/探头故障|断电|开门超时/.test(typ))) return false;
        else if (logFilter.type === '超温' && !(/超温|低温|温度/.test(typ))) return false;
        else if (logFilter.type === '其他' && (/氧气|二氧化碳|乙烯|超限|探头故障|断电|开门超时|超温|低温|温度/.test(typ))) return false;
      }
      var mm = hmMin(a.time);
      if (logFilter.from && (mm === null || mm < hmMin(logFilter.from))) return false;
      if (logFilter.to && (mm === null || mm > hmMin(logFilter.to))) return false;
      if (logFilter.kw) {
        var hay = [a.time, a.type, a.point, a.value, PROC_TXT[proc]].join(' ').toLowerCase();
        if (hay.indexOf(logFilter.kw.toLowerCase()) < 0) return false;
      }
      return true;
    });
  }

  function renderTable() {
    var st = getState() || {};
    var hd = getHistData();
    if (!TABS[tableTab]) tableTab = 'log';
    var tabsEl = byId('alTableTabs');
    if (tabsEl) {
      var bs = tabsEl.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-al-tab') === tableTab;
        bs[i].classList.toggle('is-on', on);
        bs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      }
    }
    var title = byId('alTableTitle'), en = byId('alTableEn');
    if (title) title.textContent = TABS[tableTab].title;
    if (en) en.textContent = TABS[tableTab].en;
    var panels = doc.querySelectorAll('#alTableBody .al-panel');
    for (var p = 0; p < panels.length; p++) {
      panels[p].classList.toggle('is-on', panels[p].getAttribute('data-al-panel') === tableTab);
    }
    var tag = byId('alTableTag');
    if (tag) {
      tag.className = 'ov-tag ' + (st.real ? 'tone-ok' : 'tone-sim');
      tag.textContent = tableTab === 'log'
        ? ((st.real ? '实机日志' : '演示日志') + (logFilter.active ? ' · 筛选 ' + logFilteredRows(hd).length + ' 条' : ' · 最近 6 条'))
        : (tableTab === 'sum' ? (st.real ? '实机 · 计量未接入' : '演示值 · 非实测') : '待试点标定');
      tag.title = tableTab === 'log'
        ? ((logFilter.active ? '按类型 / 处理状态 / 时段 / 关键字筛选本会话已缓存的报警日志；' : '') +
          '报警记录表取本会话最近 6 条报警日志（state.alarmLog / state.histData.alarms），含演示种子、状态升级与测试注入记录；筛选仅做前端条件匹配，不新增或修改记录。')
        : (tableTab === 'sum' ? '批次汇总同源于旧追溯卡：入库量为方案设定 / 演示值；超限次数、运行时长与单位耗电为方案要求自动生成项，实机待加装计量模块后生成。'
          : '越限持续时间门槛与状态分档阈值均须在试点阶段标定；此处为方案口径占位。');
    }
    var lf = byId('alLogFilter');
    if (lf) { lf.hidden = tableTab !== 'log' || !logFilterOpen; lf.setAttribute('data-active', logFilter.active ? '1' : '0'); }
    var lft = byId('alLogFilterToggle');
    if (lft) {
      lft.hidden = tableTab !== 'log';
      lft.classList.toggle('is-on', !!logFilterOpen);
      lft.setAttribute('aria-expanded', logFilterOpen ? 'true' : 'false');
    }

    if (tableTab === 'log') {
      var rows = logFilteredRows(hd);
      var body = byId('alLogBody');
      if (body) {
        if (!rows.length) {
          body.innerHTML = logFilter.active
            ? '<tr><td class="al-td-empty" colspan="5">当前筛选条件下无匹配报警记录（仅筛选本会话已缓存日志，不补造记录）</td></tr>'
            : '<tr><td class="al-td-empty" colspan="5">暂无报警记录（数据源未上报报警事件，可点击「报警测试」注入演示报警）</td></tr>';
        } else {
          body.innerHTML = rows.map(function (a) {
            var proc = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
            return '<tr>' +
              '<td class="al-mono">' + esc(a.time || '—') + '</td>' +
              '<td>' + esc(a.type || '—') + '</td>' +
              '<td class="al-mono">' + esc(a.point || '—') + '</td>' +
              '<td class="al-mono al-log-val">' + esc(a.value === null || a.value === undefined ? '—' : a.value) + '</td>' +
              '<td><span class="ov-chip tone-' + PROC_TONE[proc] + '">' + PROC_TXT[proc] + '</span></td>' +
            '</tr>';
          }).join('');
        }
      }
      if (lf) {
        var res = lf.querySelector('.ov-hf-res');
        if (res) res.textContent = logFilter.active
          ? ('筛选已启用 · ' + rows.length + ' 条 · 仅前端匹配已缓存日志 · ' + (st.real ? '实机日志' : '演示日志'))
          : ('最近 6 条 · ' + (st.real ? '实机日志' : '演示日志') + ' · 按时间倒序');
      }
    } else if (tableTab === 'sum') {
      var sumEl = byId('alSum');
      if (sumEl) {
        if (!hd || !hd.sum || !hd.sum.length) {
          sumEl.innerHTML = '<div class="ov-empty ov-empty-sm al-empty"><span class="ov-empty-ico">' + icon('inbox') + '</span><b>暂无批次汇总</b><span>等待批次追溯渲染完成（批次汇总与追溯曲线同源）。</span></div>';
        } else {
          sumEl.innerHTML = hd.sum.map(function (x, i) {
            return '<div class="al-sumcell' + (i === 0 ? ' is-batch' : '') + '" title="' + esc(x[0] + '：' + x[1]) + '">' +
              '<div class="al-sum-k">' + esc(x[0]) + '</div>' +
              '<div class="al-sum-v">' + esc(x[1]) + '</div>' +
            '</div>';
          }).join('');
        }
      }
      var sNote = byId('alSumNote');
      if (sNote) {
        var b = currentBatch();
        sNote.textContent = (hd ? ('当前批次 ' + hd.batchId + ' · ' + (hd.chamber || b.chamber || '—') + ' · ' + (hd.variety || b.variety || '—') + ' · 入库 ' + (hd.tons != null ? Number(hd.tons).toFixed(1) + ' t' : '—') + ' · ') : '') +
          '入库量为方案设定 / 演示值；超限次数、运行时长与单位耗电为方案要求自动生成项，实机模式待加装计量模块后由实机数据生成，当前显示「—（未接计量）」；演示模式为界面演示值（非实测）。';
        sNote.title = sNote.textContent;
      }
    }
    /* rules 页签：由旧 renderGate / renderStatusLegend 写入已迁移的 #gateBox / #statusLegend / #legendNote，无需重建 */
  }

  /* =========================================================
     交互：确认处理、筛选、页签、重置、跳转聚焦
     ========================================================= */
  function ackAlarm(id) {
    var st = getState(); if (!st) return;
    var a = (st.alarms || []).filter(function (x) { return x && String(x.id) === String(id); })[0];
    if (!a) return;
    a.proc = a.proc === 0 ? 1 : 2;
    if (a.proc === 2) a.siren = '静音';
    if (!st.ackMap) st.ackMap = {};
    st.ackMap[String(id)] = a.proc;
    try { if (typeof window.renderAlarms === 'function') window.renderAlarms(); } catch (e) {}
    try { if (typeof window.renderKPI === 'function') window.renderKPI(); } catch (e) {}
    schedule();
  }
  /* 阶段九：路由参数（filter / find）→ 筛选并高亮测点对应报警行；#/alarm 无参数时行为不变 */
  function applyParams(params) {
    params = params || {};
    var st = getState(); if (!st) return;
    alFind = '';
    if (params.find) {
      alFind = String(params.find).toUpperCase();
      st.alarmFilter = '全部';
    } else if (params.filter && ['全部', '未处理', '超温', '气体', '设备'].indexOf(params.filter) >= 0) {
      st.alarmFilter = params.filter;
    }
    try { if (typeof window.renderAlarms === 'function') window.renderAlarms(); } catch (e) {}
    schedule();
    clearTimeout(findTimer);
    if (alFind) {
      findTimer = setTimeout(function () {
        var sel = '.al-row[data-al-loc="' + alFind + '"]';
        var el = null;
        try { el = doc.querySelector(sel); } catch (e) {}
        if (!el) {
          try { if (V2.setDataToast) V2.setDataToast('报警中心暂无测点 ' + alFind + ' 对应的报警记录（不生成演示记录）', 'info'); } catch (e) {}
          return;
        }
        el.classList.add('is-loc');
        try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
        focusCard('alAlarmCard');
        try { if (V2.setDataToast) V2.setDataToast('已定位报警中心中测点 ' + alFind + ' 的报警记录', 'ok'); } catch (e) {}
      }, 380);
    }
  }
  function setFilter(f) {
    var st = getState(); if (!st || !f) return;
    st.alarmFilter = f;
    alFind = '';
    try { if (typeof window.renderAlarms === 'function') window.renderAlarms(); } catch (e) {}
    schedule();
  }
  function focusCard(id) {
    var card = byId(id); if (!card) return;
    card.classList.remove('v2-focus');
    void card.offsetWidth;
    card.classList.add('v2-focus');
    clearTimeout(focusCardT);
    focusCardT = setTimeout(function () { card.classList.remove('v2-focus'); }, 1500);
  }
  var focusCardT = 0;
  function setTab(t) {
    if (!TABS[t] || tableTab === t) { schedule(); return; }
    tableTab = t;
    schedule();
  }
  function resetAll() {
    var st = getState(); if (!st) return;
    st.alarmFilter = '全部';
    st.historyBatch = (getBatchList()[0] && getBatchList()[0].id) || st.historyBatch;
    tableTab = 'log';
    alFind = '';
    logFilter = logFilterDefault();
    logFilterOpen = false;
    var bx = byId('alLogFilter');
    if (bx) { var es = bx.querySelectorAll('[data-al-hf]'); for (var q = 0; q < es.length; q++) es[q].value = ''; }
    var sel = byId('selHistoryBatch'); if (sel) sel.value = st.historyBatch;
    try { if (typeof window.renderHistory === 'function') window.renderHistory(); } catch (e) {}
    try { if (typeof window.renderAlarms === 'function') window.renderAlarms(); } catch (e) {}
    schedule();
  }
  function onPageClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var ack = t.closest('[data-al-ack]');
    if (ack) { e.preventDefault(); ackAlarm(ack.getAttribute('data-al-ack')); return; }
    /* 阶段九：报警记录筛选查询 / 重置（仅作用于本会话已缓存日志） */
    if (t.closest('[data-al-hq]')) { e.preventDefault(); readLogFilter(); return; }
    if (t.closest('[data-al-hr]')) { e.preventDefault(); resetLogFilter(); return; }
    if (t.closest('#alLogFilterToggle')) { e.preventDefault(); logFilterOpen = !logFilterOpen; schedule(); return; }
    /* 阶段九：点击报警行 → 定位对应测点（T-* 温度页 / G-* 气体页；设备类提示并高亮设备卡） */
    var loc = t.closest('[data-al-loc]');
    if (loc) {
      e.preventDefault();
      var pt = loc.getAttribute('data-al-loc');
      var ok = false;
      try { if (V2.locatePoint) ok = V2.locatePoint(pt); } catch (err) {}
      if (!ok) focusCard('alDevCard');
      return;
    }
    /* 设备类报警：真实标注「无对应测点」，仅高亮设备状态卡，不伪造定位成功 */
    var dev = t.closest('[data-al-locdev]');
    if (dev) {
      e.preventDefault();
      focusCard('alDevCard');
      try { if (V2.setDataToast) V2.setDataToast('该报警为设备类（' + dev.getAttribute('data-al-locdev') + '），无对应测点；已高亮设备状态卡', 'info'); } catch (err) {}
      return;
    }
    var fb = t.closest('[data-al-filter]');
    if (fb) { e.preventDefault(); setFilter(fb.getAttribute('data-al-filter')); return; }
    var jump = t.closest('[data-al-jump]');
    if (jump) { e.preventDefault(); setFilter(jump.getAttribute('data-al-jump')); focusCard('alAlarmCard'); return; }
    var kp = t.closest('[data-al-kpi]');
    if (kp) { e.preventDefault(); setFilter(kp.getAttribute('data-al-kpi')); focusCard('alAlarmCard'); return; }
    var tb = t.closest('[data-al-tab]');
    if (tb) { e.preventDefault(); setTab(tb.getAttribute('data-al-tab')); return; }
    var rst = t.closest('#alReset');
    if (rst) { e.preventDefault(); resetAll(); return; }
  }
  function onPageKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-al-kpi][role="button"]')) {
      e.preventDefault();
      setFilter(t.getAttribute('data-al-kpi'));
      focusCard('alAlarmCard');
      return;
    }
    if (t.matches('.al-row[data-al-loc]')) {
      e.preventDefault();
      var pt2 = t.getAttribute('data-al-loc');
      var ok2 = false;
      try { if (V2.locatePoint) ok2 = V2.locatePoint(pt2); } catch (err) {}
      if (!ok2) focusCard('alDevCard');
    }
  }

  /* =========================================================
     渲染调度：合并同帧多次调用；仅在报警与历史页激活时绘制
     ========================================================= */
  var mounted = false, dirty = false, rafId = 0, timId = 0, rzT = 0;

  function flush() {
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
    if (timId) { clearTimeout(timId); timId = 0; }
    if (!dirty) return;
    var page = doc.querySelector('.v2-page[data-page="alarm"]');
    if (!page) return;
    if (!page.classList.contains('is-active')) return;
    dirty = false;
    try {
      var st = getState() || {};
      /* 旧下拉 / 旧按钮与状态同步 */
      var sel = byId('selHistoryBatch');
      if (sel && st.historyBatch && sel.value !== st.historyBatch) sel.value = st.historyBatch;
      renderBanner();
      renderKpis();
      renderTrend();
      renderDevices();
      renderNotice();
      renderAlarmCenter();
      renderTable();
    } catch (err) {
      if (window.console && console.error) console.error('[V2 alarm]', err);
    }
  }
  function schedule() {
    dirty = true;
    if (!rafId) {
      try { rafId = requestAnimationFrame(flush); } catch (e) { rafId = 0; }
    }
    if (!timId) timId = setTimeout(flush, 90);
  }

  function wrapFns() {
    ['renderAll', 'renderCharts', 'renderKPI', 'renderAlarms', 'renderHistory', 'renderGate', 'renderStatusLegend', 'renderSoundState'].forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__alWrapped) return;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        schedule();
        return r;
      };
      wrapped.__alWrapped = true;
      window[name] = wrapped;
    });
  }

  function mount() {
    if (mounted) return;
    var page = doc.querySelector('.v2-page[data-page="alarm"]');
    if (!page) return;
    mounted = true;

    /* 1) 原批次下拉、查询按钮移入新趋势卡头（沿用原 ID 与原 change / click 监听） */
    var ctl = byId('alTrendCtl');
    var rst = byId('alReset');
    var sel = byId('selHistoryBatch');
    if (ctl && sel && !ctl.contains(sel)) {
      sel.classList.add('al-sel');
      sel.setAttribute('title', '追溯批次（按入库批次查询全过程曲线 / 批次汇总 / 报警记录）');
      if (rst && rst.parentNode === ctl) ctl.insertBefore(sel, rst); else ctl.appendChild(sel);
    }
    var qBtn = byId('btnHistoryQuery');
    if (ctl && qBtn && !ctl.contains(qBtn)) {
      qBtn.className = 'ov-btn ov-btn-ghost al-query';
      qBtn.setAttribute('title', '查询全过程记录（重建批次曲线 / 批次汇总 / 报警记录）');
      if (rst && rst.parentNode === ctl) ctl.insertBefore(qBtn, rst); else ctl.appendChild(qBtn);
    }

    /* 2) 声音按钮与声音状态移入设备卡（沿用原 ID 与原 click 监听） */
    var bar = byId('alSoundBar');
    if (bar) {
      ['btnSound', 'btnSoundTest', 'btnAlarmTest'].forEach(function (id) {
        var b = byId(id);
        if (b && !bar.contains(b)) {
          b.classList.add('al-sbtn');
          bar.appendChild(b);
        }
      });
      var sst = byId('soundState');
      if (sst && !bar.contains(sst)) bar.appendChild(sst);
    }

    /* 3) 旧门槛 / 分档节点移入「门槛与分档」页签（沿用旧 renderGate / renderStatusLegend 输出） */
    var gateHost = byId('alGateHost'), statusHost = byId('alStatusHost');
    var gate = byId('gateBox'), legend = byId('statusLegend'), lnote = byId('legendNote');
    if (gateHost && gate && !gateHost.contains(gate)) gateHost.appendChild(gate);
    if (statusHost && legend && !statusHost.contains(legend)) statusHost.appendChild(legend);
    if (statusHost && lnote && !statusHost.contains(lnote)) statusHost.appendChild(lnote);

    /* 4) 旧 #historyCard 聚焦（来自温度页「批次追溯」/ 旧菜单 alarm:historyCard）时，同步高亮新趋势卡 */
    var hc = byId('historyCard'), trend = byId('alTrendCard');
    if (hc && trend && window.MutationObserver) {
      var mo = new MutationObserver(function () {
        if (hc.classList.contains('v2-focus')) {
          trend.classList.remove('v2-focus');
          void trend.offsetWidth;
          trend.classList.add('v2-focus');
          clearTimeout(focusCardT);
          focusCardT = setTimeout(function () { trend.classList.remove('v2-focus'); }, 1600);
        }
      });
      mo.observe(hc, { attributes: true, attributeFilter: ['class'] });
    }

    /* 阶段九：报警记录筛选行（默认折叠，由表头「筛选」按钮展开；口径为本会话已缓存日志） */
    var actl = byId('alTableCtl');
    if (actl && !byId('alLogFilterToggle')) {
      var aft = doc.createElement('button');
      aft.type = 'button';
      aft.className = 'ov-hf-toggle';
      aft.id = 'alLogFilterToggle';
      aft.textContent = '筛选';
      aft.title = '展开 / 收起报警记录筛选条件（类型 · 处理状态 · 时段 · 关键字）';
      aft.setAttribute('aria-expanded', 'false');
      actl.appendChild(aft);
    }
    var logPanel = doc.querySelector('.al-panel[data-al-panel="log"]');
    var logScroll = byId('alLogScroll');
    if (logPanel && logScroll && !byId('alLogFilter')) {
      var lf = doc.createElement('div');
      lf.className = 'ov-hist-filter';
      lf.id = 'alLogFilter';
      lf.setAttribute('data-active', '0');
      lf.hidden = true;
      lf.innerHTML =
        '<span class="ov-hf-k">筛选</span>' +
        '<select class="ov-hf-sel" data-al-hf="type" aria-label="按类型筛选"><option value="">全部类型</option><option>超温</option><option>气体</option><option>设备</option><option>其他</option></select>' +
        '<select class="ov-hf-sel" data-al-hf="proc" aria-label="按处理状态筛选"><option value="">全部状态</option><option>未处理</option><option>处理中</option><option>已处理</option></select>' +
        '<input class="ov-hf-time" type="time" data-al-hf="from" aria-label="起始时刻" title="起始时刻（HH:MM）"/>' +
        '<input class="ov-hf-time" type="time" data-al-hf="to" aria-label="结束时刻" title="结束时刻（HH:MM）"/>' +
        '<input class="ov-hf-kw" type="text" data-al-hf="kw" placeholder="时间/类型/测点/数值" aria-label="关键字"/>' +
        '<button type="button" class="ov-hf-btn is-primary" data-al-hq title="按当前条件筛选本会话已缓存的报警日志">查询</button>' +
        '<button type="button" class="ov-hf-btn" data-al-hr title="清除筛选，恢复最近 6 条口径">重置</button>' +
        '<span class="ov-hf-res">最近 6 条 · 演示日志 · 按时间倒序</span>';
      logPanel.insertBefore(lf, logScroll);
    }

    page.addEventListener('click', onPageClick);
    page.addEventListener('keydown', onPageKey);
    page.addEventListener('change', function (e) {
      if (e.target && e.target.matches && e.target.matches('[data-al-hf]')) readLogFilter();
    });
    wrapFns();

    window.addEventListener('hashchange', function () { schedule(); setTimeout(flush, 120); });
    window.addEventListener('resize', function () {
      clearTimeout(rzT);
      rzT = setTimeout(function () { dirty = true; flush(); }, 150);
    });
    schedule();
  }

  var origInit = V2.init;
  V2.init = function () {
    var r = origInit.apply(this, arguments);
    try { mount(); } catch (e) { if (window.console && console.error) console.error('[V2 alarm] mount', e); }
    return r;
  };
  V2.alarm = {
    refresh: function () { dirty = true; flush(); },
    setFilter: setFilter,
    setTab: setTab,
    applyParams: applyParams
  };
})();
