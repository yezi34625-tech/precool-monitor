/* =========================================================
   智慧冷链监控平台 V2 · 气体与 VOC 监测页（阶段六）
   - 库区状态横幅 / 4 个 KPI 标准指标卡 / 气体浓度综合趋势
   - 设备运行状态 / 实时报警与通知
   - 浓度实时监测（O₂ 小仪表盘）/ 多测点对比（条形图）/ VOC 指标
   - 测点明细表 / 气体历史记录（整行页签）
   - 数据全部来自现有 state / allPointRows / POINTS / GAS_ZONE /
     gasSeries / rangeCfg / pointStatuses / frameSlice / SEVERITY 等
     既有数据层，只读复用，不虚构、不补 0；空值显示「— / 未接入」，
     VOC 在 raw.voc 有效时显示数值（演示模式为贴近实机的 21VOC 模拟基线，实机缺项时为「模拟补位」）
   - 旧 #gasCard / #vocCard 保留 DOM 但隐藏（旧渲染函数继续写入）；
     原乙烯配置下拉 #selEthylene 移入新趋势卡头，沿用原 ID 与 change 监听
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
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function avg(arr) {
    if (!arr.length) return null;
    var s = 0;
    for (var i = 0; i < arr.length; i++) s += arr[i];
    return s / arr.length;
  }
  function toDate(d) {
    if (d instanceof Date && !isNaN(d.getTime())) return d;
    var x = d ? new Date(d) : new Date();
    return isNaN(x.getTime()) ? new Date() : x;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTimeSafe(d) {
    d = toDate(d);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  function fmtDateSafe(d) {
    d = toDate(d);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function climb(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  /* ---------- 内联线性图标（与总览 / 温度 / 能耗页同一套） ---------- */
  var ICON = {
    shield: '<path d="M12 3 4.5 6.2v5.2c0 4.4 3.1 7.4 7.5 8.8 4.4-1.4 7.5-4.4 7.5-8.8V6.2L12 3z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.4"/>',
    alert: '<path d="M12 3.5 2.8 19.5h18.4L12 3.5z" stroke-linejoin="round"/><path d="M12 9.5v4.5M12 17h.01"/>',
    plug: '<path d="M9 3.5v4M15 3.5v4M7 7.5h10v3.2a5 5 0 0 1-10 0V7.5z"/><path d="M12 15.7v4.8"/>',
    layers: '<path d="M12 3.5 3.5 8 12 12.5 20.5 8 12 3.5z"/><path d="m3.5 12.2 8.5 4.4 8.5-4.4"/><path d="m3.5 16.2 8.5 4.4 8.5-4.4"/>',
    bolt: '<path d="M13 2.8 5.5 13h5l-1 8.2L18 10h-5l0-7.2z" stroke-linejoin="round"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
    wind: '<path d="M4 8.5h9a2.5 2.5 0 1 0-2.5-2.5"/><path d="M4 12.5h13a2.5 2.5 0 1 1-2.5 2.5"/><path d="M4 16.5h6"/>',
    cloud: '<path d="M7 18.5h10a3.8 3.8 0 0 0 .6-7.55A5.6 5.6 0 0 0 6.6 9.6 4.5 4.5 0 0 0 7 18.5z"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-12 14"/><path d="M5 19c3-5 6-7 9-8"/>',
    wifi: '<path d="M3.5 9.5a13 13 0 0 1 17 0"/><path d="M6.5 13a8.2 8.2 0 0 1 11 0"/><path d="M9.5 16.4a3.6 3.6 0 0 1 5 0"/><circle cx="12" cy="19.4" r="1"/>',
    arrow: '<path d="M5 12h13"/><path d="m13 6.5 5.5 5.5-5.5 5.5"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>',
    chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 14 3.5-4 3 2.2L18 7"/>',
    compare: '<path d="M4 6h10M4 12h16M4 18h7"/><circle cx="18" cy="6" r="1.6"/><circle cx="14" cy="18" r="1.6"/>',
    gauge: '<path d="M3 17a9 9 0 1 1 18 0"/><path d="m12 14 4.5-4.5"/><circle cx="12" cy="14" r="1.4"/>',
    table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9 9.5v10M15 9.5v10"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[name] || ICON.shield) + '</svg>';
  }

  /* ---------- 既有数据层访问（只读） ---------- */
  function getState() { try { return state; } catch (e) { return null; } }
  function getRows() { try { return allPointRows() || []; } catch (e) { return []; } }
  function getPoints() { try { return POINTS || []; } catch (e) { return []; } }
  function getBatchList() { try { return BATCHES || []; } catch (e) { return []; } }
  function gasZone() {
    try { return zoneById('Z6') || GAS_ZONE || { id: 'Z6', code: 'GA', name: '气体监测区', desc: '' }; }
    catch (e) { return { id: 'Z6', code: 'GA', name: '气体监测区', desc: '' }; }
  }
  function ventDemo() { try { return (typeof VENT_DEMO === 'number') ? VENT_DEMO : 45; } catch (e) { return 45; } }
  function rangeSel() { var st = getState(); return (st && st.range) || '6h'; }
  function isEth() { var st = getState(); return !st || st.ethylene !== false; }
  function getRangeCfg() { try { return rangeCfg(); } catch (e) { return { n: 25, step: 15, label: '近 6 小时' }; } }
  function getTimes(cfg) { try { return seriesTimes(cfg) || []; } catch (e) { return []; } }
  function getFrameSlice(cfg) { try { return frameSlice(cfg) || []; } catch (e) { return []; } }
  function getSeries(cfg) {
    try { return gasSeries(cfg) || { o2: [], co2: [], c2h4: [], vent: [] }; }
    catch (e) { return { o2: [], co2: [], c2h4: [], vent: [] }; }
  }
  function durationOf(p, st) {
    var s = getState() || {};
    if (s.real) return null; /* 实机越限时长待接入/标定，不用演示随机值冒充 */
    try { return (typeof durationFor === 'function') ? durationFor(p, st) : 0; } catch (e) { return 0; }
  }
  function updatedOf(p) {
    try { return (typeof updatedFor === 'function') ? updatedFor(p) : fmtTimeSafe(getState().lastUpdate); } catch (e) { return '—'; }
  }
  function gasPoints() { return getPoints().filter(function (p) { return p.kind === 'gas'; }); }
  function gasRows() { return getRows().filter(function (r) { return r.p && r.p.kind === 'gas'; }); }
  function noGasSensor(st) {
    if (!st || !st.real) return false;
    var raw = (st.frame && st.frame.raw && st.frame.raw.gas) || null;
    if (!raw) return false;
    return raw.status === 'no_sensor' || (raw.o2 == null && raw.co2 == null && raw.c2h4 == null);
  }

  /* 21VOC 模块：raw.voc 有效（实机 / 演示基线 / 实机缺项时的模拟补位）即显示数值 */
  function vocInfo() {
    var st = getState() || {};
    var v = (st.frame && st.frame.raw && st.frame.raw.voc) || null;
    var ok = !!(v && v.ok !== false && v.voc != null);
    var sim = !!(ok && (!st.real || v.simFallback));
    return { ok: ok, real: !!st.real, sim: sim, raw: v,
      chip: ok ? (sim ? (st.real ? '模拟补位' : '演示基线') : '实时上报') : (st.real ? '未上报' : '未接入') };
  }

  /* ---------- 状态分档（与 pointStatuses / SEVERITY 口径一致） ---------- */
  function statusTone(s) {
    if (s === '正常') return 'ok';
    if (s === '未接入') return 'off';
    if (s === '探头故障' || s === '氧气偏低' || s === '二氧化碳偏高' || s === '乙烯超限') return 'bad';
    if (s === '氧气偏高' || s === '换气周期超限') return 'warn';
    return 'info';
  }
  function classify(r) {
    var sts = (r && r.st) || [];
    if (sts.indexOf('未接入') >= 0) return { key: 'na', txt: '未接入', short: '未接入', tone: 'off', sev: 0, bad: false, warn: false };
    if (sts.indexOf('探头故障') >= 0) return { key: 'fault', txt: '探头故障', short: '探头故障', tone: 'bad', sev: 5, bad: true, warn: false };
    var bad = false, warn = false, sev = 0, worst = null, wrank = -1;
    sts.forEach(function (s) {
      var v = 0;
      try { v = (typeof SEVERITY !== 'undefined' && SEVERITY[s]) || 0; } catch (e) {}
      if (v > sev) sev = v;
      var t = statusTone(s);
      if (t === 'bad') bad = true;
      if (t === 'warn') warn = true;
      var rank = (t === 'bad' ? 100 : (t === 'warn' ? 50 : 0)) + v;
      if (rank > wrank) { wrank = rank; worst = s; }
    });
    if (bad) return { key: 'bad', txt: sts.join(' / '), short: worst || sts[0], tone: 'bad', sev: sev, bad: true, warn: false };
    if (warn) return { key: 'warn', txt: sts.join(' / '), short: worst || sts[0], tone: 'warn', sev: sev, bad: false, warn: true };
    return { key: 'ok', txt: sts[0] || '正常', short: sts[0] || '正常', tone: 'ok', sev: sev, bad: false, warn: false };
  }

  /* 指标分档（与 pointStatuses 的 gas 分支一致） */
  function gradeO2(v) {
    if (v === null) return null;
    if (v < 2) return { txt: '氧气偏低', tone: 'bad' };
    if (v > 10) return { txt: '氧气偏高', tone: 'warn' };
    return { txt: '正常', tone: 'ok' };
  }
  function gradeCo2(v) {
    if (v === null) return null;
    if (v > 5) return { txt: '二氧化碳偏高', tone: 'bad' };
    return { txt: '正常', tone: 'ok' };
  }
  function gradeC2(v) {
    if (v === null) return null;
    if (v > 0.1) return { txt: '乙烯超限', tone: 'bad' };
    return { txt: '正常', tone: 'ok' };
  }
  function gradeVent(v) {
    if (v === null) return null;
    if (v > ventDemo()) return { txt: '换气周期超限', tone: 'warn' };
    return { txt: '正常', tone: 'ok' };
  }
  /* 测点级指标状态（与 pointStatuses 一致）：均值旁标注「N 点偏低 / 偏高 / 超限 / 正常」 */
  function metricChip(rows, key) {
    var vals = colVals(rows, key);
    if (!vals.length) return null;
    var n = 0, word = '', tone = 'ok';
    if (key === 'o2') {
      n = vals.filter(function (v) { return v < 2; }).length;
      if (n) { word = '偏低'; tone = 'bad'; }
      else {
        n = vals.filter(function (v) { return v > 10; }).length;
        if (n) { word = '偏高'; tone = 'warn'; }
      }
    } else if (key === 'co2') {
      n = vals.filter(function (v) { return v > 5; }).length;
      if (n) { word = '偏高'; tone = 'bad'; }
    } else if (key === 'c2h4') {
      n = vals.filter(function (v) { return v > 0.1; }).length;
      if (n) { word = '超限'; tone = 'bad'; }
    } else if (key === 'vent') {
      n = vals.filter(function (v) { return v > ventDemo(); }).length;
      if (n) { word = '超限'; tone = 'warn'; }
    }
    if (!n) return { txt: '正常', tone: 'ok', n: 0 };
    return { txt: n + ' 点' + word, tone: tone, n: n };
  }

  /* 列统计（空值不参与、不补 0） */
  function colVals(rows, key) {
    return rows.map(function (r) { return num(r.v[key]); }).filter(function (v) { return v !== null; });
  }
  function meanOf(rows, key) { return avg(colVals(rows, key)); }
  function rowsExceed(rows, key, thr) {
    return rows.filter(function (r) { var v = num(r.v[key]); return v !== null && v > thr; });
  }

  /* 气体类报警判定：气体测点 G-* / Z6 或气体类报警类型 */
  var GAS_TYPES = ['超限', '氧气偏低', '氧气偏高', '二氧化碳偏高', '乙烯超限', '换气周期超限'];
  function isGasAlarm(a) {
    if (!a) return false;
    var p = String(a.point || '');
    return /^G-/.test(p) || p === 'Z6' || GAS_TYPES.indexOf(a.type) >= 0;
  }
  function gasAlarms() {
    var st = getState() || {};
    return (st.alarms || []).filter(isGasAlarm);
  }
  function lvRank(a) { return a && a.lv === 'high' ? 0 : (a && a.lv === 'warn' ? 1 : 2); }
  var PROC_TXT = ['未处理', '处理中', '已处理'];
  var PROC_TONE = ['bad', 'warn', 'ok'];

  /* 单帧气体均值（3 测点，空值不参与；全空返回 null，不补 0） */
  function frameGas(f) {
    var o2 = [], co2 = [], c2 = [], vt = [];
    if (f && f.points) {
      gasPoints().forEach(function (p) {
        var v = f.points[p.id];
        if (!v) return;
        var a = num(v.o2), b = num(v.co2), c = num(v.c2h4), d = num(v.vent);
        if (a !== null) o2.push(a);
        if (b !== null) co2.push(b);
        if (c !== null) c2.push(c);
        if (d !== null) vt.push(d);
      });
    }
    var a1 = avg(o2), a2 = avg(co2), a3 = avg(c2), a4 = avg(vt);
    return {
      o2: a1 === null ? null : r2(a1),
      co2: a2 === null ? null : r2(a2),
      c2h4: a3 === null ? null : r3(a3),
      vent: a4 === null ? null : Math.round(a4)
    };
  }
  function statusesOfAvg(g, eth) {
    if (g.o2 === null && g.co2 === null && g.c2h4 === null && g.vent === null) return ['未接入'];
    var s = [];
    if (g.o2 === null) return ['未接入'];
    if (g.o2 < 2) s.push('氧气偏低'); else if (g.o2 > 10) s.push('氧气偏高');
    if (g.co2 !== null && g.co2 > 5) s.push('二氧化碳偏高');
    if (eth) { if (g.c2h4 !== null && g.c2h4 > 0.1) s.push('乙烯超限'); }
    else { if (g.vent !== null && g.vent > ventDemo()) s.push('换气周期超限'); }
    if (!s.length) s.push('正常');
    return s;
  }

  /* =========================================================
     1. 库区状态横幅
     ========================================================= */
  function renderBanner(rows) {
    var el = byId('gaBanner'); if (!el) return;
    var st = getState() || {};
    var pts = gasPoints();
    var total = rows.length || pts.length || 3;
    var bad = 0, warn = 0, fault = 0, na = 0, ok = 0;
    rows.forEach(function (r) {
      var c = classify(r);
      if (c.key === 'na') na++;
      else if (c.key === 'fault') fault++;
      else if (c.bad) bad++;
      else if (c.warn) warn++;
      else ok++;
    });
    var allNa = total > 0 && na >= total;
    var level;
    if (!rows.length || allNa) level = 'offline';
    else if (bad > 0 || fault > 0) level = 'alarm';
    else if (warn > 0) level = 'warn';
    else level = 'ok';

    var pre, word;
    if (level === 'offline') {
      pre = st.real ? '实机' : '等待';
      word = '数据未接入';
    } else if (st.real) {
      pre = '实机';
      word = (fault > 0) ? '探头故障' : (bad > 0 ? '气体告警' : (warn > 0 ? '气体预警' : '气体正常'));
    } else {
      pre = '预冷中';
      word = (fault > 0) ? '探头故障' : (bad > 0 ? '气体超限' : (warn > 0 ? '气体预警' : '气体平稳'));
    }

    var eth = isEth();
    var o2 = meanOf(rows, 'o2'), co2 = meanOf(rows, 'co2');
    var c2 = meanOf(rows, 'c2h4'), vt = meanOf(rows, 'vent');
    var gO2 = metricChip(rows, 'o2'), gCo2 = metricChip(rows, 'co2'), gC2 = eth ? metricChip(rows, 'c2h4') : metricChip(rows, 'vent');
    var exceed = bad + fault + warn;
    var alarms = gasAlarms();
    var active = alarms.filter(function (a) { return a && a.proc < 2; }).length;
    var srcLabel = st.real ? '实机数据' : '演示数据';
    var srcTone = st.real ? 'ok' : 'sim';
    var z = gasZone();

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
          '监测区 <b>' + esc(z.id + ' ' + z.name) + '</b><i class="ov-dot-sep"></i>' +
          'O₂ 均值 <b>' + (o2 === null ? '—' : o2.toFixed(2) + ' %') + '</b>' +
          (gO2 ? '<span class="ov-chip tone-' + gO2.tone + '">' + gO2.txt + '</span>' : '') +
          '<i class="ov-dot-sep"></i>CO₂ 均值 <b>' + (co2 === null ? '—' : co2.toFixed(2) + ' %') + '</b>' +
          (gCo2 ? '<span class="ov-chip tone-' + gCo2.tone + '">' + gCo2.txt + '</span>' : '') +
          '<i class="ov-dot-sep"></i>' + (eth ? 'C₂H₄ 均值' : '换气均值') + ' <b>' + (eth ? (c2 === null ? '—' : c2.toFixed(3) + ' μL/L') : (vt === null ? '—' : Math.round(vt) + ' min')) + '</b>' +
          (gC2 ? '<span class="ov-chip tone-' + gC2.tone + '">' + gC2.txt + '</span>' : '') +
          '<i class="ov-dot-sep"></i>超限测点 <b>' + exceed + '/' + total + '</b>' +
          (warn ? '<i class="ov-dot-sep"></i>预警 <b>' + warn + '</b>' : '') +
          (fault ? '<i class="ov-dot-sep"></i>故障 <b>' + fault + '</b>' : '') +
          (na ? '<i class="ov-dot-sep"></i>未接入 <b>' + na + '</b>' : '') +
          '<i class="ov-dot-sep"></i>数据源 <b>' + esc(st.real ? '实机数据帧' : '模拟/演示数据') + '</b>' +
        '</div>' +
      '</div>' +
      '<div class="ov-banner-right">' +
        '<div class="ov-banner-time"><span class="ov-btk">最后更新</span><b class="ov-num">' + fmtTimeSafe(st.lastUpdate) + '</b><span class="ov-btd">' + fmtDateSafe(st.lastUpdate) + '</span></div>' +
        '<button type="button" class="ov-btn ov-btn-' + (active > 0 ? 'primary' : 'ghost') + '" data-ga-go="alarm">' + icon('bell') + '<span>查看报警' + (active > 0 ? ' · ' + active : '') + '</span></button>' +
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
  function hiLo(rows, key) {
    var hi = null, lo = null;
    rows.forEach(function (r) {
      var v = num(r.v[key]); if (v === null) return;
      if (!hi || v > num(hi.v[key])) hi = r;
      if (!lo || v < num(lo.v[key])) lo = r;
    });
    return { hi: hi, lo: lo };
  }
  function renderKpis(rows) {
    var el = byId('gaKpis'); if (!el) return;
    var st = getState() || {};
    var eth = isEth();
    var pts = gasPoints();
    var n = rows.length || pts.length || 3;
    var o2 = meanOf(rows, 'o2'), co2 = meanOf(rows, 'co2');
    var c2 = meanOf(rows, 'c2h4'), vt = meanOf(rows, 'vent');
    var gO2 = gradeO2(o2), gCo2 = gradeCo2(co2);

    /* KPI 1 · 氧气均值 */
    var hlO2 = hiLo(rows, 'o2');
    var sub1, sub1T;
    if (o2 === null) {
      sub1 = st.real ? '当前无测点读数（未接入）· 不以 0 代替' : '暂无可用气体读数';
      sub1T = sub1;
    } else {
      sub1 = n + ' 个气体测点均值（' + esc(pts[0] ? pts[0].id : 'G-GA-01') + '~' + esc(pts[pts.length - 1] ? pts[pts.length - 1].id : 'G-GA-03') + '）· 区间 <b>' +
        (hlO2.lo ? num(hlO2.lo.v.o2).toFixed(2) : '—') + '–' + (hlO2.hi ? num(hlO2.hi.v.o2).toFixed(2) : '—') + ' %</b>';
      sub1T = n + ' 个气体测点均值 · 区间 ' + (hlO2.lo ? hlO2.lo.p.id + ' ' + num(hlO2.lo.v.o2).toFixed(2) : '—') + ' ~ ' + (hlO2.hi ? hlO2.hi.p.id + ' ' + num(hlO2.hi.v.o2).toFixed(2) : '—') + ' % · 氧气 <2% 偏低、>10% 偏高；2%—5% 正常带（界面示意，待试点标定）';
    }

    /* KPI 2 · 二氧化碳均值 */
    var co2Ex = rowsExceed(rows, 'co2', 5);
    var hlCo2 = hiLo(rows, 'co2');
    var sub2, sub2T;
    if (co2 === null) {
      sub2 = st.real ? '当前无测点读数（未接入）· 不以 0 代替' : '暂无可用气体读数';
      sub2T = sub2;
    } else if (co2Ex.length) {
      sub2 = '超限测点 <b>' + co2Ex.length + ' 个</b>（' + esc(co2Ex.map(function (r) { return r.p.id + ' ' + num(r.v.co2).toFixed(2) + ' %'; }).join('、')) + '）· 阈值 &gt;5 % 待标定';
      sub2T = '二氧化碳 >5 % 判定偏高（方案阈值，待试点标定）· 当前超限测点：' + co2Ex.map(function (r) { return r.p.id + ' ' + num(r.v.co2).toFixed(2) + ' %'; }).join('、');
    } else {
      sub2 = '无测点超过 5 % 阈值 · 区间 <b>' + (hlCo2.lo ? num(hlCo2.lo.v.co2).toFixed(2) : '—') + '–' + (hlCo2.hi ? num(hlCo2.hi.v.co2).toFixed(2) : '—') + ' %</b> · 阈值待标定';
      sub2T = '二氧化碳 >5 % 判定偏高（方案阈值，待试点标定）· 当前无测点超限';
    }

    /* KPI 3 · 乙烯均值 / 换气周期均值（未配乙烯时替代判定） */
    var k3Val, k3Unit, k3Label, k3Tag, k3Sub, k3SubT, k3Grade = null;
    if (eth) {
      k3Label = '乙烯 C₂H₄ 均值'; k3Unit = 'μL/L'; k3Tag = '待标定';
      var c2Ex = rowsExceed(rows, 'c2h4', 0.1);
      k3Val = c2 === null ? '—' : c2.toFixed(3);
      k3Grade = gradeC2(c2);
      if (c2 === null) {
        k3Sub = st.real ? '当前无测点读数（未接入）· 不以 0 代替' : '暂无可用气体读数';
        k3SubT = k3Sub;
      } else if (c2Ex.length) {
        k3Sub = '超限 <b>' + c2Ex.length + ' 个</b>（' + esc(c2Ex.map(function (r) { return r.p.id; }).join('、')) + '）· 选配传感器 · 阈值 &gt;0.1 μL/L 待标定';
        k3SubT = '乙烯为选配传感器，>0.1 μL/L 判定超限（方案阈值，待试点标定）· 当前超限测点：' + c2Ex.map(function (r) { return r.p.id + ' ' + num(r.v.c2h4).toFixed(3) + ' μL/L'; }).join('、');
      } else {
        k3Sub = '无测点超过 0.1 μL/L · 乙烯为选配传感器 · 阈值待标定';
        k3SubT = '乙烯为选配传感器，>0.1 μL/L 判定超限（方案阈值，待试点标定）· 当前无测点超限';
      }
    } else {
      k3Label = '换气周期均值'; k3Unit = 'min'; k3Tag = '替代判定';
      var vtEx = rowsExceed(rows, 'vent', ventDemo());
      k3Val = vt === null ? '—' : String(Math.round(vt));
      k3Grade = gradeVent(vt);
      if (vt === null) {
        k3Sub = st.real ? '当前无测点读数（未接入）· 不以 0 代替' : '暂无可用气体读数';
        k3SubT = k3Sub;
      } else if (vtEx.length) {
        k3Sub = '超限 <b>' + vtEx.length + ' 个</b>（' + esc(vtEx.map(function (r) { return r.p.id; }).join('、')) + '）· 未配乙烯 · &gt;' + ventDemo() + ' min 为界面示意';
        k3SubT = '未配置乙烯传感器（选配）：按方案表4注以换气周期替代判定（' + ventDemo() + ' min 为界面示意，非方案阈值，须试点标定）· 当前超限测点：' + vtEx.map(function (r) { return r.p.id + ' ' + Math.round(num(r.v.vent)) + ' min'; }).join('、');
      } else {
        k3Sub = '无测点超过 ' + ventDemo() + ' min（界面示意）· 未配乙烯 · 替代判定';
        k3SubT = '未配置乙烯传感器（选配）：按方案表4注以换气周期替代判定（' + ventDemo() + ' min 为界面示意，非方案阈值，须试点标定）';
      }
    }

    /* KPI 4 · 超限测点（含探头故障） */
    var bad = 0, warn = 0, na = 0, okN = 0, fault = 0;
    rows.forEach(function (r) {
      var c = classify(r);
      if (c.key === 'na') na++;
      else if (c.key === 'fault') fault++;
      else if (c.bad) bad++;
      else if (c.warn) warn++;
      else okN++;
    });
    var badN = bad + fault;
    var sub4 = '预警（氧气偏高/换气超限）<b>' + warn + '</b> · 正常 <b>' + okN + '</b>' + (na ? ' · 未接入 <b>' + na + '</b>' : '') + ' · 点击进入报警中心';
    var sub4T = '超限测点 = 含 氧气偏低 / 二氧化碳偏高 / 乙烯超限 / 探头故障 的测点（不计预警档）；预警（氧气偏高 / 换气周期超限）' + warn + ' · 超限 ' + bad + ' · 故障 ' + fault + ' · 正常 ' + okN + ' · 未接入 ' + na + '（共 ' + n + ' 个气体测点）';

    el.innerHTML =
      kpiCard({
        cls: 'ga-kpi-o2', icon: 'wind', label: '氧气 O₂ 均值', tag: st.real ? '实机' : '演示',
        value: o2 === null ? '—' : o2.toFixed(2), unit: '%', sub: sub1, subTitle: sub1T
      }) +
      kpiCard({
        cls: 'ga-kpi-co2', icon: 'cloud', label: '二氧化碳 CO₂ 均值', tag: st.real ? '实机' : '演示',
        value: co2 === null ? '—' : co2.toFixed(2), unit: '%', sub: sub2, subTitle: sub2T
      }) +
      kpiCard({
        cls: 'ga-kpi-c2h4', icon: 'leaf', label: k3Label, tag: k3Tag,
        value: k3Val, unit: k3Unit, sub: k3Sub, subTitle: k3SubT
      }) +
      kpiCard({
        cls: 'ov-kpi-alarm' + (badN > 0 ? ' is-alarm' : '') + ' is-clickable', icon: 'alert', label: '超限测点',
        tag: badN > 0 ? '需关注' : (warn > 0 ? '预警' : '无超限'),
        value: String(badN), unit: '/ ' + n + ' 个', sub: sub4, subTitle: sub4T,
        attrs: ' data-ga-go="alarm" role="button" tabindex="0" aria-label="超限测点 ' + badN + ' 个，进入报警中心"'
      });
  }

  /* =========================================================
     3. 气体浓度综合趋势图（O₂ / CO₂ 左轴，C₂H₄ 或换气周期右轴）
     ========================================================= */
  function drawTrendChart(host, d) {
    var W = Math.max(280, Math.round(host.clientWidth || 0));
    var H = Math.max(140, Math.round(host.clientHeight || 0));
    var n = d.labels.length;
    var P = { l: 42, r: 52, t: 16, b: 24 };
    var iw = W - P.l - P.r, ih = H - P.t - P.b;
    if (iw < 80 || ih < 44) return;

    var lMax = d.leftMax, rMax = d.rightMax;
    var X = function (i) { return P.l + (n <= 1 ? iw / 2 : iw * i / (n - 1)); };
    var YL = function (v) { return P.t + ih * (1 - climb(v, 0, lMax) / lMax); };
    var YR = function (v) { return P.t + ih * (1 - climb(v, 0, rMax) / rMax); };
    var baseY = P.t + ih;

    var parts = [];
    var labels = []; /* 阈值/正常带标签最后绘制，覆盖在数据线之上（白描边保证可读） */
    parts.push('<defs>' +
      '<linearGradient id="gaGradO2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B4A9B" stop-opacity=".18"/><stop offset="1" stop-color="#1B4A9B" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="gaGradCO2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F9E8F" stop-opacity=".14"/><stop offset="1" stop-color="#2F9E8F" stop-opacity="0"/></linearGradient>' +
      '</defs>');

    /* 左轴网格与刻度 */
    d.leftTicks.forEach(function (tv) {
      var gy = YL(tv);
      parts.push('<line x1="' + P.l + '" y1="' + gy.toFixed(1) + '" x2="' + (W - P.r) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(15,30,51,.06)" stroke-width="1"/>');
      parts.push('<text x="' + (P.l - 7) + '" y="' + (gy + 3.4).toFixed(1) + '" text-anchor="end" class="ov-axis">' + tv + '</text>');
    });
    parts.push('<text x="' + (P.l - 7) + '" y="' + (P.t - 4) + '" text-anchor="end" class="ov-axis-t">%</text>');
    parts.push('<text x="' + (W - P.r + 7) + '" y="' + (P.t - 4) + '" text-anchor="start" class="ov-axis-t">' + esc(d.rightUnit) + '</text>');
    /* 右轴刻度（4 等分，不重复画网格线；顶部刻度与轴标题同位，改由轴标题承担上限） */
    for (var k = 0; k < 4; k++) {
      var gy2 = P.t + ih * (1 - k / 4);
      parts.push('<text x="' + (W - P.r + 7) + '" y="' + (gy2 + 3.4).toFixed(1) + '" text-anchor="start" class="ov-axis">' + esc(d.rightFmt(rMax * k / 4)) + '</text>');
    }

    /* O₂ 2%—5% 正常带（界面示意 · 待标定） */
    var bTop = YL(5), bBot = YL(2);
    var bh = Math.abs(bBot - bTop);
    if (lMax >= 5) {
      parts.push('<rect x="' + P.l + '" y="' + Math.min(bTop, bBot).toFixed(1) + '" width="' + iw + '" height="' + bh.toFixed(1) + '" fill="#E8F1FE" opacity=".8"/>');
      if (bh >= 18 && ih >= 130) labels.push('<text x="' + (P.l + 6) + '" y="' + (Math.min(bTop, bBot) + 11).toFixed(1) + '" class="ov-band-t">O₂ 2%—5% 正常带（待标定）</text>');
    }

    /* 左轴阈值线：O₂ 2%、CO₂ 5%（偏高）、CO₂ 8%（上限） */
    var showThr = ih >= 138;
    var lastLabY = 1e9;
    [{ v: 2, t: 'O₂ 2%' }, { v: 5, t: 'CO₂ 5%' }, { v: 8, t: 'CO₂ 8%' }].forEach(function (x) {
      if (x.v > lMax) return;
      var y = YL(x.v);
      parts.push('<line x1="' + P.l + '" y1="' + y.toFixed(1) + '" x2="' + (W - P.r) + '" y2="' + y.toFixed(1) + '" stroke="rgba(217,83,79,.55)" stroke-width="1" stroke-dasharray="4 3"/>');
      if (showThr && Math.abs(lastLabY - y) >= 14) {
        labels.push('<text x="' + (W - P.r - 4) + '" y="' + (y - 3).toFixed(1) + '" text-anchor="end" class="ga-thr-t">' + esc(x.t) + '</text>');
        lastLabY = y;
      }
    });

    /* 右轴阈值线：C₂H₄ 0.1 μL/L 或 换气周期 45 min（示意） */
    var yR = YR(d.thrRight);
    parts.push('<line x1="' + P.l + '" y1="' + yR.toFixed(1) + '" x2="' + (W - P.r) + '" y2="' + yR.toFixed(1) + '" stroke="rgba(46,123,224,.62)" stroke-width="1" stroke-dasharray="2 3"/>');
    if (showThr) labels.push('<text x="' + (P.l + 6) + '" y="' + (yR + 11).toFixed(1) + '" class="ga-thr-t ga-thr-r">' + esc(d.thrRightTxt) + '</text>');

    function segsOf(vals) {
      var out = [], cur = [];
      for (var i = 0; i < vals.length; i++) {
        var v = vals[i];
        if (v === null || v === undefined) { if (cur.length) { out.push(cur); cur = []; } }
        else cur.push(i);
      }
      if (cur.length) out.push(cur);
      return out;
    }
    function lineD(seg, vals, Y) {
      return seg.map(function (i, k2) { return (k2 ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(vals[i]).toFixed(1); }).join(' ');
    }
    function areaD(seg, vals, Y) {
      if (seg.length < 2) return '';
      return lineD(seg, vals, Y) + ' L' + X(seg[seg.length - 1]).toFixed(1) + ',' + baseY.toFixed(1) + ' L' + X(seg[0]).toFixed(1) + ',' + baseY.toFixed(1) + ' Z';
    }
    function dot(i, Y, color, r) {
      return '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y.toFixed(1) + '" r="' + r + '" fill="#fff" stroke="' + color + '" stroke-width="2"/>';
    }

    /* 二氧化碳 CO₂（左轴，虚线 + 渐变面积） */
    segsOf(d.co2).forEach(function (seg) {
      var ad = areaD(seg, d.co2, YL);
      if (ad) parts.push('<path d="' + ad + '" fill="url(#gaGradCO2)"/>');
      parts.push('<path d="' + lineD(seg, d.co2, YL) + '" fill="none" stroke="#2F9E8F" stroke-width="1.9" stroke-dasharray="6 3" stroke-linejoin="round" stroke-linecap="round"/>');
      if (seg.length === 1) parts.push(dot(seg[0], YL(d.co2[seg[0]]), '#2F9E8F', 3));
    });
    /* 氧气 O₂（左轴，实线 + 渐变面积） */
    segsOf(d.o2).forEach(function (seg) {
      var ad = areaD(seg, d.o2, YL);
      if (ad) parts.push('<path d="' + ad + '" fill="url(#gaGradO2)"/>');
      parts.push('<path d="' + lineD(seg, d.o2, YL) + '" fill="none" stroke="#1B4A9B" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>');
      if (seg.length === 1) parts.push(dot(seg[0], YL(d.o2[seg[0]]), '#1B4A9B', 3.2));
    });
    /* 乙烯 C₂H₄ / 距上次换气（右轴，细虚线） */
    segsOf(d.right).forEach(function (seg) {
      parts.push('<path d="' + lineD(seg, d.right, YR) + '" fill="none" stroke="#2E7BE0" stroke-width="1.9" stroke-dasharray="2 3" stroke-linejoin="round" stroke-linecap="round"/>');
      if (seg.length === 1) parts.push(dot(seg[0], YR(d.right[seg[0]]), '#2E7BE0', 3));
    });

    /* 末端标记（最近一帧真实位置） */
    for (var ti = n - 1; ti >= 0; ti--) {
      if (d.o2[ti] !== null) {
        parts.push('<circle cx="' + X(ti).toFixed(1) + '" cy="' + YL(d.o2[ti]).toFixed(1) + '" r="6" fill="#1B4A9B" opacity=".14"/><circle cx="' + X(ti).toFixed(1) + '" cy="' + YL(d.o2[ti]).toFixed(1) + '" r="3.2" fill="#fff" stroke="#1B4A9B" stroke-width="2"/>');
        break;
      }
    }
    for (var ci = n - 1; ci >= 0; ci--) {
      if (d.co2[ci] !== null) { parts.push(dot(ci, YL(d.co2[ci]), '#2F9E8F', 2.8)); break; }
    }
    for (var ri = n - 1; ri >= 0; ri--) {
      if (d.right[ri] !== null) { parts.push(dot(ri, YR(d.right[ri]), '#2E7BE0', 2.8)); break; }
    }

    /* 阈值 / 正常带标签（最后绘制，压在白描边之上） */
    if (labels.length) parts.push('<g class="ga-thr-labels">' + labels.join('') + '</g>');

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
      '<svg class="ov-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(d.aria || '气体浓度综合趋势：氧气（左轴 %）、二氧化碳（左轴 %）与乙烯（右轴 μL/L）') + '">' +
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

    /* 阶段九：图表数据点拾取（点击常驻 / 键盘方向键 / Esc 取消），跨重绘保留所拾取的点 */
    var sig = (d.labels || []).length + '|' + (d.labels || []).join(',') + '|' + (d.rightName || '');
    if (chartPickSig !== sig) { chartPick = -1; chartPickSig = sig; }
    var pickIdx = chartPick >= 0 && chartPick < n ? chartPick : -1;
    function paint(idx) {
      var x = X(idx);
      cross.setAttribute('x1', x.toFixed(1)); cross.setAttribute('x2', x.toFixed(1)); cross.style.display = '';
      var h = '';
      if (d.o2[idx] !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YL(d.o2[idx]).toFixed(1) + '" r="3.8" fill="#fff" stroke="#1B4A9B" stroke-width="2"/>';
      if (d.co2[idx] !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YL(d.co2[idx]).toFixed(1) + '" r="3.6" fill="#fff" stroke="#2F9E8F" stroke-width="2"/>';
      if (d.right[idx] !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YR(d.right[idx]).toFixed(1) + '" r="3.6" fill="#fff" stroke="#2E7BE0" stroke-width="2"/>';
      hov.innerHTML = h;
      var rows = '<div class="ov-tip-r"><i style="background:#1B4A9B"></i><span>氧气 O₂ 均值</span><b>' + (d.o2[idx] === null ? '—' : d.o2[idx].toFixed(2) + ' %') + '</b></div>' +
        '<div class="ov-tip-r"><i style="background:#2F9E8F"></i><span>二氧化碳 CO₂ 均值</span><b>' + (d.co2[idx] === null ? '—' : d.co2[idx].toFixed(2) + ' %') + '</b></div>' +
        '<div class="ov-tip-r"><i style="background:#2E7BE0"></i><span>' + esc(d.rightName) + '均值</span><b>' + (d.right[idx] === null ? '—' : (d.eth ? d.right[idx].toFixed(3) + ' μL/L' : d.right[idx].toFixed(0) + ' min')) + '</b></div>';
      tip.innerHTML = '<div class="ov-tip-t">' + esc(d.full[idx] || d.labels[idx] || '') + '</div>' + rows + (pickIdx >= 0 ? '<div class="ov-tip-pick">已拾取数据点 · 按 Esc 取消</div>' : '');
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
        chartPick = -1; pickIdx = -1;
        tip.classList.remove('is-pin'); host.classList.remove('is-picked'); hide(); return;
      }
      chartPick = idx; pickIdx = idx;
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

  function renderTrend(rows) {
    var st = getState() || {};
    var eth = isEth();
    var vd = ventDemo();
    var cfg = getRangeCfg();
    var times = getTimes(cfg);
    var labels = times.map(function (t) { return t.short; });
    var fulls = times.map(function (t) { return t.full; });
    var frames = getFrameSlice(cfg);
    var g = getSeries(cfg);
    var o2 = g.o2.map(function (v) { return num(v); });
    var co2 = g.co2.map(function (v) { return num(v); });
    var right = (eth ? g.c2h4 : g.vent).map(function (v) { return num(v); });
    var hasO2 = o2.some(function (v) { return v !== null; });
    var hasCO2 = co2.some(function (v) { return v !== null; });
    var hasR = right.some(function (v) { return v !== null; });
    var hasAny = hasO2 || hasCO2 || hasR;

    var actual = 0;
    for (var j = 0; j < frames.length; j++) { if (frames[j] && !frames[j].blank && frames[j].points) actual++; }

    /* 时间范围分段高亮 */
    var seg = byId('gaRangeSeg');
    if (seg) {
      var bs = seg.querySelectorAll('button');
      for (var k = 0; k < bs.length; k++) {
        var on = bs[k].getAttribute('data-ga-range') === rangeSel();
        bs[k].classList.toggle('is-on', on);
        bs[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }

    /* 当前读数（当前帧 3 测点均值） */
    var curO2 = meanOf(rows, 'o2'), curCO2 = meanOf(rows, 'co2');
    var curC2 = meanOf(rows, 'c2h4'), curVt = meanOf(rows, 'vent');
    var gO2 = metricChip(rows, 'o2'), gCo2 = metricChip(rows, 'co2'), gR = eth ? metricChip(rows, 'c2h4') : metricChip(rows, 'vent');
    var rightName = eth ? '乙烯 C₂H₄' : '距上次换气';

    /* 图例 + 当前读数 */
    var legend = byId('gaLegend');
    if (legend) {
      var lh = '<div class="ov-lg-items">' +
        '<span class="ov-lg"><i class="ov-sw" style="background:#1B4A9B"></i>氧气 O₂<em>% · 左轴</em></span>' +
        '<span class="ov-lg"><i class="ov-sw ov-sw-dash" style="border-color:#2F9E8F"></i>二氧化碳 CO₂<em>% · 左轴</em></span>' +
        (eth
          ? '<span class="ov-lg"><i class="ov-sw ov-sw-dash" style="border-color:#2E7BE0"></i>乙烯 C₂H₄（右轴）<em>μL/L</em></span>'
          : '<span class="ov-lg"><i class="ov-sw ov-sw-dash" style="border-color:#2E7BE0"></i>距上次换气（右轴·替代判定）<em>min</em></span>') +
        '<span class="ov-lg"><i class="ov-sw-band"></i>O₂ 2%—5% 正常带<em>待标定</em></span>' +
        '<span class="ov-lg ga-lg-thr"><i class="ov-sw ga-sw-thr"></i>判定阈值线<em>方案设定</em></span>' +
      '</div>';
      lh += '<div class="ov-now">' +
        '<span class="ov-now-item" title="当前帧 3 个气体测点 O₂ 均值"><span class="ov-now-k">当前 O₂</span><b class="ov-num">' + (curO2 === null ? '—' : curO2.toFixed(2)) + '</b><span class="ov-now-u">%</span>' +
          (gO2 ? '<span class="ov-chip tone-' + gO2.tone + '">' + gO2.txt + '</span>' : '') + '</span>' +
        '<span class="ov-now-item" title="当前帧 3 个气体测点 CO₂ 均值"><span class="ov-now-k">当前 CO₂</span><b class="ov-num">' + (curCO2 === null ? '—' : curCO2.toFixed(2)) + '</b><span class="ov-now-u">%</span>' +
          (gCo2 ? '<span class="ov-chip tone-' + gCo2.tone + '">' + gCo2.txt + '</span>' : '') + '</span>' +
        (eth
          ? '<span class="ov-now-item" title="当前帧 3 个气体测点 C₂H₄ 均值（选配）"><span class="ov-now-k">当前 C₂H₄</span><b class="ov-num">' + (curC2 === null ? '—' : curC2.toFixed(3)) + '</b><span class="ov-now-u">μL/L</span>' + (gR ? '<span class="ov-chip tone-' + gR.tone + '">' + gR.txt + '</span>' : '') + '</span>'
          : '<span class="ov-now-item" title="当前帧 3 个气体测点距上次换气均值（替代判定示意）"><span class="ov-now-k">当前换气</span><b class="ov-num">' + (curVt === null ? '—' : String(Math.round(curVt))) + '</b><span class="ov-now-u">min</span>' + (gR ? '<span class="ov-chip tone-' + gR.tone + '">' + gR.txt + '</span>' : '') + '</span>') +
      '</div>';
      legend.innerHTML = lh;
    }

    /* 说明行（口径如实、不补造） */
    var note = byId('gaTrendNote');
    if (note) {
      var bits = [];
      bits.push('范围：' + gasZone().name + '（Z6）· 3 个气体测点（G-GA-01~03）均值');
      if (!hasAny) bits.push('暂无可用的气体数据帧，不补造曲线');
      else if (st.real) bits.push('实机数据帧 ' + actual + ' 帧' + (actual < cfg.n ? '（会话跨度不足 ' + cfg.n + ' 帧，未覆盖时段留空）' : ''));
      else bits.push('演示/模拟曲线（非实测）');
      if (eth) bits.push('气体监测覆盖氧气、二氧化碳、乙烯；乙烯为选配，阈值 <0.1 μL/L 正常、>0.1 μL/L 超限；氧气电化学式（0—25%、±1%）、二氧化碳 NDIR（0—10%、±0.5%），按季度 / 半年校准；所有浓度为方案判定阈值，待试点标定');
      else bits.push('当前未配置乙烯传感器（选配）：按方案表4注，乙烯超限档以换气周期替代判定（虚线为“距上次换气”界面示意值，' + vd + ' min 阈值须在试点阶段标定）；氧气、二氧化碳监测照常，按季度 / 半年校准；所有浓度为方案判定阈值，待试点标定');
      note.textContent = bits.join(' · ');
      note.title = note.textContent;
    }

    var host = byId('gaTrendChart'); if (!host) return;
    var pts = gasPoints();
    if (!pts.length || !hasAny) {
      var ns = noGasSensor(st);
      host.innerHTML = '<div class="ov-empty"><span class="ov-empty-ico">' + icon(ns ? 'plug' : 'chart') + '</span><b>' +
        (!pts.length ? '未配置气体测点' : (ns ? '气体传感器未接入（选配）' : '暂无可用的气体数据帧')) + '</b><span>' +
        (!pts.length
          ? '当前数据模型中没有 kind=gas 的测点。'
          : (ns
            ? '当前实机帧 status: no_sensor，o2 / co2 / c2h4 均为 null；选配传感器未装配时不绘制虚拟曲线、不以 0 代替，接入后自动展示。'
            : '等待设备上报气体数据；未接入 / 断线测点显示「—」，不以 0 代替、不绘制虚拟曲线。')) +
        '</span></div>';
      return;
    }
    var batchRange = rangeSel() === 'batch';
    var leftMax = batchRange ? 22 : 8.5;
    var leftTicks = batchRange ? [0, 5, 10, 15, 20] : [0, 2, 4, 6, 8];
    var rightMax = eth ? 0.2 : 80;
    drawTrendChart(host, {
      labels: labels, full: fulls,
      o2: o2, co2: co2, right: right, eth: eth,
      leftMax: leftMax, leftTicks: leftTicks,
      rightMax: rightMax, rightUnit: eth ? 'μL/L' : 'min',
      rightFmt: eth ? function (v) { return v.toFixed(2); } : function (v) { return v.toFixed(0); },
      thrRight: eth ? 0.1 : vd,
      thrRightTxt: eth ? 'C₂H₄ 0.1 μL/L' : '换气 ' + vd + ' min（示意）',
      rightName: rightName,
      aria: '气体浓度综合趋势：氧气 O₂ 均值（左轴 %）、二氧化碳 CO₂ 均值（左轴 %）与' + rightName + (eth ? '（右轴 μL/L）' : '（右轴 min，替代判定）')
    });
  }

  /* =========================================================
     4. 设备运行状态（3 个气体探头 + 21VOC 模块 + 采集链路）
     ========================================================= */
  function renderDevices(rows) {
    var el = byId('gaDeviceList'); if (!el) return;
    var st = getState() || {};
    var eth = isEth();
    var pts = gasPoints();
    var byP = {};
    rows.forEach(function (r) { byP[r.p.id] = r; });
    var online = 0, bad = 0, warn = 0, na = 0, ok = 0, fault = 0;

    function fmtV(v, d) { var x = num(v); return x === null ? '—' : x.toFixed(d); }

    var html = pts.map(function (p) {
      var r = byP[p.id] || { p: p, v: { o2: null, co2: null, c2h4: null, vent: null }, st: ['未接入'] };
      var c = classify(r);
      var o2 = num(r.v.o2);
      if (c.key === 'fault') fault++;
      else if (c.key === 'na' || o2 === null) na++;
      else {
        online++;
        if (c.bad) bad++;
        else if (c.warn) warn++;
        else ok++;
      }
      var reading = 'O₂ ' + fmtV(r.v.o2, 2) + ' % / CO₂ ' + fmtV(r.v.co2, 2) + ' % / ' +
        (eth ? 'C₂H₄ ' + fmtV(r.v.c2h4, 3) + ' μL/L' : '换气 ' + (num(r.v.vent) === null ? '—' : Math.round(num(r.v.vent))) + ' min');
      var sub;
      if (c.key === 'fault') sub = '信号中断（帧标记 probeFail）· 不参与均值/判定';
      else if (c.key === 'na' || o2 === null) sub = p.pos + ' · 读数缺失（未接入）';
      else sub = p.pos + ' · ' + reading;
      return '<div class="ov-dev ga-dev" data-tone="' + c.tone + '" title="' + esc(p.id + ' · ' + gasZone().name + ' · ' + sub + ' · 状态：' + ((r.st || []).join(' / ') || '—')) + '">' +
        '<span class="ov-dev-ico" aria-hidden="true">' + icon('wind') + '</span>' +
        '<span class="ov-dev-main"><span class="ov-dev-name">' + esc(p.id) + ' · 气体探头</span><span class="ov-dev-sub">' + esc(sub) + '</span></span>' +
        '<span class="ov-dev-side"><span class="ov-chip tone-' + c.tone + '">' + esc(c.short) + '</span></span>' +
      '</div>';
    }).join('');

    /* 21VOC 模块（实机 raw.voc 有效则为实测；演示 / 实机缺项时为贴近实机的模拟基线，并如实标注） */
    var vi = vocInfo();
    var vocSub;
    if (vi.ok) {
      vocSub = (vi.sim ? (vi.real ? '模拟补位（实机未上报） · ' : '演示基线 · ') : '') +
        'TVOC ' + Number(vi.raw.voc).toFixed(0) + ' μg/m³ · HCHO ' + (vi.raw.hcho != null ? Number(vi.raw.hcho).toFixed(0) : '—') + ' μg/m³ · eCO₂ ' + (vi.raw.eco2 != null ? Number(vi.raw.eco2).toFixed(0) : '—') + ' ppm';
    } else if (vi.real) {
      vocSub = '板端未上报 VOC 数据（raw.voc 缺失或 ok=false）· 不以 0 代替';
    } else {
      vocSub = '演示模式未上报 VOC 数据';
    }
    var vocChip = vi.ok ? (vi.sim ? '模拟' : '在线') : (vi.real ? '未上报' : '未接入');
    var vocTone = vi.ok ? (vi.sim ? 'sim' : 'ok') : 'off';
    html += '<div class="ov-dev ga-dev" data-tone="' + vocTone + '" title="' + esc('21VOC 空气质量模块 · ' + vocSub) + '">' +
      '<span class="ov-dev-ico" aria-hidden="true">' + icon('leaf') + '</span>' +
      '<span class="ov-dev-main"><span class="ov-dev-name">21VOC 空气质量模块</span><span class="ov-dev-sub">' + esc(vocSub) + '</span></span>' +
      '<span class="ov-dev-side"><span class="ov-chip tone-' + vocTone + '">' + vocChip + '</span></span>' +
    '</div>';

    /* 采集链路 / 数据帧 */
    var linkSub = st.real
      ? ('实机数据帧 · 本会话 ' + (st.frameCount || 0) + ' 帧 · 来源 ' + (st.source || 'hardware'))
      : ('模拟/演示数据源 · 本会话 ' + (st.frameCount || 0) + ' 帧 · 未接入真实硬件');
    html += '<div class="ov-dev ga-dev" data-tone="' + (st.real ? 'ok' : 'sim') + '" title="' + esc('采集链路 · ' + linkSub + ' · 最后更新 ' + fmtTimeSafe(st.lastUpdate)) + '">' +
      '<span class="ov-dev-ico" aria-hidden="true">' + icon('wifi') + '</span>' +
      '<span class="ov-dev-main"><span class="ov-dev-name">采集链路 · 数据帧</span><span class="ov-dev-sub">' + esc(linkSub) + '</span></span>' +
      '<span class="ov-dev-side"><span class="ov-chip tone-' + (st.real ? 'ok' : 'sim') + '">' + (st.real ? '实机' : '演示') + '</span></span>' +
    '</div>';
    el.innerHTML = html;

    var tag = byId('gaDeviceTag');
    if (tag) {
      var bits = ['探头在线 ' + online + '/' + pts.length, '超限 ' + bad];
      if (warn) bits.push('预警 ' + warn);
      if (ok && !bad && !warn) bits.push('全部正常');
      if (fault) bits.push('故障 ' + fault);
      if (na) bits.push('未接入 ' + na);
      bits.push('VOC ' + vi.chip);
      tag.textContent = bits.join(' · ');
      tag.title = '气体探头在线 ' + online + ' · 正常 ' + ok + ' · 预警 ' + warn + ' · 超限 ' + bad + ' · 故障 ' + fault + ' · 未接入 ' + na + '（共 ' + pts.length + ' 个气体探头）+ 21VOC 模块（' + vi.chip + '）+ 采集链路';
    }
    var note = byId('gaDeviceNote');
    if (note) {
      note.textContent = '由当前数据帧推导：读数为空计「未接入」，探头故障按帧标记；不估算、不补值。' + pts.length + ' 个气体探头（G-GA-01~03，属气体监测区 Z6）+ 21VOC 模块 + 采集链路 · ' + (st.real ? '实机数据帧' : '演示读数') + '。';
      note.title = note.textContent;
    }
  }

  /* =========================================================
     5. 浓度实时监测（3 个气体测点：O₂ 小仪表盘 + CO₂ / C₂H₄）
     ========================================================= */
  function gaugeO2(v) {
    var cx = 50, cy = 47, r = 35;
    function pt(val) {
      var x = Math.max(0, Math.min(10, val));
      var a = Math.PI * (1 - x / 10);
      return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    }
    function arc(v1, v2, color, w, cap) {
      var p1 = pt(v1), p2 = pt(v2);
      return '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '" fill="none" stroke="' + color + '" stroke-width="' + w + '"' + (cap ? ' stroke-linecap="' + cap + '"' : '') + '/>';
    }
    var s = '<svg class="ga-gauge" viewBox="0 0 100 56" role="img" aria-label="' + esc(v === null ? '氧气读数未接入' : '氧气读数 ' + v.toFixed(2) + ' %（仪表量程 0—10 %，正常带 2—5 %）') + '">';
    s += arc(0, 10, '#E8EEF6', 6, 'round');
    s += arc(0.14, 1.9, '#F3A9A3', 5);
    s += arc(2, 5, '#9DC0FA', 5);
    s += arc(5.1, 9.86, '#F7CE86', 5);
    if (v !== null) {
      var ang = Math.PI * (1 - Math.max(0, Math.min(10, v)) / 10);
      var nx = cx + (r - 11) * Math.cos(ang), ny = cy - (r - 11) * Math.sin(ang);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + nx.toFixed(1) + '" y2="' + ny.toFixed(1) + '" stroke="#1B4A9B" stroke-width="2.2" stroke-linecap="round"/>';
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="3.2" fill="#1B4A9B" stroke="#fff" stroke-width="1.6"/>';
    } else {
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="2.6" fill="#CBD5E1"/>';
    }
    s += '<text x="9" y="55" class="ga-g-tick">0</text><text x="91" y="55" text-anchor="end" class="ga-g-tick">10</text>';
    s += '</svg>';
    return s;
  }
  function renderConcentration(rows) {
    var el = byId('gaConcList'); if (!el) return;
    var st = getState() || {};
    var eth = isEth();
    var pts = gasPoints();
    var byP = {};
    rows.forEach(function (r) { byP[r.p.id] = r; });
    el.innerHTML = pts.map(function (p) {
      var r = byP[p.id] || { p: p, v: { o2: null, co2: null, c2h4: null, vent: null }, st: ['未接入'] };
      var c = classify(r);
      var o2 = num(r.v.o2), co2 = num(r.v.co2), c2 = num(r.v.c2h4), vt = num(r.v.vent);
      var foot = '<span class="ga-pf">CO₂ <b>' + (co2 === null ? '—' : co2.toFixed(2) + '</b><em> %</em>') + '</span>' +
        ' <span class="sep">·</span> ' +
        (eth ? '<span class="ga-pf">C₂H₄ <b>' + (c2 === null ? '—' : c2.toFixed(3) + '</b><em> μL/L</em>') + '</span>'
             : '<span class="ga-pf">换气 <b>' + (vt === null ? '—' : Math.round(vt) + '</b><em> min</em>') + '</span>');
      return '<div class="ga-pt" data-tone="' + c.tone + '" data-point="' + esc(p.id) + '" title="' + esc(p.id + ' · ' + p.pos + ' · ' + ((r.st || []).join(' / ') || '—') + ' · O₂ ' + (o2 === null ? '—' : o2.toFixed(2) + ' %') + ' · CO₂ ' + (co2 === null ? '—' : co2.toFixed(2) + ' %') + (eth ? ' · C₂H₄ ' + (c2 === null ? '—' : c2.toFixed(3) + ' μL/L') : ' · 换气 ' + (vt === null ? '—' : Math.round(vt) + ' min'))) + '">' +
        '<div class="ga-pt-top"><span class="ga-pt-id">' + esc(p.id) + '</span><span class="ov-chip tone-' + c.tone + '">' + esc(c.short) + '</span></div>' +
        '<div class="ga-pt-mid">' + gaugeO2(o2) +
          '<div class="ga-pt-val"><i>O₂</i><b class="ov-num">' + (o2 === null ? '—' : o2.toFixed(2)) + '</b><span>%</span></div>' +
        '</div>' +
        '<div class="ga-pt-foot">' + foot + '</div>' +
      '</div>';
    }).join('') || '<div class="ov-empty ov-empty-sm"><span class="ov-empty-ico">' + icon('wind') + '</span><b>未配置气体测点</b><span>当前数据模型中没有 kind=gas 的测点。</span></div>';

    var tag = byId('gaConcTag');
    if (tag) {
      tag.textContent = pts.length + ' 测点 · ' + (st.real ? '实机读数' : '演示读数') + ' · 阈值待标定';
      tag.title = '氧气仪表量程 0—10 %，色带 0—2 偏低 / 2—5 正常带 / 5—10 高于正常带；CO₂ >5 % 偏高；C₂H₄ >0.1 μL/L 超限（选配）；以上均为界面示意 / 方案阈值，待试点标定。';
    }
  }

  /* =========================================================
     6. 多测点对比（3 测点 × O₂ / CO₂ / C₂H₄ 横向条形 + 阈值刻度）
     ========================================================= */
  function renderCompare(rows) {
    var el = byId('gaCompare'); if (!el) return;
    var st = getState() || {};
    var eth = isEth();
    var vd = ventDemo();
    var pts = gasPoints();
    var byP = {};
    rows.forEach(function (r) { byP[r.p.id] = r; });

    var metrics = [
      {
        key: 'o2', name: '氧气 O₂', unit: '%', dec: 2, max: 10, thr: 2,
        hint: '正常带 2—5 %',
        bg: 'linear-gradient(90deg,#F6C9C5 0 20%,#CFE0FC 20% 50%,#FFE7BE 50% 100%)',
        grade: function (v) { return gradeO2(v); },
        color: function (t) { return t === 'bad' ? 'linear-gradient(90deg,#F3A29B,#D9534F)' : (t === 'warn' ? 'linear-gradient(90deg,#F5C06A,#D98A0B)' : 'linear-gradient(90deg,#6F9FF5,#2563EB)'); }
      },
      {
        key: 'co2', name: '二氧化碳 CO₂', unit: '%', dec: 2, max: 10, thr: 5,
        hint: '阈值 5 % · 上限 8 %',
        bg: 'linear-gradient(90deg,#D5EEEA 0 50%,#FBD9D6 50% 100%)',
        grade: function (v) { return gradeCo2(v); },
        color: function (t) { return t === 'bad' ? 'linear-gradient(90deg,#F3A29B,#D9534F)' : 'linear-gradient(90deg,#5EC2B5,#0E9384)'; }
      },
      eth ? {
        key: 'c2h4', name: '乙烯 C₂H₄', unit: 'μL/L', dec: 3, max: 0.2, thr: 0.1,
        hint: '阈值 0.1 μL/L',
        bg: 'linear-gradient(90deg,#E3EAF7 0 50%,#FBD9D6 50% 100%)',
        grade: function (v) { return gradeC2(v); },
        color: function (t) { return t === 'bad' ? 'linear-gradient(90deg,#F3A29B,#D9534F)' : 'linear-gradient(90deg,#6F9FF5,#2E7BE0)'; }
      } : {
        key: 'vent', name: '换气周期', unit: 'min', dec: 0, max: 80, thr: vd,
        hint: '示意阈值 ' + vd + ' min',
        bg: 'linear-gradient(90deg,#E3EAF7 0 ' + (vd / 80 * 100).toFixed(1) + '%,#FBD9D6 ' + (vd / 80 * 100).toFixed(1) + '% 100%)',
        grade: function (v) { return gradeVent(v); },
        color: function (t) { return t === 'warn' ? 'linear-gradient(90deg,#F5C06A,#D98A0B)' : 'linear-gradient(90deg,#6F9FF5,#2E7BE0)'; }
      }
    ];

    el.innerHTML = metrics.map(function (m) {
      var thrPct = climb(m.thr / m.max * 100, 0, 100);
      var rowsHtml = pts.map(function (p) {
        var r = byP[p.id];
        var v = r ? num(r.v[m.key]) : null;
        var gr = m.grade(v);
        var w = v === null ? 0 : climb(v / m.max * 100, 0, 100);
        var tone = gr ? gr.tone : 'off';
        var vTxt = v === null ? '—' : v.toFixed(m.dec);
        return '<div class="ga-c-row" title="' + esc(p.id + ' · ' + m.name + ' ' + (v === null ? '— 未接入' : v.toFixed(m.dec) + ' ' + m.unit) + (gr ? ' · ' + gr.txt : '')) + '">' +
          '<span class="ga-c-id">' + esc(p.id) + '</span>' +
          '<span class="ga-c-track" style="background:' + m.bg + '">' +
            '<i class="ga-c-thr" style="left:' + thrPct.toFixed(1) + '%"></i>' +
            (v === null || v <= 0 ? '' : '<i class="ga-c-fill" style="width:' + Math.max(w, 1.5).toFixed(1) + '%;background:' + m.color(tone) + '"></i>') +
          '</span>' +
          '<b class="ov-num ga-c-val" data-tone="' + tone + '">' + vTxt + '</b>' +
        '</div>';
      }).join('');
      return '<div class="ga-c-col" data-k="' + m.key + '">' +
        '<div class="ga-c-h"><b>' + m.name + '</b><span>' + m.unit + '</span><em>' + m.hint + '</em></div>' +
        '<div class="ga-c-rows">' + rowsHtml + '</div>' +
      '</div>';
    }).join('');

    var tag = byId('gaCompareTag');
    if (tag) {
      tag.textContent = pts.length + ' 测点 × 3 指标 · 刻度示意 · 待标定';
      tag.title = '条形长度按各指标量程（O₂ 0—10 %、CO₂ 0—10 %、' + (eth ? 'C₂H₄ 0—0.2 μL/L' : '换气周期 0—80 min') + '）映射；竖线为阈值刻度（方案设定 / 界面示意，待试点标定）。';
    }
    var note = byId('gaCompareNote');
    if (note) {
      note.textContent = '刻度按方案阈值设定（示意 · 待标定）：O₂ 0—10 %（2 %—5 % 正常带，<2 % 偏低、>10 % 偏高）· CO₂ 0—10 %（>5 % 偏高、8 % 上限）· ' +
        (eth ? 'C₂H₄ 0—0.2 μL/L（>0.1 超限，选配）' : '换气周期 0—80 min（>' + vd + ' 替代判定超限，界面示意）') +
        '；' + (st.real ? '实机读数' : '演示读数') + '，未接入显示「—」，不以 0 代替。';
      note.title = note.textContent;
    }
  }

  /* =========================================================
     7. VOC 指标（21VOC 模块 · raw.voc 有效即显示；演示基线 / 模拟补位会如实标注）
     ========================================================= */
  function renderVoc() {
    var el = byId('gaVoc'); if (!el) return;
    var st = getState() || {};
    var vi = vocInfo();
    var v = vi.raw;
    var missTxt = vi.real ? '未接入' : '演示';

    function cell(k, val, unit, sub, dec) {
      var has = vi.ok && val !== null && val !== undefined && val !== '' && isFinite(Number(val));
      return '<div class="ga-voc-cell">' +
        '<div class="ga-v-k">' + k + '</div>' +
        '<div class="ga-v-val">' + (has
          ? '<b class="ov-num">' + Number(val).toFixed(dec) + '</b><span class="ga-v-u">' + unit + '</span>'
          : '<b class="na">—</b><span class="ga-v-u">' + esc(missTxt) + '</span>') + '</div>' +
        '<div class="ga-v-sub">' + sub + '</div>' +
      '</div>';
    }
    var thHas = vi.ok && v.t != null && v.h != null;
    var thCell = '<div class="ga-voc-cell">' +
      '<div class="ga-v-k">模块温湿度</div>' +
      '<div class="ga-v-val">' + (thHas
        ? '<b class="ov-num">' + Number(v.t).toFixed(1) + '</b><span class="ga-v-u">℃ / ' + Number(v.h).toFixed(0) + ' %</span>'
        : '<b class="na">—</b><span class="ga-v-u">' + esc(missTxt) + '</span>') + '</div>' +
      '<div class="ga-v-sub">板载温湿度（含自热，仅参考）</div>' +
    '</div>';

    el.innerHTML =
      cell('VOC（TVOC）', vi.ok ? v.voc : null, 'μg/m³', '参考 ≤600 μg/m³', 0) +
      cell('甲醛 HCHO', vi.ok ? v.hcho : null, 'μg/m³', '参考 ≤80 μg/m³', 0) +
      cell('eCO₂', vi.ok ? v.eco2 : null, 'ppm', '模块估算 · 参考 ≤1000 ppm', 0) +
      thCell;

    var tag = byId('gaVocTag');
    if (tag) {
      tag.textContent = vi.ok ? (vi.sim ? (vi.real ? '21VOC · 模拟补位' : '21VOC · 演示数据') : '21VOC · 实时数据') : (vi.real ? '21VOC · 未接入' : '演示模式 · 未上报');
      tag.title = vi.ok ? (vi.sim ? (vi.real ? '实机帧未携带有效 raw.voc，数值为贴近实机的模拟补位，非实测' : '演示模式：贴近实机的 21VOC 模拟基线，非实测') : '板端 21VOC 模块实机上报')
        : (vi.real ? '实机帧未携带有效 raw.voc（缺失或 ok=false），显示「— / 未接入」' : '演示模式未上报 VOC 数据');
    }
    var note = byId('gaVocNote');
    if (note) {
      note.textContent = '数据来自板端 21VOC 空气质量模块（UART 9600 8N1，GPIO20/GPIO1）主动上报，与温度、能耗同一实时数据帧；' +
        (vi.ok ? (vi.sim ? (vi.real ? '当前实机帧未上报有效 VOC，显示的是贴近实机的模拟补位读数（非实测）' : '当前为演示模式，显示贴近实机的 21VOC 模拟基线（非实测）') : '当前为实机上报读数')
               : (vi.real ? '当前实机帧未上报有效 VOC 数据，显示「—」，不以 0 代替' : '当前为演示模式，未上报 VOC 数据')) +
        '；参考 GB/T 18883-2022 室内空气质量标准（非方案判定阈值）：甲醛 ≤80 μg/m³、TVOC ≤600 μg/m³、CO₂ ≤1000 ppm（1 h 均值）；模块温度受 PCB 自热影响偏高，不作为库温使用。';
      note.title = note.textContent;
    }
  }

  /* =========================================================
     8. 实时报警与通知（气体类）
     ========================================================= */
  function alarmRowHTML(a) {
    var lv = a.lv === 'high' ? 'high' : (a.lv === 'warn' ? 'warn' : 'info');
    var val = a.value === null || a.value === undefined ? '—' : String(a.value);
    if (!isEth() && val.indexOf('乙烯') >= 0) val = '换气周期 58 min（替代判定）';
    var proc = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
    var sig = '声光 ' + (a.siren === '已触发' ? '已触发' : '已静音') + ' · 推送 ' + (a.push || '—') + ' · 持续 ' + (a.dur === null || a.dur === undefined ? '—' : a.dur) + ' min';
    return '<div class="ga-alarm" data-lv="' + lv + '" title="' + esc(a.type + ' · ' + a.point + ' · ' + val + ' · ' + sig) + '">' +
      '<span class="ov-alarm-dot" aria-hidden="true"></span>' +
      '<span class="ga-al-type">' + esc(a.type) + '</span>' +
      '<span class="ga-al-pt">' + esc(a.point) + '</span>' +
      '<span class="ga-al-val">' + esc(val) + '</span>' +
      '<span class="ov-chip tone-' + PROC_TONE[proc] + '">' + PROC_TXT[proc] + '</span>' +
      (proc < 2
        ? '<button type="button" class="ov-ack" data-ga-ack="' + esc(String(a.id)) + '">确认处理</button>'
        : '<span class="ov-ack-done">已闭环</span>') +
    '</div>';
  }
  function renderAlerts() {
    var st = getState() || {};
    var alarms = gasAlarms();
    var pending = 0, doing = 0, done = 0;
    alarms.forEach(function (a) { if (a.proc === 0) pending++; else if (a.proc === 1) doing++; else done++; });
    var active = pending + doing;
    var list = alarms.map(function (a, i) { return { a: a, i: i }; })
      .filter(function (x) { return x.a.proc < 2; })
      .sort(function (x, y) {
        if (x.a.proc !== y.a.proc) return x.a.proc - y.a.proc;
        var rx = lvRank(x.a), ry = lvRank(y.a);
        if (rx !== ry) return rx - ry;
        return x.i - y.i;
      });

    var ctl = byId('gaAlertCtl');
    if (ctl) {
      ctl.innerHTML =
        '<span class="ov-head-count">未闭环 <b>' + active + '</b></span>' +
        '<button type="button" class="ov-btn ov-btn-ghost ga-mini-btn" data-ga-go="alarm" title="进入报警中心查看全部报警"><span>报警中心</span>' + icon('arrow') + '</button>';
    }

    var listEl = byId('gaAlertList');
    if (listEl) {
      if (!list.length) {
        listEl.innerHTML = '<div class="ov-empty ov-empty-sm"><span class="ov-empty-ico">' + icon('check') + '</span><b>当前无未处理气体报警</b><span>' +
          (alarms.length ? ('共 ' + alarms.length + ' 条已处理气体类记录，可在报警中心查看') : '数据源未上报气体类报警事件') + '</span></div>';
      } else {
        listEl.innerHTML = list.map(function (x) { return alarmRowHTML(x.a); }).join('');
      }
    }

    /* 通知与动态：仅取气体测点 G-* 的帧间变化 */
    var ch = st.changes || null;
    var changed = ch ? (ch.changed || []).filter(function (c) { return c && /^G-/.test(String(c.id)); }) : [];
    var news = ch ? (ch.new || []).filter(function (c) { return c && /^G-/.test(String(c.id)); }) : [];
    var cleared = ch ? (ch.cleared || []).filter(function (c) { return c && /^G-/.test(String(c.id)); }) : [];
    var parts = [];
    news.forEach(function (c) { parts.push('新增/升级 ' + c.id + ' ' + c.from + '→' + c.to); });
    cleared.forEach(function (c) { parts.push('恢复 ' + c.id + ' ' + c.from + '→' + c.to); });
    changed.forEach(function (c) {
      if (!c || news.indexOf(c) >= 0 || cleared.indexOf(c) >= 0) return;
      if (c.from === c.to) return; /* 仅为读数漂移（温度项），非气体状态变化 */
      parts.push(c.id + ' ' + c.from + '→' + c.to);
    });
    var nEl = byId('gaNotice');
    if (nEl) {
      if (!ch) nEl.innerHTML = '<span class="ga-nt-k">较上一帧</span>暂无帧间变化记录';
      else if (!parts.length) nEl.innerHTML = '<span class="ga-nt-k">较上一帧</span>无气体状态变化（气体读数在阈值内波动）';
      else {
        var full = '较上一帧 ' + parts.length + ' 处气体状态变化：' + parts.join(' · ');
        nEl.innerHTML = '<span class="ga-nt-k">较上一帧 ' + parts.length + ' 处</span>' + esc(parts.join(' · '));
        nEl.title = full;
      }
    }
  }

  /* =========================================================
     9. 测点明细表 / 气体历史记录（整行页签）
     ========================================================= */
  var tableTab = 'points';
  var HIST_MAX = 6;
  /* 阶段九：图表拾取点（跨重绘保留，范围/数据变化自动失效） */
  var chartPick = -1, chartPickSig = '';
  /* 阶段九：气体历史记录筛选条件（仅作用于历史页签；默认值 = 旧口径「等间隔抽 6 帧」） */
  function histFilterDefault() { return { point: '', tone: '', from: '', to: '', n: HIST_MAX, kw: '', active: false }; }
  var histFilter = histFilterDefault();
  var histFilterOpen = false;
  function hmMin(s) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(s || ''));
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }
  function readHistFilter() {
    var box = byId('gaHistFilter'); if (!box) return;
    function val(k) { var el = box.querySelector('[data-ga-hf="' + k + '"]'); return el ? String(el.value || '') : ''; }
    var hf = {
      point: val('point'), tone: val('tone'), from: val('from'), to: val('to'),
      n: Math.max(1, Math.min(48, Number(val('n')) || HIST_MAX)), kw: val('kw').trim(), active: false
    };
    hf.active = !!(hf.point || hf.tone || hf.from || hf.to || hf.kw || hf.n !== HIST_MAX);
    histFilter = hf;
    schedule();
  }
  function resetHistFilter() {
    histFilter = histFilterDefault();
    var box = byId('gaHistFilter');
    if (box) {
      var els = box.querySelectorAll('[data-ga-hf]');
      for (var i = 0; i < els.length; i++) els[i].value = els[i].getAttribute('data-ga-hf') === 'n' ? String(HIST_MAX) : '';
    }
    schedule();
  }

  function renderPointsTable(rows) {
    var st = getState() || {};
    var eth = isEth();
    var vd = ventDemo();
    var heads = [
      { t: '测点编号' },
      { t: '安装位置' },
      { t: '氧气 O₂ %<div class="ga-th-sub">2%—5% 正常带 · 待标定</div>', num: true },
      { t: '二氧化碳 CO₂ %<div class="ga-th-sub">&gt;5% 偏高 · 待标定</div>', num: true },
      eth
        ? { t: '乙烯 C₂H₄ μL/L<div class="ga-th-sub">&gt;0.1 超限 · 选配</div>', num: true }
        : { t: '换气周期 min<div class="ga-th-sub">&gt;' + vd + ' 示意 · 替代判定</div>', num: true },
      { t: '状态分档<div class="ga-th-sub">方案判定 · 待标定</div>' },
      { t: '越限持续时间<div class="ga-th-sub">' + (st.real ? '实机时长待接入' : '演示值 · 门槛待标定') + '</div>', num: true },
      { t: '更新时间<div class="ga-th-sub">统一时间戳</div>' }
    ];
    byId('gaTableHead').innerHTML = heads.map(function (h) { return '<th' + (h.num ? ' class="num"' : '') + '>' + h.t + '</th>'; }).join('');

    var na = '<span class="ga-val na">— 未接入</span>';
    function cell(v, d, u) {
      return (v === null || v === undefined) ? na : '<span class="ga-val">' + v.toFixed(d) + '</span><span class="ga-u">' + u + '</span>';
    }
    function cellInt(v, u) {
      return (v === null || v === undefined) ? na : '<span class="ga-val">' + Math.round(v) + '</span><span class="ga-u">' + u + '</span>';
    }
    var body = rows.map(function (r) {
      var c = classify(r);
      var dur = c.sev >= 2 ? durationOf(r.p, r.st || []) : 0;
      var durTxt = c.sev >= 2 ? (dur === null ? '—' : dur + ' min') : '—';
      var sts = r.st && r.st.length ? r.st : ['未接入'];
      var chips = sts.map(function (s) { return '<span class="ov-chip tone-' + statusTone(s) + '">' + esc(s) + '</span>'; }).join(' ');
      return '<tr data-tone="' + c.tone + '" data-pt="' + esc(r.p.id) + '">' +
        '<td><span class="ga-pt-id">' + esc(r.p.id) + '</span></td>' +
        '<td><span class="ga-zone-pill">' + esc(gasZone().name) + '</span><span class="ga-pt-pos" title="' + esc(r.p.pos) + '">' + esc(r.p.pos) + '</span></td>' +
        '<td class="num">' + cell(num(r.v.o2), 2, '%') + '</td>' +
        '<td class="num">' + cell(num(r.v.co2), 2, '%') + '</td>' +
        (eth ? '<td class="num">' + cell(num(r.v.c2h4), 3, 'μL/L') + '</td>' : '<td class="num">' + cellInt(num(r.v.vent), 'min') + '</td>') +
        '<td>' + chips + '</td>' +
        '<td class="num"><span class="ga-dur' + (dur ? '' : ' zero') + '">' + durTxt + '</span></td>' +
        '<td><span class="ga-upd">' + esc(updatedOf(r.p)) + '</span></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="8" class="empty">未配置气体测点</td></tr>';
    byId('gaTableBody').innerHTML = body;

    var o2 = meanOf(rows, 'o2'), co2 = meanOf(rows, 'co2');
    var c2 = meanOf(rows, 'c2h4'), vt = meanOf(rows, 'vent');
    var note = byId('gaTableNote');
    if (note) {
      note.textContent = '口径：气体监测区（Z6）' + (rows.length || 3) + ' 个气体测点（G-GA-01~03）；浓度为当前帧测点读数，' +
        (st.real ? '当前为实机数据帧' : '当前为演示读数（非实测）') +
        '；越限持续时长' + (st.real ? '待接入 / 标定，不以演示值代替' : '为演示值（非实测），触发门槛待试点标定') +
        '；' + (eth ? '乙烯为选配，按浓度判定（>0.1 μL/L 超限）' : '当前未配置乙烯传感器，按换气周期替代判定（>' + vd + ' min 为界面示意）') +
        '；三测点均值 O₂ ' + (o2 === null ? '—' : o2.toFixed(2) + ' %') + ' · CO₂ ' + (co2 === null ? '—' : co2.toFixed(2) + ' %') + ' · ' +
        (eth ? 'C₂H₄ ' + (c2 === null ? '—' : c2.toFixed(3) + ' μL/L') : '换气 ' + (vt === null ? '—' : Math.round(vt) + ' min')) + '。';
      note.title = note.textContent;
    }
  }

  function renderHistoryTable() {
    var st = getState() || {};
    var eth = isEth();
    var vd = ventDemo();
    var cfg = getRangeCfg();
    var times = getTimes(cfg);
    var frames = getFrameSlice(cfg);
    var heads = [
      { t: '时间' },
      { t: '氧气 O₂ 均值 %<div class="ga-th-sub">3 测点均值</div>', num: true },
      { t: '二氧化碳 CO₂ 均值 %<div class="ga-th-sub">3 测点均值</div>', num: true },
      eth
        ? { t: '乙烯 C₂H₄ 均值 μL/L<div class="ga-th-sub">3 测点均值 · 选配</div>', num: true }
        : { t: '换气周期均值 min<div class="ga-th-sub">3 测点均值 · 替代判定</div>', num: true },
      { t: '综合状态<div class="ga-th-sub">按均值与方案阈值判定</div>' }
    ];
    byId('gaTableHead').innerHTML = heads.map(function (h) { return '<th' + (h.num ? ' class="num"' : '') + '>' + h.t + '</th>'; }).join('');

    var hf = histFilter;
    var samples = [];
    for (var i = 0; i < frames.length && i < cfg.n; i++) {
      var f = frames[i];
      if (!f || f.blank) continue;
      var src = f;
      if (hf.active && hf.point) {
        var v = f.points ? f.points[hf.point] : null;
        src = { points: {} };
        if (v) src.points[hf.point] = v;
      }
      var g = frameGas(src);
      if (g.o2 === null && g.co2 === null && g.c2h4 === null && g.vent === null) continue;
      var sts = statusesOfAvg(g, eth);
      var tm0 = times[i] || { full: '—' };
      if (hf.active) {
        var mm = hmMin(tm0.full);
        if (hf.from && (mm === null || mm < hmMin(hf.from))) continue;
        if (hf.to && (mm === null || mm > hmMin(hf.to))) continue;
        if (hf.tone && sts.indexOf(hf.tone) < 0) continue;
        if (hf.kw) {
          var hay = [tm0.full, String(g.o2), String(g.co2), String(g.c2h4), String(g.vent), sts.join(' '), hf.point].join(' ');
          if (hay.toLowerCase().indexOf(hf.kw.toLowerCase()) < 0) continue;
        }
      }
      samples.push({ i: i, g: g, sts: sts });
    }
    var limit = hf.active ? hf.n : HIST_MAX;
    var picked = [];
    if (samples.length <= limit) picked = samples.slice();
    else {
      for (var k = 0; k < limit; k++) picked.push(samples[Math.round(k * (samples.length - 1) / (limit - 1))]);
    }
    picked.reverse();

    function naCell() { return '<span class="ga-val na">—</span>'; }
    var rowsHtml = picked.map(function (s) {
      var g = s.g;
      var tm = times[s.i] || { full: '—' };
      var worst = 'ok';
      s.sts.forEach(function (x) { var t = statusTone(x); if (t === 'bad') worst = 'bad'; else if (t === 'warn' && worst !== 'bad') worst = 'warn'; else if (t === 'off' && worst === 'ok') worst = 'off'; });
      var chips = s.sts.map(function (x) { return '<span class="ov-chip tone-' + statusTone(x) + '">' + esc(x) + '</span>'; }).join(' ');
      return '<tr data-tone="' + worst + '">' +
        '<td><span class="ga-h-time">' + esc(tm.full || tm.short || '—') + '</span></td>' +
        '<td class="num">' + (g.o2 === null ? naCell() : '<span class="ga-val">' + g.o2.toFixed(2) + '</span><span class="ga-u">%</span>') + '</td>' +
        '<td class="num">' + (g.co2 === null ? naCell() : '<span class="ga-val">' + g.co2.toFixed(2) + '</span><span class="ga-u">%</span>') + '</td>' +
        (eth
          ? '<td class="num">' + (g.c2h4 === null ? naCell() : '<span class="ga-val">' + g.c2h4.toFixed(3) + '</span><span class="ga-u">μL/L</span>') + '</td>'
          : '<td class="num">' + (g.vent === null ? naCell() : '<span class="ga-val">' + g.vent + '</span><span class="ga-u">min</span>') + '</td>') +
        '<td>' + chips + '</td>' +
      '</tr>';
    }).join('') || (hf.active
      ? '<tr><td colspan="5" class="empty">当前筛选条件下无匹配的气体数据帧，不补造历史记录</td></tr>'
      : '<tr><td colspan="5" class="empty">当前时间范围暂无可用的气体数据帧，不补造历史记录</td></tr>');
    byId('gaTableBody').innerHTML = rowsHtml;

    var note = byId('gaTableNote');
    if (note) {
      if (hf.active) {
        var cond = [];
        if (hf.point) cond.push('测点 ' + hf.point + '（数值为该测点读数，非 3 测点均值）');
        if (hf.tone) cond.push('状态 ' + hf.tone);
        if (hf.from || hf.to) cond.push('时段 ' + (hf.from || '不限') + '～' + (hf.to || '不限'));
        if (hf.kw) cond.push('关键字「' + hf.kw + '」');
        cond.push('条数 ' + limit);
        note.textContent = '口径：气体历史筛选（' + cond.join(' · ') + '），按所选时间范围（' + (cfg.label || ('近 ' + cfg.step * (cfg.n - 1) + ' 分钟')) +
          '）缓存帧共 ' + samples.length + ' 帧符合条件、等间隔抽取 ' + picked.length + ' 帧、按时间倒序；' +
          (st.real ? '仅使用会话内已上报的实机数据帧' : '演示 / 模拟数据帧，非实测历史记录') +
          '；未接入不参与均值，不补 0；筛选仅在前端对现有缓存帧做条件匹配，不新增或修改数据帧；判定阈值待试点标定。';
      } else {
        note.textContent = '口径：按所选时间范围（' + (cfg.label || ('近 ' + cfg.step * (cfg.n - 1) + ' 分钟')) + '）等间隔抽取最近 ' + picked.length + ' 帧、按时间倒序；每帧为 3 个气体测点均值（未接入不参与均值，不补 0）；' +
          (st.real ? '仅使用会话内已上报的实机数据帧（有效 ' + samples.length + ' 帧' + (samples.length < cfg.n ? '，覆盖不足的时段不补造' : '') + '）' : '演示 / 模拟数据帧，非实测历史记录') +
          '；综合状态按均值与方案阈值判定（O₂ <2% 偏低 / >10% 偏高；CO₂ >5% 偏高；' + (eth ? 'C₂H₄ >0.1 μL/L 超限' : '换气周期 >' + vd + ' min 替代判定（示意）') + '；待试点标定）。';
      }
      note.title = note.textContent;
    }
  }

  function renderTable(rows) {
    var isPoints = tableTab !== 'history';
    var tabs = byId('gaTableTabs');
    if (tabs) {
      var bs = tabs.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-ga-tab') === tableTab;
        bs[i].classList.toggle('is-on', on);
        bs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      }
    }
    var title = byId('gaTableTitle'), en = byId('gaTableEn');
    if (title) title.textContent = isPoints ? '测点明细表' : '气体历史记录';
    if (en) en.textContent = isPoints ? 'POINTS' : 'GAS HISTORY';
    var fl = byId('gaHistFilter');
    if (fl) { fl.hidden = isPoints || !histFilterOpen; fl.setAttribute('data-active', histFilter.active ? '1' : '0'); }
    var ft = byId('gaFilterToggle');
    if (ft) {
      ft.hidden = isPoints;
      ft.classList.toggle('is-on', !!histFilterOpen);
      ft.setAttribute('aria-expanded', histFilterOpen ? 'true' : 'false');
    }
    if (isPoints) renderPointsTable(rows); else renderHistoryTable();
    if (fl && !isPoints) {
      var res = fl.querySelector('.ov-hf-res');
      if (res) res.textContent = histFilter.active ? ('筛选已启用 · ' + byId('gaTableBody').children.length + ' 行') : '按所选时间范围等间隔抽 6 帧 · 演示 / 模拟数据帧';
    }
  }

  /* =========================================================
     交互：确认处理、范围/页签切换、重置、跳转
     ========================================================= */
  function ackAlarm(id) {
    var st = getState(); if (!st) return;
    var a = (st.alarms || []).filter(function (x) { return x && String(x.id) === String(id); })[0];
    if (!a) return;
    a.proc = a.proc === 0 ? 1 : 2;
    if (a.proc === 2) a.siren = '静音';
    /* 与旧 renderAlarms 的确认逻辑保持一致：状态写入 ackMap，避免被后续帧重建覆盖 */
    if (!st.ackMap) st.ackMap = {};
    st.ackMap[String(id)] = a.proc;
    try { if (typeof window.renderAlarms === 'function') window.renderAlarms(); } catch (e) {}
    try { if (typeof window.renderKPI === 'function') window.renderKPI(); } catch (e) {}
    schedule();
  }
  function setRange(v) {
    var st = getState(); if (!st || !v) return;
    if (st.range === v) { schedule(); return; }
    st.range = v;
    var sel = byId('selRange'); if (sel) sel.value = v;
    try { if (typeof window.renderCharts === 'function') window.renderCharts(); } catch (e) {}
    try { if (typeof window.renderKPI === 'function') window.renderKPI(); } catch (e) {}
    schedule();
  }
  function resetAll() {
    var st = getState(); if (!st) return;
    st.range = '6h';
    try { if (getBatchList().length) st.batch = getBatchList()[0].id; } catch (e) {}
    st.ethylene = true;
    st.alarmFilter = '全部';
    var sr = byId('selRange'); if (sr) sr.value = '6h';
    var sb = byId('selBatch'); if (sb) sb.value = st.batch;
    var se = byId('selEthylene'); if (se) se.value = 'yes';
    histFilter = histFilterDefault();
    histFilterOpen = false;
    var bx = byId('gaHistFilter');
    if (bx) { var es = bx.querySelectorAll('[data-ga-hf]'); for (var q = 0; q < es.length; q++) es[q].value = es[q].getAttribute('data-ga-hf') === 'n' ? String(HIST_MAX) : ''; }
    try { if (typeof buildSeedFrames === 'function') buildSeedFrames(); } catch (e) {}
    try { if (typeof window.renderAll === 'function') window.renderAll(); } catch (e) {}
    schedule();
  }
  function goTarget(v) {
    if (!v) return;
    if (v === 'alarm') { try { V2.go('alarm'); } catch (e) {} return; }
    var m = /^alarm:(.+)$/.exec(v);
    if (m) { try { V2.go('alarm', {}, { focus: m[1] }); } catch (e) {} }
  }
  function onPageClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var ack = t.closest('[data-ga-ack]');
    if (ack) { e.preventDefault(); ackAlarm(ack.getAttribute('data-ga-ack')); return; }
    /* 阶段九：气体历史记录筛选查询 / 重置（仅作用于已缓存帧） */
    if (t.closest('[data-ga-hq]')) { e.preventDefault(); readHistFilter(); return; }
    if (t.closest('[data-ga-hr]')) { e.preventDefault(); resetHistFilter(); return; }
    if (t.closest('#gaFilterToggle')) { e.preventDefault(); histFilterOpen = !histFilterOpen; schedule(); return; }
    var rb = t.closest('[data-ga-range]');
    if (rb) { e.preventDefault(); setRange(rb.getAttribute('data-ga-range')); return; }
    var tb = t.closest('[data-ga-tab]');
    if (tb) { e.preventDefault(); var tv = tb.getAttribute('data-ga-tab'); if (tv !== tableTab) { tableTab = tv; schedule(); } return; }
    var rst = t.closest('#gaReset');
    if (rst) { e.preventDefault(); resetAll(); return; }
    var go = t.closest('[data-ga-go]');
    if (go) { e.preventDefault(); goTarget(go.getAttribute('data-ga-go')); return; }
  }
  function onPageKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-ga-go][role="button"]')) {
      e.preventDefault();
      goTarget(t.getAttribute('data-ga-go'));
    }
  }

  /* =========================================================
     渲染调度：合并同帧多次调用；仅在气体页激活时绘制
     ========================================================= */
  var mounted = false, dirty = false, rafId = 0, timId = 0, rzT = 0;

  function flush() {
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
    if (timId) { clearTimeout(timId); timId = 0; }
    if (!dirty) return;
    var page = doc.querySelector('.v2-page[data-page="gas"]');
    if (!page) return;
    if (!page.classList.contains('is-active')) return;
    dirty = false;
    try {
      var rows = gasRows();
      renderBanner(rows);
      renderKpis(rows);
      renderTrend(rows);
      renderDevices(rows);
      renderAlerts();
      renderConcentration(rows);
      renderCompare(rows);
      renderVoc();
      renderTable(rows);
      var se = byId('selEthylene'), st = getState();
      if (se && st && se.value !== (st.ethylene ? 'yes' : 'no')) se.value = st.ethylene ? 'yes' : 'no';
    } catch (err) {
      if (window.console && console.error) console.error('[V2 gas]', err);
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
    ['renderAll', 'renderCharts', 'renderKPI', 'renderAlarms', 'renderVoc', 'renderLive', 'renderHistory'].forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__gaWrapped) return;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        schedule();
        return r;
      };
      wrapped.__gaWrapped = true;
      window[name] = wrapped;
    });
  }

  function mount() {
    if (mounted) return;
    var page = doc.querySelector('.v2-page[data-page="gas"]');
    if (!page) return;
    mounted = true;

    /* 原乙烯配置下拉与「重置」并位于新趋势卡头，沿用原 ID 与 change 监听 */
    var ctl = byId('gaTrendCtl');
    var se = byId('selEthylene');
    var rst = byId('gaReset');
    if (ctl && se && !ctl.contains(se)) {
      se.classList.add('ga-sel');
      se.setAttribute('title', '乙烯传感器配置（选配）：已配置按浓度判定，未配置按换气周期替代判定');
      if (rst && rst.parentNode === ctl) ctl.insertBefore(se, rst); else ctl.appendChild(se);
    }

    /* 阶段九：气体历史记录筛选行（仅历史页签显示） */
    var card = byId('gaTableCard'), scr = byId('gaTableScroll');
    var gctl = byId('gaTableCtl');
    if (gctl && !byId('gaFilterToggle')) {
      var gft = doc.createElement('button');
      gft.type = 'button';
      gft.className = 'ov-hf-toggle';
      gft.id = 'gaFilterToggle';
      gft.textContent = '筛选';
      gft.title = '展开 / 收起气体历史筛选条件（测点 · 状态 · 条数 · 时段 · 关键字）';
      gft.setAttribute('aria-expanded', 'false');
      gctl.appendChild(gft);
    }
    if (card && scr && !byId('gaHistFilter')) {
      var gps = gasPoints().map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.id) + '</option>'; }).join('');
      var box = doc.createElement('div');
      box.className = 'ov-hist-filter';
      box.id = 'gaHistFilter';
      box.setAttribute('data-active', '0');
      box.hidden = true;
      box.innerHTML =
        '<span class="ov-hf-k">筛选</span>' +
        '<select class="ov-hf-sel" data-ga-hf="point" aria-label="按测点筛选"><option value="">全部测点</option>' + gps + '</select>' +
        '<select class="ov-hf-sel" data-ga-hf="tone" aria-label="按综合状态筛选"><option value="">全部状态</option><option>正常</option><option>氧气偏低</option><option>氧气偏高</option><option>二氧化碳偏高</option><option>乙烯超限</option><option>换气周期超限</option><option>未接入</option></select>' +
        '<select class="ov-hf-sel" data-ga-hf="n" aria-label="抽取条数"><option value="6">6 帧</option><option value="12">12 帧</option><option value="24">24 帧</option></select>' +
        '<input class="ov-hf-time" type="time" data-ga-hf="from" aria-label="起始时刻" title="起始时刻（HH:MM）"/>' +
        '<input class="ov-hf-time" type="time" data-ga-hf="to" aria-label="结束时刻" title="结束时刻（HH:MM）"/>' +
        '<input class="ov-hf-kw" type="text" data-ga-hf="kw" placeholder="时间/数值/状态" aria-label="关键字"/>' +
        '<button type="button" class="ov-hf-btn is-primary" data-ga-hq title="按当前条件查询已缓存的数据帧">查询</button>' +
        '<button type="button" class="ov-hf-btn" data-ga-hr title="清除筛选，恢复默认 6 帧口径">重置</button>' +
        '<span class="ov-hf-res">按所选时间范围等间隔抽 6 帧 · 演示 / 模拟数据帧</span>';
      card.insertBefore(box, scr);
    }

    page.addEventListener('click', onPageClick);
    page.addEventListener('keydown', onPageKey);
    page.addEventListener('change', function (e) {
      if (e.target && e.target.matches && e.target.matches('[data-ga-hf]')) readHistFilter();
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
    try { mount(); } catch (e) { if (window.console && console.error) console.error('[V2 gas] mount', e); }
    return r;
  };
  V2.gas = { refresh: function () { dirty = true; flush(); } };
})();
