/* =========================================================
   智慧冷链监控平台 V2 · 能耗分析页（阶段五）
   - 库区状态横幅 / 4 个 KPI 标准指标卡 / 整库能耗核心（横纵切换）
   - 历史能耗趋势（分时用电柱 + 累计增量曲线，双轴）
   - 设备运行状态 / 实时报警与通知
   - 设备能耗横向排名 / 能耗构成环形图 / 不同设备能耗对比 / 能耗异常分析
   - 能耗统计明细（沿用旧 #energySum / #energyTbl / #energyNote 与 state.energyMode）
   - 12 列栅格 + 单屏预算；数据只读来自 state / frameSlice / seriesTimes /
     rangeCfg / energyData；实机只认板端上报字段，缺失不补 0、不估算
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
  /* Wh 数值格式（保留 Wh 单位，不换单位；0 显示 0，避免 0.0000） */
  function fmtE(wh) {
    if (wh === null || wh === undefined || !isFinite(Number(wh))) return '—';
    var v = Number(wh), a = Math.abs(v);
    if (a === 0) return '0';
    if (a >= 100) return v.toFixed(0);
    if (a >= 10) return v.toFixed(1);
    if (a >= 1) return v.toFixed(2);
    return v.toFixed(3);
  }
  function sgn(v) { return (v > 0 ? '+' : (v < 0 ? '−' : '')) + fmtE(Math.abs(v)); }
  function niceMax(v) {
    if (!(v > 0)) return 1;
    var e = Math.floor(Math.log(v) / Math.LN10);
    var f = v / Math.pow(10, e);
    var nf = f <= 1 ? 1 : (f <= 1.2 ? 1.2 : (f <= 1.5 ? 1.5 : (f <= 2 ? 2 : (f <= 2.5 ? 2.5 : (f <= 3 ? 3 : (f <= 4 ? 4 : (f <= 5 ? 5 : (f <= 6 ? 6 : (f <= 8 ? 8 : 10)))))))));
    return nf * Math.pow(10, e);
  }

  /* ---------- 内联线性图标 ---------- */
  var ICON = {
    bolt: '<path d="M13 2.8 5.5 13h5l-1 8.2L18 10h-5l0-7.2z" stroke-linejoin="round"/>',
    alert: '<path d="M12 3.5 2.8 19.5h18.4L12 3.5z" stroke-linejoin="round"/><path d="M12 9.5v4.5M12 17h.01"/>',
    plug: '<path d="M9 3.5v4M15 3.5v4M7 7.5h10v3.2a5 5 0 0 1-10 0V7.5z"/><path d="M12 15.7v4.8"/>',
    shield: '<path d="M12 3 4.5 6.2v5.2c0 4.4 3.1 7.4 7.5 8.8 4.4-1.4 7.5-4.4 7.5-8.8V6.2L12 3z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.4"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
    chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 14 3.5-4 3 2.2L18 7"/>',
    trend: '<path d="M3 17l5.5-6 4 3.5L21 6"/><path d="M15.5 6H21v5.5"/>',
    meter: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 14 4-4"/><circle cx="12" cy="14" r="1.4"/>',
    fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-3 1-5 3-5s2 3-1 5"/><path d="M14 12c3 0 5 1 5 3s-3 2-5-1"/><path d="M12 14c0 3-1 5-3 5s-2-3 1-5"/><path d="M10 12c-3 0-5-1-5-3s3-2 5 1"/>',
    toggle: '<rect x="3" y="8" width="18" height="8" rx="4"/><circle cx="16" cy="12" r="2.2"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
    wifi: '<path d="M3.5 9.5a13 13 0 0 1 17 0"/><path d="M6.5 13a8.2 8.2 0 0 1 11 0"/><path d="M9.5 16.4a3.6 3.6 0 0 1 5 0"/><circle cx="12" cy="19.4" r="1"/>',
    arrow: '<path d="M5 12h13"/><path d="m13 6.5 5.5 5.5-5.5 5.5"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[name] || ICON.bolt) + '</svg>';
  }

  var RANGES = [
    { v: '1h', t: '1 小时', title: '近 1 小时' },
    { v: '6h', t: '6 小时', title: '近 6 小时' },
    { v: '24h', t: '24 小时', title: '近 24 小时' },
    { v: 'batch', t: '本批次', title: '本批次全过程' }
  ];
  var MODES = [
    { v: 'day', t: '按日', title: '按日汇总' },
    { v: 'batch', t: '按批次', title: '按批次汇总' },
    { v: 'unit', t: '按单库', title: '按单库汇总' }
  ];
  var DONUT_COLORS = ['#2563EB', '#0FA79B', '#F59E0B', '#8B5CF6'];
  var PROC_TXT = ['未处理', '处理中', '已处理'];
  var PROC_TONE = ['bad', 'warn', 'ok'];

  /* 能耗台数口径：INA219 实测的是单台风扇能耗，整库共 4 台风扇 → 页面所有能耗读数按 4 台风机合计（总体能耗）
     = 单台读数 × FAN_COUNT；单台原值保留在 frameEnergy().single 中，用于展示「单台 × 4 台」换算公式 */
  var FAN_COUNT = (typeof ENERGY_FAN_COUNT === 'number' && ENERGY_FAN_COUNT > 0) ? ENERGY_FAN_COUNT : 4;
  /* 阶段九：图表拾取点与统计表筛选（筛选仅作用于已渲染的演示统计行，不生成新数据） */
  var chartPick = -1, chartPickSig = '';
  function tableFilterDefault() { return { kw: '', from: '', to: '', active: false }; }
  var tableFilter = tableFilterDefault();
  var tableFilterOpen = false;
  function fanTotal(v) {
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return null;
    return +(Number(v) * FAN_COUNT).toFixed(2);
  }

  /* ---------- 既有数据层访问（只读） ---------- */
  function getState() { try { return state; } catch (e) { return null; } }
  function getRows() { try { return allPointRows() || []; } catch (e) { return []; } }
  function getPoints() { try { return POINTS || []; } catch (e) { return []; } }
  function getZones() { try { return ZONES || []; } catch (e) { return []; } }
  function getBatchList() { try { return BATCHES || []; } catch (e) { return []; } }
  function zoneName(id) {
    var z = getZones().filter(function (x) { return x.id === id; })[0];
    return z ? z.name : id;
  }
  function zoneSel() { var st = getState(); return (st && st.zone) || 'ALL'; }
  function getRangeCfg() { try { return rangeCfg(); } catch (e) { return { n: 25, step: 15, label: '近 6 小时' }; } }
  function getTimes(cfg) { try { return seriesTimes(cfg) || []; } catch (e) { return []; } }
  function getFrameSlice(cfg) { try { return frameSlice(cfg) || []; } catch (e) { return []; } }
  function curBatchObj(st) {
    try { var b = currentBatch(); if (b && b.id) return b; } catch (e) {}
    var id = (st && st.batch) || '';
    var list = getBatchList();
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
    return { id: id || '—', name: '—', tons: 0 };
  }

  /* =========================================================
     能耗帧解析（只认实际字段；缺失为 null，不补 0）
     口径：单台风扇实测 × 4 台风机 = 4 台合计（总体能耗）；single 保留单台原值
     - 演示/模拟帧：energy.delta(kWh/帧) × 1000 → Wh；energy.cumulative(kWh)
     - 实机帧：raw.ina {ok,w,wh} / raw.energy {power_kw,compressor,duty,cumulative}
       · 分时用电 Wh：有 power_kw 且 energy.delta 存在 → delta×1000；
         否则 INA219 实测功率 w × 0.25 h（15 min/帧）；均无 → null（计量缺失）
       · 累计电量 Wh：INA219 累计 wh → 否则板端累计表 cumulative×1000 → 否则 null
     ========================================================= */
  function frameEnergy(f, realFlag) {
    var out = {
      bar: null, powerW: null, cumWh: null, cumKwh: null, compressor: null, duty: null,
      inaOk: null, relay: null, fan: null, mode: null, device: null, missMeter: false, valid: false,
      single: { powerW: null, bar: null, cumWh: null }
    };
    if (!f || f.blank) return out;
    var en = f.energy || {};
    var raw = f.raw || {};
    var ina = raw.ina || {};
    var re = raw.energy || {};
    var ctl = raw.control || {};
    var isReal = (f.real === true) || !!realFlag;
    var dKwh = num(en.delta);
    if (isReal) {
      var wIna = (ina.ok && num(ina.w) !== null) ? num(ina.w) : null;
      var wKw = (num(re.power_kw) !== null) ? num(re.power_kw) * 1000 : null;
      var wSingle = wIna !== null ? wIna : wKw;
      var whIna = (ina.ok && num(ina.wh) !== null) ? num(ina.wh) : null;
      var cumK = (num(en.cumulative) !== null) ? num(en.cumulative) : (num(re.cumulative) !== null ? num(re.cumulative) : null);
      var cumSingle = whIna !== null ? whIna : (cumK !== null ? +(cumK * 1000).toFixed(2) : null);
      var barSingle = null;
      if (num(re.power_kw) !== null && dKwh !== null) barSingle = +(dKwh * 1000).toFixed(2);
      else if (wIna !== null) barSingle = +(wIna * 0.25).toFixed(2);
      out.single = { powerW: wSingle, bar: barSingle, cumWh: cumSingle };
      out.powerW = fanTotal(wSingle);
      out.cumKwh = cumK;
      out.cumWh = fanTotal(cumSingle);
      out.bar = fanTotal(barSingle);
      out.inaOk = !!ina.ok;
      out.compressor = (re.compressor === undefined || re.compressor === null) ? null : String(re.compressor);
      out.duty = num(re.duty);
      out.relay = (ctl.relay === true || ctl.relay === false) ? ctl.relay : null;
      out.fan = num(ctl.fan);
      out.mode = (ctl.mode === undefined || ctl.mode === null) ? null : String(ctl.mode);
      out.device = raw.device || null;
      out.missMeter = (out.powerW === null && out.cumWh === null);
      out.valid = true;
    } else {
      var barS = dKwh !== null ? +(dKwh * 1000).toFixed(2) : null;
      var cumKwhS = num(en.cumulative);
      var cumS = cumKwhS !== null ? +(cumKwhS * 1000).toFixed(2) : null;
      out.single = { powerW: null, bar: barS, cumWh: cumS };
      out.bar = fanTotal(barS);
      out.cumKwh = cumKwhS;
      out.cumWh = fanTotal(cumS);
      out.valid = (out.bar !== null) || (out.cumWh !== null);
      /* 演示/模拟帧同样可带 raw.ina / raw.energy / raw.control（与固件同字段），有则展示并标注演示值 */
      out.powerW = (ina.ok && num(ina.w) !== null) ? +num(ina.w).toFixed(2) : null;
      out.inaOk = !!ina.ok;
      out.compressor = (re.compressor === undefined || re.compressor === null) ? null : String(re.compressor);
      out.duty = num(re.duty);
      out.relay = (ctl.relay === true || ctl.relay === false) ? ctl.relay : null;
      out.fan = num(ctl.fan);
      out.mode = (ctl.mode === undefined || ctl.mode === null) ? null : String(ctl.mode);
      out.device = raw.device || null;
      out.zonesOn = Array.isArray(ctl.relay_zones) ? ctl.relay_zones.filter(Boolean).length : null;
    }
    return out;
  }

  /* 区间序列：分时用电 bars（Wh/帧，缺失=null）、累计增量 cum（相对区间首帧，Wh） */
  function seriesOf(cfg) {
    var st = getState() || {};
    var times = getTimes(cfg);
    var frames = getFrameSlice(cfg);
    var n = cfg.n;
    var labels = times.map(function (t) { return t.short; });
    var fulls = times.map(function (t) { return t.full; });
    var bars = [], cum = [], cumAbs = [], powers = [], comps = [];
    var base = null, validCount = 0, nonBlank = 0, miss = 0;
    for (var i = 0; i < n; i++) {
      var f = frames[i];
      if (!f || f.blank) { bars.push(null); cum.push(null); cumAbs.push(null); powers.push(null); comps.push(null); continue; }
      nonBlank++;
      var e = frameEnergy(f, st.real);
      bars.push(e.bar);
      powers.push(e.powerW);
      cumAbs.push(e.cumWh);
      comps.push(e.compressor);
      if (e.cumWh !== null) {
        if (base === null) base = e.cumWh;
        cum.push(+((e.cumWh - base)).toFixed(2));
      } else cum.push(null);
      if (e.bar !== null) validCount++;
      if (st.real && e.missMeter) miss++;
    }
    return {
      cfg: cfg, labels: labels, full: fulls, bars: bars, cum: cum, cumAbs: cumAbs,
      powers: powers, comps: comps, validCount: validCount, nonBlank: nonBlank, miss: miss, real: !!st.real
    };
  }

  /* 区间统计与异常判定（全部由实际帧推导） */
  function statsOf(d) {
    var n = d.bars.length;
    var valid = [];
    for (var i = 0; i < n; i++) {
      if (d.bars[i] !== null && d.bars[i] !== undefined) valid.push({ i: i, v: d.bars[i] });
    }
    var vals = valid.map(function (x) { return x.v; });
    var mean = avg(vals);
    var peak = null, lastIdx = null;
    valid.forEach(function (x) { if (!peak || x.v > peak.v) peak = x; });
    for (var j = n - 1; j >= 0; j--) { if (d.bars[j] !== null && d.bars[j] !== undefined) { lastIdx = j; break; } }
    var spikes = [];
    if (mean !== null && mean > 0) {
      valid.forEach(function (x) { if (x.v > mean * 1.2 + 1e-9) spikes.push(x); });
    }
    var zero = valid.filter(function (x) { return x.v <= 0; });
    var retreat = 0;
    for (var k = 1; k < n; k++) {
      if (d.cumAbs[k] !== null && d.cumAbs[k - 1] !== null && d.cumAbs[k] < d.cumAbs[k - 1] - 0.01) retreat++;
    }
    var compMismatch = 0;
    if (d.real) {
      for (var m = 0; m < n; m++) {
        if (d.comps[m] === 'on' && d.bars[m] !== null && d.bars[m] <= 0) compMismatch++;
      }
    }
    var sum = 0; valid.forEach(function (x) { sum += x.v; });
    return {
      valid: valid, count: valid.length, mean: mean, peak: peak, lastIdx: lastIdx,
      spikes: spikes, zero: zero, retreat: retreat, miss: d.miss, compMismatch: compMismatch,
      total: spikes.length + zero.length + retreat + d.miss, sum: sum
    };
  }

  /* 能耗 / 设备相关报警：断电、探头故障，或测点含 计量/INA/采集终端 */
  function energyAlarms() {
    var st = getState() || {};
    return (st.alarms || []).filter(function (a) {
      if (!a) return false;
      return a.type === '断电' || a.type === '探头故障' || /计量|INA|采集终端/.test(String(a.point || ''));
    });
  }
  function lvRank(a) { return a && a.lv === 'high' ? 0 : (a && a.lv === 'warn' ? 1 : 2); }
  function compWord(c) { return c === 'on' ? '运行中' : (c === 'off' ? '已停机' : '未上报'); }

  /* =========================================================
     1. 库区状态横幅（与总览同口径的库区结论 + 能耗元信息）
     ========================================================= */
  function renderBanner(ctx, rows) {
    var el = byId('enBanner'); if (!el) return;
    var st = ctx.st, d = ctx.d, s = ctx.s, cur = ctx.cur;
    var total = rows.length || getPoints().length || 0;
    var bad = 0, fault = 0, na = 0, mild = 0, low = 0;
    rows.forEach(function (r) {
      var sts = r.st || [];
      var sev = 0;
      sts.forEach(function (x) { var v = (typeof SEVERITY !== 'undefined' && SEVERITY[x]) || 0; if (v > sev) sev = v; });
      if (sts.indexOf('未接入') >= 0) na++;
      else if (sts.indexOf('探头故障') >= 0) fault++;
      else if (sev >= 3) bad++;
      else if (sev === 2) mild++;
      else if (sev === 1) low++;
    });
    var allNa = total > 0 && na >= total;
    var level;
    if (!rows.length || allNa) level = 'offline';
    else if (bad > 0 || fault > 0) level = 'alarm';
    else if (mild > 0 || low > 0) level = 'warn';
    else level = 'ok';

    var pre, word;
    if (level === 'offline') { pre = st.real ? '实机' : '等待'; word = '数据未接入'; }
    else if (st.real) {
      pre = '实机';
      word = (fault > 0 || na >= total) ? '探头故障' : (bad > 0 ? '告警' : ((mild > 0 || low > 0) ? '预警' : '正常运行'));
    } else {
      pre = '预冷中';
      word = (bad > 0 || fault > 0) ? '分区调控' : ((mild > 0 || low > 0) ? '运行预警' : '运行平稳');
    }

    var b = curBatchObj(st);
    var batchId = (st.frame && st.frame.batch) ? String(st.frame.batch) : b.id;
    var list = energyAlarms();
    var active = list.filter(function (a) { return a && a.proc < 2; }).length;
    var srcTone = st.real ? 'ok' : 'sim';
    var cumTxt = cur.cumWh === null ? '—' : fmtE(cur.cumWh) + ' Wh';
    var meta =
      '当前批次 <b>' + esc(batchId) + '</b><i class="ov-dot-sep"></i>' +
      '总体能耗 <b>' + cumTxt + '</b><i class="ov-dot-sep"></i>';
    if (st.real) {
      meta +=
        '总功率 <b>' + (cur.powerW === null ? '—' : cur.powerW.toFixed(1) + ' W') + '</b><i class="ov-dot-sep"></i>' +
        '压缩机 <b>' + (cur.compressor === 'on' ? '运行中' : (cur.compressor === 'off' ? '已停机' : '—')) + '</b>' +
        (cur.duty !== null ? '<i class="ov-dot-sep"></i>占空比 <b>' + cur.duty + '%</b>' : '') +
        '<i class="ov-dot-sep"></i>';
    } else {
      meta +=
        '最新分时用电 <b>' + (s.lastIdx === null ? '—' : fmtE(d.bars[s.lastIdx]) + ' Wh') + '</b><i class="ov-dot-sep"></i>' +
        '区间峰值 <b>' + (s.peak ? fmtE(s.peak.v) + ' Wh' : '—') + '</b><i class="ov-dot-sep"></i>';
    }
    meta += '数据源 <b>' + esc(st.real ? '实机数据帧' : '模拟/演示数据') + '</b>';

    el.setAttribute('data-level', level);
    el.innerHTML =
      '<span class="ov-banner-ico" aria-hidden="true">' + icon(level === 'ok' ? 'shield' : (level === 'offline' ? 'plug' : 'alert')) + '</span>' +
      '<div class="ov-banner-main">' +
        '<div class="ov-banner-line1">' +
          '<span class="ov-banner-pre">' + pre + '</span>' +
          '<strong class="ov-banner-title">' + word + '</strong>' +
          '<span class="ov-tag tone-' + srcTone + '">' + (st.real ? '实机数据' : '演示数据') + '</span>' +
          '<span class="ov-tag tone-cal">判定阈值·待标定</span>' +
        '</div>' +
        '<div class="ov-banner-meta">' + meta + '</div>' +
      '</div>' +
      '<div class="ov-banner-right">' +
        '<div class="ov-banner-time"><span class="ov-btk">最后更新</span><b class="ov-num">' + fmtTimeSafe(st.lastUpdate) + '</b><span class="ov-btd">' + fmtDateSafe(st.lastUpdate) + '</span></div>' +
        '<button type="button" class="ov-btn ov-btn-' + (active > 0 ? 'primary' : 'ghost') + '" data-en-go="alarm">' + icon('bell') + '<span>查看报警' + (active > 0 ? ' · ' + active : '') + '</span></button>' +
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
  function renderKpis(ctx) {
    var el = byId('enKpis'); if (!el) return;
    var st = ctx.st, d = ctx.d, s = ctx.s, cur = ctx.cur;
    var tag = st.real ? '实机' : '演示';

    /* KPI1 总体能耗（单台风扇实测 × 4 台风机合计；核心高亮，汉仪正圆 55 简 / 回退字体链） */
    var cumTag = tag + ' · ' + FAN_COUNT + ' 台风机合计';
    var k1;
    if (cur.cumWh === null) {
      k1 = kpiCard({
        cls: 'en-kpi-cum is-core', icon: 'bolt', label: '总体能耗', tag: cumTag,
        value: '—', unit: '未接入',
        sub: '能耗计量未接入 · 不以 0 值代替',
        subTitle: '总体能耗 = 单台风机读数 × ' + FAN_COUNT + ' 台风机 · 能耗计量未接入 · 不以 0 值代替'
      });
    } else {
      var k1sub = st.real
        ? '板端 INA219 / 累计表 · 目标 −25%—30% 待验证'
        : '演示帧累计（非实测）· 目标 −25%—30% 待验证';
      var singleCumTxt = cur.single && cur.single.cumWh !== null ? fmtE(cur.single.cumWh) : '—';
      k1 = kpiCard({
        cls: 'en-kpi-cum is-core', icon: 'bolt', label: '总体能耗', tag: cumTag,
        value: fmtE(cur.cumWh), unit: 'Wh', sub: k1sub,
        subTitle: '总体能耗 = 单台风机' + (st.real ? ' INA219 实测 ' : '演示帧 ') + singleCumTxt + ' Wh × ' + FAN_COUNT + ' 台风机 = ' + fmtE(cur.cumWh) + ' Wh · ' +
          (st.real ? '批次累计 · 板端 INA219 / 累计表' : '批次累计 · 演示帧累计（非实测）') + ' · 目标 −25%—30% 待验证'
      });
    }

    /* KPI2 最新分时用电 */
    var lastBar = s.lastIdx === null ? null : d.bars[s.lastIdx];
    var lastLb = s.lastIdx === null ? '—' : d.labels[s.lastIdx];
    var k2sub = lastBar === null
      ? '暂无有效分时用电帧'
      : ('最新帧 <b>' + esc(lastLb) + '</b> · 区间均值 <b>' + fmtE(s.mean) + '</b> Wh');
    var k2 = kpiCard({
      cls: 'en-kpi-latest', icon: 'chart', label: '最新分时用电', tag: tag,
      value: lastBar === null ? '—' : fmtE(lastBar), unit: lastBar === null ? '未接入' : 'Wh',
      sub: k2sub, subTitle: k2sub.replace(/<[^>]+>/g, '')
    });

    /* KPI3 分时用电峰值 */
    var ratio = (s.peak && s.mean) ? (s.peak.v / s.mean) : null;
    var k3sub = s.peak
      ? ('峰值时刻 <b>' + esc(d.labels[s.peak.i]) + '</b> · ' + (ratio === null ? '区间均值为 0 · 均值比 —' : '均值×<b>' + ratio.toFixed(2) + '</b>') + ' · 有效帧 <b>' + s.count + '/' + d.cfg.n + '</b>')
      : ('暂无有效分时用电帧 · 有效帧 <b>0/' + d.cfg.n + '</b>');
    var k3 = kpiCard({
      cls: 'en-kpi-peak', icon: 'trend', label: '分时用电峰值', tag: ratio === null ? '—' : ('×' + ratio.toFixed(2)),
      value: s.peak ? fmtE(s.peak.v) : '—', unit: s.peak ? 'Wh' : '未接入',
      sub: k3sub, subTitle: k3sub.replace(/<[^>]+>/g, '')
    });

    /* KPI4 能耗计量在线 */
    var frames = (st.frames && st.frames.length) || 0;
    var k4;
    if (!st.real) {
      k4 = kpiCard({
        cls: 'en-kpi-meter', icon: 'meter', label: '能耗计量在线', tag: '演示',
        value: '演示', unit: '模拟源',
        sub: '模拟数据源 · 未接入真实计量 · 可用帧 <b>' + frames + '</b> 帧',
        subTitle: '模拟数据源 · 未接入真实计量 · 可用帧 ' + frames + ' 帧'
      });
    } else {
      var raw = (st.frame && st.frame.raw) || {};
      var ina = raw.ina || {};
      var online = !!ina.ok;
      var k4sub;
      if (online) {
        k4sub = '总功率 <b>' + (cur.powerW === null ? '—' : cur.powerW.toFixed(1) + ' W') + '</b> · 累计 <b>' + (cur.cumWh === null ? '—' : fmtE(cur.cumWh) + ' Wh') + '</b>';
      } else {
        k4sub = 'INA219 未上报 · 不以 0 代替 · 可用帧 <b>' + frames + '</b> 帧';
      }
      k4 = kpiCard({
        cls: 'en-kpi-meter' + (online ? '' : ' is-off'), icon: 'meter', label: '能耗计量在线', tag: '实机',
        value: online ? '在线' : '未接入', unit: 'INA219',
        sub: k4sub, subTitle: k4sub.replace(/<[^>]+>/g, '')
      });
    }

    el.innerHTML = k1 + k2 + k3 + k4;
  }

  /* =========================================================
     3. 整库能耗核心展示（横纵切换：纵轴时间 × 横向分时用电条形）
     ========================================================= */
  function renderCore(ctx) {
    var st = ctx.st, d = ctx.d, s = ctx.s, cur = ctx.cur;
    var hero = byId('enCoreHero');
    var host = byId('enHChart');
    var note = byId('enCoreNote');
    var rng = byId('enCoreRange');
    var cfg = d.cfg;
    var isNa = cur.cumWh === null;
    var cumIncLast = null;
    for (var i = d.cum.length - 1; i >= 0; i--) { if (d.cum[i] !== null) { cumIncLast = d.cum[i]; break; } }
    var lastBar = s.lastIdx === null ? null : d.bars[s.lastIdx];

    if (rng) rng.textContent = cfg.label + ' · ' + cfg.n + ' 帧（' + cfg.step + ' min/帧）';

    if (hero) {
      var singleWh = (cur.single && cur.single.cumWh !== null && cur.single.cumWh !== undefined) ? cur.single.cumWh : null;
      var formula = isNa
        ? ('总体能耗 = 单台风机读数 × ' + FAN_COUNT + ' 台风机（单台读数未接入）')
        : ('单台 ' + fmtE(singleWh) + ' Wh × ' + FAN_COUNT + ' 台风机');
      var formulaTitle = isNa
        ? ('总体能耗 = 单台风机读数 × ' + FAN_COUNT + ' 台风机 · 当前单台读数未接入，不以 0 代替')
        : ('总体能耗 = 单台风机' + (st.real ? ' INA219 实测 ' : '演示帧 ') + fmtE(singleWh) + ' Wh × ' + FAN_COUNT + ' 台风机 = ' + fmtE(cur.cumWh) + ' Wh');
      hero.innerHTML =
        '<div class="en-core-k">' + icon('bolt') + '<span class="en-core-label">总体能耗</span><span class="en-core-fan">' + FAN_COUNT + ' 台风机合计</span><em class="en-core-k-en">TOTAL ENERGY</em></div>' +
        '<div class="en-core-valline" title="' + esc(formulaTitle) + '"><b class="en-core-val' + (isNa ? ' is-na' : '') + '">' + (isNa ? '—' : fmtE(cur.cumWh)) + '</b><span class="en-core-unit">' + (isNa ? '未接入' : 'Wh') + '</span></div>' +
        '<div class="en-core-formula" title="' + esc(formulaTitle) + '">' + esc(formula) + '</div>' +
        '<div class="en-core-sub" title="' + esc('总体能耗（' + FAN_COUNT + ' 台风机合计）· ' + (st.real ? '板端 INA219 / 累计表' : '演示帧累计（非实测）') + ' · 目标 −25%—30% 待验证') + '">' + (st.real ? '板端 INA219 / 累计表' : '演示帧累计（非实测）') + ' · 目标 −25%—30% <span class="ov-tag tone-cal">待验证</span></div>' +
        '<div class="en-core-stats">' +
          '<div class="en-cstat" title="最新一帧的分时用电量（Wh，4 台风机合计）"><span>最新分时</span><b>' + (lastBar === null ? '—' : fmtE(lastBar)) + '<i>Wh</i></b></div>' +
          '<div class="en-cstat" title="区间内最大单帧分时用电（Wh，4 台风机合计）"><span>区间峰值</span><b>' + (s.peak ? fmtE(s.peak.v) : '—') + '<i>Wh</i></b></div>' +
          '<div class="en-cstat" title="区间内有效分时用电帧 / 总帧数"><span>有效帧</span><b>' + s.count + '<i>/' + cfg.n + '</i></b></div>' +
        '</div>';
    }

    if (host) {
      if (!d.validCount && !(d.cum.some(function (v) { return v !== null; }))) {
        host.innerHTML = '<div class="ov-empty ov-empty-sm en-hc-empty"><span class="ov-empty-ico">' + icon('chart') + '</span><b>暂无可用能耗数据帧</b><span>' +
          (st.real ? '等待板端上报功率 / 电量；未上报不补 0、不绘制虚拟柱。' : '模拟数据源尚未生成数据帧。') + '</span></div>';
      } else {
        var H = Math.max(60, Math.round(host.clientHeight || 0));
        var compact = (window.innerHeight <= 900) || H < 170;
        var rowH = compact ? 12.5 : 15.5;
        var gapY = 1;
        /* 行高 + 行间距都计入，保证每一行完整落在容器内（不出现半行裁剪） */
        var maxRows = Math.max(3, Math.floor((H + gapY) / (rowH + gapY)));
        var n = d.bars.length;
        var start = Math.max(0, n - maxRows);
        var html = '';
        for (var k = n - 1; k >= start; k--) {
          var v = d.bars[k], c = d.cum[k];
          var isNaRow = v === null || v === undefined;
          var isPeak = !isNaRow && s.peak && s.peak.i === k;
          var w = isNaRow ? 0 : Math.max(2, Math.min(100, (v / Math.max(1, s.peak ? s.peak.v : 1)) * 100));
          html += '<div class="en-hrow' + (isPeak ? ' is-peak' : '') + (isNaRow ? ' is-na' : '') + '" data-en-hi="' + k + '">' +
            '<span class="en-ht">' + esc(d.labels[k] || '') + '</span>' +
            '<span class="en-hbar"><i style="width:' + w.toFixed(1) + '%"></i></span>' +
            '<b class="en-hv">' + (isNaRow ? '—' : fmtE(v)) + '</b>' +
          '</div>';
        }
        html += '<div class="ov-tip en-core-tip" role="status"></div>';
        host.innerHTML = html;
      }
      if (host) host.__enPinned = null; /* 重绘后释放旧拾取行引用 */
    }

    if (note) {
      var shown = host ? host.querySelectorAll('.en-hrow').length : 0;
      var winStart = Math.max(0, d.bars.length - shown);
      var peakShown = !!(s.peak && s.peak.i >= winStart);
      if (peakShown) {
        note.textContent = '横纵切换 · 纵轴时间 × 横向分时用电 Wh · 最近 ' + shown + '/' + cfg.n + ' 帧 · 峰值柱橙色 · 悬停明细';
      } else if (s.peak) {
        note.textContent = '横纵切换 · 纵轴时间 × 横向分时用电 Wh · 最近 ' + shown + '/' + cfg.n + ' 帧 · 峰值 ' + d.labels[s.peak.i] + ' ' + fmtE(s.peak.v) + ' Wh 在窗口外';
      } else {
        note.textContent = '横纵切换 · 纵轴时间 × 横向分时用电 Wh · 最近 ' + shown + '/' + cfg.n + ' 帧';
      }
      note.title = '横纵切换：纵轴时间（最新在上）× 横轴分时用电 Wh · 显示最近 ' + shown + ' / ' + cfg.n + ' 帧 · 峰值柱橙色标记 · 悬停查看时刻 / 用电 / 累计' +
        (s.peak && !peakShown ? (' · 区间峰值帧 ' + d.full[s.peak.i] + ' ' + fmtE(s.peak.v) + ' Wh 早于当前显示窗口') : '') +
        ' · 每次读数已按 ' + FAN_COUNT + ' 台风机合计（总体能耗 = 单台风机实测 × ' + FAN_COUNT + ' 台风机）' +
        ' · ' + (st.real ? ('实机有效帧 ' + d.validCount + ' 帧') : '演示/模拟帧（非实测）');
    }
  }

  /* =========================================================
     4. 历史能耗趋势（分时用电圆角柱 + 累计增量面积线，双轴）
     ========================================================= */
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
  function drawTrendChart(host, d) {
    var W = Math.max(260, Math.round(host.clientWidth || 0));
    var H = Math.max(110, Math.round(host.clientHeight || 0));
    var n = d.bars.length;
    var P = { l: 42, r: 42, t: 14, b: 22 };
    var iw = W - P.l - P.r, ih = H - P.t - P.b;
    if (iw < 50 || ih < 30) return;

    var bVals = d.bars.filter(function (v) { return v !== null; });
    var cVals = d.cum.filter(function (v) { return v !== null; });
    var lMax = niceMax(bVals.length ? Math.max.apply(null, bVals) : 0);
    var rMax = niceMax(cVals.length ? Math.max.apply(null, cVals) : 0);
    if (!(lMax > 0)) lMax = 1;
    if (!(rMax > 0)) rMax = 1;
    var X = function (i) { return P.l + iw * (n <= 1 ? 0.5 : i / (n - 1)); };
    var YB = function (v) { return P.t + ih * (1 - v / lMax); };
    var YC = function (v) { return P.t + ih * (1 - v / rMax); };
    var baseY = P.t + ih;
    var parts = [];
    parts.push('<defs><linearGradient id="enGradC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0FA79B" stop-opacity=".24"/><stop offset="1" stop-color="#0FA79B" stop-opacity="0"/></linearGradient></defs>');

    for (var k = 0; k <= 3; k++) {
      var gy = P.t + ih * k / 3;
      var lv = lMax * (1 - k / 3), rv = rMax * (1 - k / 3);
      parts.push('<line x1="' + P.l + '" y1="' + gy.toFixed(1) + '" x2="' + (W - P.r) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(15,30,51,.06)" stroke-width="1"/>');
      parts.push('<text x="' + (P.l - 6) + '" y="' + (gy + 3.4).toFixed(1) + '" text-anchor="end" class="ov-axis">' + fmtE(lv) + '</text>');
      parts.push('<text x="' + (W - P.r + 6) + '" y="' + (gy + 3.4).toFixed(1) + '" text-anchor="start" class="ov-axis">' + fmtE(rv) + '</text>');
    }
    /* 轴单位由图例给出（「Wh · 左轴」「Wh · 右轴」），坐标区不再叠加单位文字，避免与顶部刻度重叠 */

    /* 分时用电柱（圆角，左轴） */
    var gap = n > 1 ? iw / (n - 1) : iw;
    var bw = Math.max(3, Math.min(14, gap * 0.56));
    for (var i = 0; i < n; i++) {
      if (d.bars[i] === null || d.bars[i] === undefined) continue;
      var bx = X(i), by = YB(d.bars[i]);
      var bh = Math.max(1, baseY - by);
      parts.push('<rect class="en-bar" x="' + (bx - bw / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="' + Math.min(3, bw / 2).toFixed(1) + '" fill="#60A5FA"/>');
    }
    /* 累计增量面积 + 线（右轴） */
    segsOf(d.cum).forEach(function (seg) {
      if (seg.length >= 2) {
        var ld = seg.map(function (ii, kk) { return (kk ? 'L' : 'M') + X(ii).toFixed(1) + ',' + YC(d.cum[ii]).toFixed(1); }).join(' ');
        var ad = ld + ' L' + X(seg[seg.length - 1]).toFixed(1) + ',' + baseY.toFixed(1) + ' L' + X(seg[0]).toFixed(1) + ',' + baseY.toFixed(1) + ' Z';
        parts.push('<path d="' + ad + '" fill="url(#enGradC)"/>');
        parts.push('<path d="' + ld + '" fill="none" stroke="#0FA79B" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>');
      }
      if (seg.length === 1) {
        parts.push('<circle cx="' + X(seg[0]).toFixed(1) + '" cy="' + YC(d.cum[seg[0]]).toFixed(1) + '" r="3" fill="#fff" stroke="#0FA79B" stroke-width="2"/>');
      }
    });
    for (var ti = n - 1; ti >= 0; ti--) {
      if (d.cum[ti] !== null) {
        parts.push('<circle cx="' + X(ti).toFixed(1) + '" cy="' + YC(d.cum[ti]).toFixed(1) + '" r="5.5" fill="#0FA79B" opacity=".14"/><circle cx="' + X(ti).toFixed(1) + '" cy="' + YC(d.cum[ti]).toFixed(1) + '" r="3" fill="#fff" stroke="#0FA79B" stroke-width="2"/>');
        break;
      }
    }
    /* 横轴时间标签 */
    var step = Math.max(1, Math.ceil(n / 6));
    for (var xi = 0; xi < n; xi += step) {
      var lb = d.labels[xi]; if (!lb) continue;
      var anchor = xi === 0 ? 'start' : (xi + step >= n ? 'end' : 'middle');
      parts.push('<text x="' + X(xi).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="' + anchor + '" class="ov-axis ov-axis-x">' + esc(lb) + '</text>');
    }
    if (n > 1 && (n - 1) % step !== 0) {
      parts.push('<text x="' + X(n - 1).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="end" class="ov-axis ov-axis-x">' + esc(d.labels[n - 1] || '') + '</text>');
    }

    host.innerHTML =
      '<svg class="ov-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="历史能耗趋势：分时用电（左轴 Wh）与累计增量（右轴 Wh）">' +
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
    var sig = (d.labels || []).length + '|' + (d.labels || []).join(',') + '|' + (d.real ? 'real' : 'sim');
    if (chartPickSig !== sig) { chartPick = -1; chartPickSig = sig; }
    var pickIdx = chartPick >= 0 && chartPick < n ? chartPick : -1;
    function paint(idx) {
      var x = X(idx);
      cross.setAttribute('x1', x.toFixed(1)); cross.setAttribute('x2', x.toFixed(1)); cross.style.display = '';
      var h = '';
      if (d.cum[idx] !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YC(d.cum[idx]).toFixed(1) + '" r="3.8" fill="#fff" stroke="#0FA79B" stroke-width="2"/>';
      if (d.bars[idx] !== null && d.bars[idx] !== undefined) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YB(d.bars[idx]).toFixed(1) + '" r="3.4" fill="#fff" stroke="#2563EB" stroke-width="2"/>';
      hov.innerHTML = h;
      tip.innerHTML =
        '<div class="ov-tip-t">' + esc(d.full[idx] || d.labels[idx] || '') + '</div>' +
        '<div class="ov-tip-r"><i style="background:#60A5FA"></i><span>分时用电</span><b>' + (d.bars[idx] === null || d.bars[idx] === undefined ? '—' : fmtE(d.bars[idx]) + ' Wh') + '</b></div>' +
        '<div class="ov-tip-r"><i style="background:#0FA79B"></i><span>累计增量</span><b>' + (d.cum[idx] === null ? '—' : fmtE(d.cum[idx]) + ' Wh') + '</b></div>' +
        (d.real ? '<div class="ov-tip-r"><i style="background:#94A3B8"></i><span>总功率 / 累计表</span><b>' + (d.powers[idx] === null || d.powers[idx] === undefined ? '—' : d.powers[idx].toFixed(1) + ' W') + '</b></div>' : '') +
        (pickIdx >= 0 ? '<div class="ov-tip-pick">已拾取数据点 · 按 Esc 取消</div>' : '');
      tip.setAttribute('data-idx', String(idx));
      tip.style.display = 'block';
    }
    function place(e) {
      var hr = host.getBoundingClientRect();
      var tx = Math.min(hr.width - 166, Math.max(6, e.clientX - hr.left + 14));
      var ty = Math.max(4, Math.min(hr.height - (d.real ? 100 : 80), e.clientY - hr.top - 10));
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

  function renderTrend(ctx) {
    var st = ctx.st, d = ctx.d, s = ctx.s, cur = ctx.cur, cfg = d.cfg;
    var hasB = d.bars.some(function (v) { return v !== null; });
    var hasC = d.cum.some(function (v) { return v !== null; });
    var lastBar = s.lastIdx === null ? null : d.bars[s.lastIdx];
    var lastCum = null;
    for (var i = d.cum.length - 1; i >= 0; i--) { if (d.cum[i] !== null) { lastCum = d.cum[i]; break; } }

    /* 范围分段高亮 */
    var seg = byId('enRangeSeg');
    if (seg) {
      var bs = seg.querySelectorAll('button');
      for (var k = 0; k < bs.length; k++) {
        var on = bs[k].getAttribute('data-en-range') === (st.range || '6h');
        bs[k].classList.toggle('is-on', on);
        bs[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }

    /* 图例 + 当前读数 */
    var legend = byId('enLegend');
    if (legend) {
      legend.classList.toggle('is-real', !!st.real);
      var lh = '<div class="ov-lg-items">' +
        '<span class="ov-lg"><i class="ov-sw en-sw-bar"></i>分时用电<em>Wh · 左轴</em></span>' +
        '<span class="ov-lg"><i class="ov-sw" style="background:#0FA79B"></i>累计增量<em>Wh · 右轴</em></span>' +
        '</div>';
      lh += '<div class="ov-now">' +
        '<span class="ov-now-item"><span class="ov-now-k">最新分时</span><b class="ov-num">' + (lastBar === null ? '—' : fmtE(lastBar)) + '</b><span class="ov-now-u">Wh</span></span>' +
        '<span class="ov-now-item"><span class="ov-now-k">累计增量</span><b class="ov-num">' + (lastCum === null ? '—' : fmtE(lastCum)) + '</b><span class="ov-now-u">Wh</span></span>' +
        (st.real ? '<span class="ov-now-item"><span class="ov-now-k">总功率</span><b class="ov-num">' + (cur.powerW === null ? '—' : cur.powerW.toFixed(1)) + '</b><span class="ov-now-u">W</span></span>' : '') +
        '</div>';
      legend.innerHTML = lh;
    }

    /* 说明行 */
    var note = byId('enTrendNote');
    if (note) {
      var bits = [];
      bits.push(cfg.label + ' · ' + cfg.n + ' 帧（' + cfg.step + ' min/帧）');
      if (!hasB && !hasC) bits.push('暂无可用能耗数据帧，不补造曲线');
      else if (st.real) bits.push('实机有效帧 ' + d.validCount + '/' + cfg.n + ' 帧');
      else bits.push('演示曲线（非实测）');
      bits.push('分时 Wh · 累计增量 Wh/相对首帧');
      note.textContent = bits.join(' · ');
      note.title = '范围：' + cfg.label + ' · ' + cfg.n + ' 帧（' + cfg.step + ' min/帧） · ' +
        (st.real ? ('实机有效帧 ' + d.validCount + ' 帧' + (d.validCount < cfg.n ? '（会话跨度不足 ' + cfg.n + ' 帧，未覆盖时段留空）' : '')) : '演示/模拟曲线（非实测）') +
        ' · 分时用电=各帧用电量(Wh)，累计增量=相对区间首帧累计表差值(Wh) · 全部读数按 ' + FAN_COUNT + ' 台风机合计（单台实测 × ' + FAN_COUNT + '）· 目标 −25%—30% 待试点验证';
    }

    var host = byId('enTrendChart'); if (!host) return;
    if (!hasB && !hasC) {
      host.innerHTML = '<div class="ov-empty"><span class="ov-empty-ico">' + icon('chart') + '</span><b>暂无可用的能耗数据帧</b><span>' +
        (st.real ? '等待板端上报功率 / 电量；未上报 / 断线帧显示「—」，不以 0 代替、不绘制虚拟曲线。' : '模拟数据源尚未生成数据帧。') +
        '</span></div>';
      return;
    }
    drawTrendChart(host, d);
  }

  /* =========================================================
     5. 设备运行状态（INA219 / 压缩机 / 控制输出 / 采集终端 / 链路）
     ========================================================= */
  function renderDevices(ctx) {
    var el = byId('enDevList'); if (!el) return;
    var st = ctx.st, cur = ctx.cur;
    var raw = (st.frame && st.frame.raw) || {};
    var ina = raw.ina || {};
    var re = raw.energy || {};
    var ctl = raw.control || {};
    var dev = raw.device || {};

    var rows = [];
    /* 能耗计量 */
    if (!st.real) {
      rows.push({
        icon: 'meter', name: '能耗计量 INA219', tone: 'sim', txt: '演示值',
        sub: '累计 ' + (cur.cumWh === null ? '—' : fmtE(cur.cumWh) + ' Wh') + ' · 模拟源 · 非实测'
      });
    } else if (ina.ok) {
      rows.push({
        icon: 'meter', name: '能耗计量 INA219', tone: 'ok', txt: '在线',
        sub: '功率 ' + (cur.powerW === null ? '—' : cur.powerW.toFixed(1) + ' W') + ' · 累计 ' + (cur.cumWh === null ? '—' : fmtE(cur.cumWh) + ' Wh')
      });
    } else {
      rows.push({
        icon: 'meter', name: '能耗计量 INA219', tone: 'off', txt: '未接入',
        sub: 'ina.ok=false · 不以 0 代替'
      });
    }

    /* 压缩机 */
    if (!st.real) {
      if (cur.compressor !== null || cur.duty !== null) {
        var compS = cur.compressor;
        rows.push({
          icon: 'fan', name: '压缩机', tone: compS === 'on' ? 'info' : 'off', txt: '演示值',
          sub: (compS === 'on' ? '运行中' : (compS === 'off' ? '已停机' : '—')) + ' · 占空比 ' + (cur.duty === null ? '—' : cur.duty + '%') + ' · 单台 ' + (cur.powerW === null ? '—' : cur.powerW.toFixed(2) + ' W')
        });
      } else {
        rows.push({ icon: 'fan', name: '压缩机', tone: 'off', txt: '未接入', sub: '仅实机板端上报压缩机状态 / 占空比' });
      }
    } else {
      var comp = cur.compressor;
      var cTxt = comp === 'on' ? '运行中' : (comp === 'off' ? '已停机' : '—');
      rows.push({
        icon: 'fan', name: '压缩机', tone: comp === 'on' ? 'info' : (comp === 'off' ? 'off' : 'off'), txt: cTxt,
        sub: '占空比 ' + (cur.duty === null ? '—' : cur.duty + '%') + ' · 功率 ' + (cur.powerW === null ? '—' : cur.powerW.toFixed(1) + ' W') + ' · 板端实时'
      });
    }

    /* 控制输出 */
    if (!st.real) {
      if (cur.relay !== null || cur.fan !== null || cur.mode !== null) {
        rows.push({
          icon: 'toggle', name: '控制输出', tone: cur.relay === true ? 'info' : 'off',
          txt: '演示值',
          sub: (cur.relay === true ? '继电器吸合' : (cur.relay === false ? '继电器断开' : '—')) + ' · 分区开 ' + (cur.zonesOn === null ? '—' : cur.zonesOn + '/4') + ' · 风扇 ' + (cur.fan === null ? '—' : cur.fan) + (cur.mode ? ' · ' + cur.mode : '')
        });
      } else {
        rows.push({ icon: 'toggle', name: '控制输出', tone: 'off', txt: '未接入', sub: '仅实机板端上报继电器 / 风扇 / 模式' });
      }
    } else {
      var relay = cur.relay, fan = cur.fan, mode = cur.mode;
      rows.push({
        icon: 'toggle', name: '控制输出', tone: relay === true ? 'info' : 'off',
        txt: relay === true ? '继电器吸合' : (relay === false ? '继电器断开' : '— 未上报'),
        sub: '风扇 ' + (fan === null ? '—' : fan + ' 档') + ' · 模式 ' + (mode || '—') + ' · 板端控制'
      });
    }

    /* 采集终端 */
    if (st.real && (dev.id || dev.name || dev.online !== undefined)) {
      var on = dev.online === true;
      rows.push({
        icon: 'cpu', name: '采集终端', tone: on ? 'ok' : (dev.online === false ? 'bad' : 'off'),
        txt: on ? '在线' : (dev.online === false ? '离线' : '—'),
        sub: (dev.name || dev.id || '采集终端') + (num(dev.rssi) !== null ? ' · RSSI ' + num(dev.rssi) + ' dBm' : '') + (dev.ip ? ' · ' + dev.ip : '')
      });
    } else if (!st.real) {
      var devS = cur.device || {};
      rows.push({
        icon: 'cpu', name: '采集终端', tone: 'sim', txt: '模拟源',
        sub: (devS.name || devS.id || '模拟数据源') + (devS.ip ? ' · ' + devS.ip : '') + ' · 未连接实机'
      });
    } else {
      rows.push({ icon: 'cpu', name: '采集终端', tone: 'off', txt: '未知', sub: '当前帧未上报终端信息' });
    }

    /* 数据链路 */
    var sim = !st.real, proto = '';
    try {
      if (typeof Conn !== 'undefined' && Conn.cfg) {
        sim = Conn.cfg.dataSource === 'simulation';
        proto = String(Conn.cfg.protocol || Conn.cfg.dataSource || '');
      }
    } catch (e) {}
    var frames = (st.frames && st.frames.length) || 0;
    if (!st.real || sim) {
      rows.push({ icon: 'wifi', name: '数据链路', tone: 'sim', txt: '模拟数据源', sub: '演示/模拟数据 · 非实测 · 可用帧 ' + frames + ' 帧' });
    } else if (st.connStatus === 'connected') {
      rows.push({ icon: 'wifi', name: '数据链路', tone: 'ok', txt: '已连接', sub: (proto || 'hardware') + ' · 可用帧 ' + frames + ' 帧' });
    } else if (st.connStatus === 'connecting') {
      rows.push({ icon: 'wifi', name: '数据链路', tone: 'warn', txt: '连接中', sub: '等待数据源握手' });
    } else if (st.connStatus === 'error') {
      rows.push({ icon: 'wifi', name: '数据链路', tone: 'bad', txt: '连接失败', sub: '请检查热点与连接配置' });
    } else {
      rows.push({ icon: 'wifi', name: '数据链路', tone: 'off', txt: '未连接', sub: '等待数据源接入' });
    }

    el.innerHTML = rows.map(function (dv) {
      return '<div class="ov-dev en-devrow" data-tone="' + dv.tone + '" title="' + esc(dv.name + ' · ' + dv.txt + ' · ' + dv.sub) + '">' +
        '<span class="ov-dev-ico" aria-hidden="true">' + icon(dv.icon) + '</span>' +
        '<span class="ov-dev-main"><span class="ov-dev-name">' + esc(dv.name) + '</span><span class="ov-dev-sub">' + esc(dv.sub) + '</span></span>' +
        '<span class="ov-dev-side"><span class="ov-chip tone-' + dv.tone + '">' + esc(dv.txt) + '</span></span>' +
      '</div>';
    }).join('');

    var tag = byId('enDevTag');
    if (tag) {
      var c = {};
      rows.forEach(function (r) { c[r.tone] = (c[r.tone] || 0) + 1; });
      var parts = [];
      if (c.ok) parts.push('在线 ' + c.ok);
      if (c.info) parts.push('运行 ' + c.info);
      if (c.sim) parts.push('演示 ' + c.sim);
      if (c.warn) parts.push('关注 ' + c.warn);
      if (c.bad) parts.push('异常 ' + c.bad);
      if (c.off) parts.push('未接入 ' + c.off);
      tag.textContent = parts.join(' · ');
      tag.title = '由当前帧 raw.ina / raw.energy / raw.control / raw.device 与连接状态推导：未上报显示未接入，不以 0 代替';
    }
  }

  /* =========================================================
     6. 实时报警与通知（断电 / 探头故障 / 计量相关 + 能耗帧间动态）
     ========================================================= */
  function alarmRowHTML(a) {
    var lv = a.lv === 'high' ? 'high' : (a.lv === 'warn' ? 'warn' : 'info');
    var val = a.value === null || a.value === undefined ? '—' : String(a.value);
    var proc = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
    var sig = '声光 ' + (a.siren === '已触发' ? '已触发' : '已静音') + ' · 推送 ' + (a.push || '—') + ' · 持续 ' + (a.dur === null || a.dur === undefined ? '—' : a.dur) + ' min';
    return '<div class="en-alarm" data-lv="' + lv + '" title="' + esc(a.type + ' · ' + a.point + ' · ' + val + ' · ' + sig) + '">' +
      '<span class="ov-alarm-dot" aria-hidden="true"></span>' +
      '<span class="en-al-type">' + esc(a.type) + '</span>' +
      '<span class="en-al-pt">' + esc(a.point) + '</span>' +
      '<span class="en-al-val">' + esc(val) + '</span>' +
      '<span class="ov-chip tone-' + PROC_TONE[proc] + '">' + PROC_TXT[proc] + '</span>' +
      (proc < 2
        ? '<button type="button" class="ov-ack" data-en-ack="' + esc(String(a.id)) + '">确认处理</button>'
        : '<span class="ov-ack-done">已闭环</span>') +
    '</div>';
  }
  function renderAlerts(ctx) {
    var st = ctx.st;
    var all = energyAlarms();
    var pending = 0, doing = 0, done = 0;
    all.forEach(function (a) { if (a.proc === 0) pending++; else if (a.proc === 1) doing++; else done++; });
    var active = pending + doing;
    var list = all.map(function (a, i) { return { a: a, i: i }; })
      .filter(function (x) { return x.a.proc < 2; })
      .sort(function (x, y) {
        if (x.a.proc !== y.a.proc) return x.a.proc - y.a.proc;
        var rx = lvRank(x.a), ry = lvRank(y.a);
        if (rx !== ry) return rx - ry;
        return x.i - y.i;
      });

    var ctl = byId('enAlertCtl');
    if (ctl) {
      ctl.innerHTML =
        '<span class="ov-head-count">未闭环 <b>' + active + '</b></span>' +
        '<button type="button" class="ov-btn ov-btn-ghost en-mini-btn" data-en-go="alarm" title="进入报警中心查看全部报警"><span>报警中心</span>' + icon('arrow') + '</button>';
    }

    var listEl = byId('enAlertList');
    if (listEl) {
      if (!list.length) {
        listEl.innerHTML = '<div class="ov-empty ov-empty-sm en-empty"><span class="ov-empty-ico">' + icon('check') + '</span><b>当前无能耗 / 设备类未闭环报警</b><span>' +
          (all.length ? ('共 ' + all.length + ' 条已处理记录，可在报警中心查看') : '数据源未上报断电 / 探头故障 / 计量类报警事件') + '</span></div>';
      } else {
        listEl.innerHTML = list.map(function (x) { return alarmRowHTML(x.a); }).join('');
      }
    }

    /* 能耗动态：最近两帧的能耗字段差值（全部来自实际帧） */
    var nEl = byId('enNotice');
    if (nEl) {
      var curF = st.frame, prevF = st.prevFrame;
      var parts = [];
      var hint = '';
      if (!curF) hint = '暂无能耗数据帧';
      else if (!prevF || prevF.blank || !prevF.energy) hint = '首帧已接收，暂无上一帧能耗对比';
      else {
        var a = frameEnergy(prevF, st.real), b = frameEnergy(curF, st.real);
        if (a.bar !== null && b.bar !== null) {
          var db = b.bar - a.bar;
          if (Math.abs(db) >= 0.05) parts.push('分时用电 ' + sgn(db) + ' Wh');
        }
        if (a.cumWh !== null && b.cumWh !== null) {
          var dc = b.cumWh - a.cumWh;
          if (Math.abs(dc) >= 0.05) parts.push('累计 ' + sgn(dc) + ' Wh');
        }
        if (st.real) {
          if (a.compressor !== b.compressor && b.compressor !== null) parts.push('压缩机 ' + compWord(a.compressor) + '→' + compWord(b.compressor));
          if (a.powerW !== null && b.powerW !== null) {
            var dp = b.powerW - a.powerW;
            if (Math.abs(dp) >= 0.5) parts.push('功率 ' + (dp > 0 ? '+' : '−') + Math.abs(dp).toFixed(1) + ' W');
          }
        }
        if (!parts.length) hint = '无显著能耗变化（阈值内波动）';
      }
      if (hint) nEl.innerHTML = '<span class="en-nt-k">能耗动态</span>' + esc(hint);
      else {
        var txt = '较上一帧 ' + parts.length + ' 处：' + parts.join(' · ');
        nEl.innerHTML = '<span class="en-nt-k">能耗动态</span>' + esc(txt);
      }
      nEl.title = nEl.textContent + ' · 能耗读数已按 ' + FAN_COUNT + ' 台风机合计';
    }
  }

  /* =========================================================
     7. 设备能耗横向排名 / 能耗构成环形图 / 不同设备能耗对比
        数据：旧能耗统计「按单库」口径（energyData('unit')）
        演示模式：演示统计（非实测）；实机：板端无分项计量 → 明确空态
     ========================================================= */
  function unitRows() {
    try {
      if (typeof energyData !== 'function') return [];
      var d = energyData('unit');
      var rows = (d && d.rows) || [];
      return rows.map(function (r) {
        return { name: String(r[0] || ''), cfg: String(r[1] || ''), hours: num(r[2]), kwh: num(r[3]), unit: num(r[4]) };
      });
    } catch (e) { return []; }
  }
  function emptyHTML(title, text) {
    return '<div class="ov-empty en-empty"><span class="ov-empty-ico">' + icon('plug') + '</span><b>' + esc(title) + '</b><span>' + esc(text) + '</span></div>';
  }
  var NO_SPLIT_TXT = '板端仅提供 INA219 单台风扇电量（页面已按 4 台风机合计），未提供分设备 / 分单库用电计量；不以估算值代替。';

  function renderRank(ctx) {
    var st = ctx.st;
    var host = byId('enRank'); if (!host) return;
    var tag = byId('enRankTag');
    var note = byId('enRankNote');
    if (st.real) {
      host.innerHTML = emptyHTML('分项计量未接入', NO_SPLIT_TXT);
      if (tag) tag.textContent = '实机 · 无分项';
      if (note) note.textContent = '实机模式：板端仅整库单点计量；分设备排名不使用估算值填充。';
      return;
    }
    var rows = unitRows();
    if (!rows.length) { host.innerHTML = emptyHTML('暂无单库统计数据', '能耗统计未返回按单库口径数据。'); if (tag) tag.textContent = '演示 · 无数据'; return; }
    var sorted = rows.slice().sort(function (a, b) { return (b.kwh || 0) - (a.kwh || 0); });
    var maxK = 0; sorted.forEach(function (r) { if ((r.kwh || 0) > maxK) maxK = r.kwh; });
    if (!(maxK > 0)) maxK = 1;
    var total = 0; sorted.forEach(function (r) { total += (r.kwh || 0); });
    host.innerHTML = '<div class="en-rank-list">' + sorted.map(function (r, i) {
      var w = Math.max(3, Math.min(100, (r.kwh || 0) / maxK * 100));
      var pct = total > 0 ? ((r.kwh || 0) / total * 100) : 0;
      return '<div class="en-rank-row' + (i === 0 ? ' is-top' : '') + '" data-en-dev="' + esc(r.name) + '" title="' + esc(r.name + ' · 用电量 ' + (r.kwh === null ? '—' : r.kwh.toFixed(1) + ' kWh') + ' · 占比 ' + pct.toFixed(1) + '%（演示统计）') + '">' +
        '<span class="en-rk-no">' + (i + 1) + '</span>' +
        '<span class="en-rk-name">' + esc(r.name) + '</span>' +
        '<span class="en-rk-track"><i style="width:' + w.toFixed(1) + '%"></i></span>' +
        '<b class="en-rk-val">' + (r.kwh === null ? '—' : r.kwh.toFixed(1)) + '</b><span class="en-rk-u">kWh</span>' +
      '</div>';
    }).join('') + '</div>';
    if (tag) tag.textContent = '按单库 · 演示统计';
    if (note) {
      note.textContent = '按单库用电量 kWh 降序 · 演示统计（非实测）';
      note.title = '口径：按单库「用电量 kWh」降序排名（能耗统计 · 按单库口径 · 演示统计，非实测分项计量）。';
    }
  }

  function renderDonut(ctx) {
    var st = ctx.st;
    var host = byId('enDonut'); if (!host) return;
    var tag = byId('enDonutTag');
    var note = byId('enDonutNote');
    if (st.real) {
      host.innerHTML = emptyHTML('无分项用电构成', '仅整库单点总计量，无分设备 / 分单库电量构成；不使用估算比例。');
      if (tag) tag.textContent = '实机 · 无分项';
      if (note) note.textContent = '实机模式：无分项计量数据，环形图不填充估算占比。';
      return;
    }
    var rows = unitRows().filter(function (r) { return r.kwh !== null && r.kwh >= 0; });
    var total = 0; rows.forEach(function (r) { total += r.kwh; });
    if (!rows.length || !(total > 0)) { host.innerHTML = emptyHTML('暂无构成数据', '能耗统计未返回可用的单库用电量。'); if (tag) tag.textContent = '演示 · 无数据'; return; }
    var R = 38, C = 2 * Math.PI * R;
    var acc = 0;
    var arcs = rows.map(function (r, i) {
      var frac = r.kwh / total;
      var len = Math.max(0, frac * C - 1.4);
      var col = DONUT_COLORS[i % DONUT_COLORS.length];
      var off = -acc;
      acc += frac * C;
      var pct = frac * 100;
      return '<circle class="en-arc" cx="50" cy="50" r="' + R + '" fill="none" stroke="' + col + '" stroke-width="14" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '" transform="rotate(-90 50 50)" data-en-name="' + esc(r.name) + '" data-en-kwh="' + r.kwh.toFixed(2) + '" data-en-pct="' + pct.toFixed(1) + '" data-en-col="' + col + '"></circle>';
    }).join('');
    host.innerHTML =
      '<div class="en-donut-body">' +
        '<div class="en-donut-wrap">' +
          '<svg viewBox="0 0 100 100" role="img" aria-label="能耗构成环形图：各单库用电量占比">' +
            '<circle cx="50" cy="50" r="' + R + '" fill="none" stroke="#EEF3F9" stroke-width="14"></circle>' + arcs +
          '</svg>' +
          '<div class="en-donut-c"><b>' + total.toFixed(1) + '</b><span>kWh</span></div>' +
          '<div class="ov-tip en-donut-tip" role="status"></div>' +
        '</div>' +
        '<div class="en-donut-lg">' + rows.map(function (r, i) {
          var pct = r.kwh / total * 100;
          return '<div class="en-dl-row" title="' + esc(r.name + ' · ' + r.kwh.toFixed(1) + ' kWh · 占比 ' + pct.toFixed(1) + '%') + '">' +
            '<i style="background:' + DONUT_COLORS[i % DONUT_COLORS.length] + '"></i>' +
            '<span>' + esc(r.name) + '</span>' +
            '<em>' + pct.toFixed(1) + '%</em>' +
            '<b>' + r.kwh.toFixed(1) + '</b>' +
          '</div>';
        }).join('') + '</div>' +
      '</div>';
    if (tag) tag.textContent = rows.length + ' 单库 · 占比';
    if (note) {
      note.textContent = '各单库用电量 ÷ 合计 · 演示统计（非实测）';
      note.title = '能耗构成 = 各单库用电量 ÷ 合计（能耗统计 · 按单库口径 · 演示统计，非实测）· 悬停环形查看明细。';
    }
  }

  function renderCmp(ctx) {
    var st = ctx.st;
    var host = byId('enCmp'); if (!host) return;
    var tag = byId('enCmpTag');
    var note = byId('enCmpNote');
    if (st.real) {
      host.innerHTML = emptyHTML('无分设备对比数据', '板端未提供分设备 / 分单库电量与单耗，不做跨设备对比。');
      if (tag) tag.textContent = '实机 · 无分项';
      if (note) note.textContent = '实机模式：仅整库单点计量，设备能耗对比不填充估算值。';
      return;
    }
    var rows = unitRows().filter(function (r) { return r.unit !== null; });
    if (!rows.length) { host.innerHTML = emptyHTML('暂无单耗数据', '能耗统计未返回可用的单位耗电。'); if (tag) tag.textContent = '演示 · 无数据'; return; }
    var vals = rows.map(function (r) { return r.unit; });
    var mean = avg(vals);
    var maxU = Math.max.apply(null, vals);
    if (!(maxU > 0)) maxU = 1;
    var meanPct = Math.max(0, Math.min(100, mean / maxU * 100));
    var below = rows.filter(function (r) { return r.unit <= mean; }).length;
    host.innerHTML =
      '<div class="en-cmp-lg"><span><i class="en-cm-dot"></i>≤ 均值（青）</span><span><i class="en-cm-dot is-warn"></i>&gt; 均值（橙）</span><span><i class="en-cm-mean"></i>均值 ' + mean.toFixed(1) + ' kWh/t</span></div>' +
      '<div class="en-cmp-list">' + rows.map(function (r) {
        var tone = r.unit <= mean ? 'ok' : 'warn';
        var w = Math.max(3, Math.min(100, r.unit / maxU * 100));
        return '<div class="en-cmp-row" data-tone="' + tone + '" data-en-dev="' + esc(r.name) + '" title="' + esc(r.name + ' · 单位耗电 ' + r.unit.toFixed(1) + ' kWh/t · 用电量 ' + (r.kwh === null ? '—' : r.kwh.toFixed(1) + ' kWh') + '（演示统计）') + '">' +
          '<span class="en-cmp-name">' + esc(r.name) + '</span>' +
          '<span class="en-cmp-track"><i style="width:' + w.toFixed(1) + '%"></i><u style="left:' + meanPct.toFixed(1) + '%"></u></span>' +
          '<b class="en-cmp-val">' + r.unit.toFixed(1) + '</b>' +
        '</div>';
      }).join('') + '</div>';
    if (tag) tag.textContent = '单位耗电 kWh/t · 演示';
    if (note) {
      note.textContent = '单位耗电 kWh/t · 虚线=均值 ' + mean.toFixed(1) + ' · 演示统计';
      note.title = '口径：单位耗电 kWh/t（用电量 ÷ 入库量）· 虚线为均值 ' + mean.toFixed(1) + ' · 低于/等于均值 ' + below + ' 台 · 演示统计（非实测）。';
    }
  }

  /* =========================================================
     8. 能耗异常分析（由区间内实际能耗帧推导）
     ========================================================= */
  function renderAnomaly(ctx) {
    var st = ctx.st, d = ctx.d, s = ctx.s;
    var host = byId('enAnomaly'); if (!host) return;
    var tag = byId('enAnomalyTag');
    var note = byId('enAnomalyNote');
    var noData = s.count === 0 && s.miss === 0;
    var defs = [
      { k: 'spike', n: s.spikes.length, label: '尖峰帧', tone: s.spikes.length ? 'warn' : (noData ? 'off' : 'ok') },
      { k: 'zero', n: s.zero.length, label: '零用电帧', tone: s.zero.length ? 'bad' : (noData ? 'off' : 'ok') },
      { k: 'retreat', n: s.retreat, label: '累计回退', tone: s.retreat ? 'bad' : (noData ? 'off' : 'ok') },
      { k: 'miss', n: s.miss, label: '计量缺失', tone: s.miss ? 'warn' : (noData ? 'off' : 'ok') }
    ];
    var txt;
    if (noData) {
      txt = st.real ? '当前时间范围无有效实机能耗帧，暂无法开展异常分析' : '当前时间范围无可用能耗帧，暂无法开展异常分析';
    } else if (s.count === 0) {
      txt = '仅有计量缺失帧（' + s.miss + ' 帧），无有效分时用电帧';
    } else {
      var bits = [];
      bits.push('峰值 ' + d.labels[s.peak.i] + ' ' + fmtE(s.peak.v) + ' Wh（均值×' + (s.peak.v / s.mean).toFixed(2) + '）');
      bits.push('均值 ' + fmtE(s.mean) + ' Wh/帧');
      if (s.spikes.length) bits.push('尖峰 ' + d.labels[s.spikes[0].i] + (s.spikes.length > 1 ? ' 等 ' + s.spikes.length + ' 帧' : ''));
      if (s.compMismatch) bits.push('压缩机运行但分时用电为 0：' + s.compMismatch + ' 帧');
      txt = bits.join(' · ');
    }
    host.innerHTML =
      '<div class="en-an-grid">' + defs.map(function (x) {
        return '<div class="en-an-item" data-tone="' + x.tone + '" data-en-an="' + x.k + '" title="' + esc(x.label + '：' + x.n) + '"><b>' + x.n + '</b><span>' + x.label + '</span></div>';
      }).join('') + '</div>' +
      '<div class="en-an-txt" title="' + esc(txt) + '">' + esc(txt) + '</div>';
    if (tag) tag.textContent = (st.real ? '实机 ' : '') + '区间 ' + s.count + ' 帧 · ' + (s.total ? '异常 ' + s.total + ' 项' : (noData ? '无数据' : '无异常'));
    if (note) {
      note.textContent = '口径示意：尖峰>均值×1.2 · 零用电≤0 · 累计回退 · 计量缺失';
      note.title = '统计口径（界面示意，非方案阈值）：分时用电 > 区间均值×1.2 记为尖峰；分时用电 ≤0 记为零用电；累计表较上一有效帧下降记为回退；实机功率 / 电量均未上报记为计量缺失。';
    }
  }

  /* =========================================================
     9. 能耗统计明细（沿用旧 #energySum / #energyTbl / #energyNote 与 state.energyMode）
     ========================================================= */
  /* 阶段九：能耗统计表筛选（仅对旧 renderEnergy 已生成的演示统计行做前端显示过滤） */
  function readTableFilter() {
    var box = byId('enFilterRow'); if (!box) return;
    function val(k) { var el = box.querySelector('[data-en-f="' + k + '"]'); return el ? String(el.value || '').trim() : ''; }
    var f = { kw: val('kw'), from: val('from'), to: val('to'), active: false };
    f.active = !!(f.kw || f.from || f.to);
    tableFilter = f;
    schedule();
  }
  function resetTableFilter() {
    tableFilter = tableFilterDefault();
    var box = byId('enFilterRow');
    if (box) { var es = box.querySelectorAll('[data-en-f]'); for (var i = 0; i < es.length; i++) es[i].value = ''; }
    schedule();
  }
  function applyTableFilter() {
    var box = byId('enFilterRow');
    var tbl = byId('energyTable');
    var rows = tbl ? tbl.querySelectorAll('tbody tr') : [];
    var f = tableFilter, shown = 0;
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i];
      var txt = String(tr.textContent || '').replace(/\s+/g, ' ').toLowerCase();
      var first = tr.children[0] ? String(tr.children[0].textContent || '').trim() : '';
      var ok = true;
      if (f.kw && txt.indexOf(f.kw.toLowerCase()) < 0) ok = false;
      if (ok && (f.from || f.to) && /^\d{4}-\d{2}-\d{2}$/.test(first)) {
        if (f.from && first < f.from) ok = false;
        if (f.to && first > f.to) ok = false;
      }
      tr.style.display = ok ? '' : 'none';
      if (ok) shown++;
    }
    if (box) {
      box.hidden = !tableFilterOpen;
      box.setAttribute('data-active', f.active ? '1' : '0');
      var res = box.querySelector('.ov-hf-res');
      if (res) res.textContent = f.active
        ? ('筛选已启用 · ' + shown + '/' + rows.length + ' 行 · 仅前端显示过滤，演示统计不新增数据')
        : ('演示统计 · ' + rows.length + ' 行 · 日期条件仅「按日」口径生效');
    }
    return { shown: shown, total: rows.length };
  }

  function syncTable(ctx) {
    var st = ctx.st;
    var seg = byId('enModeSeg');
    var mode = st.energyMode || 'day';
    if (seg) {
      seg.style.display = st.real ? 'none' : '';
      var bs = seg.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-en-mode') === mode;
        bs[i].classList.toggle('is-on', on);
        bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
    var tag = byId('enTableTag');
    if (tag) {
      tag.textContent = st.real ? '实机 · 单点计量' : '演示统计';
      tag.className = 'ov-tag ' + (st.real ? 'tone-ok' : 'tone-sim');
    }
    /* 实机模式：旧统计表折叠（display:none），以占位说明填充卡体，避免空白区域 */
    var emp = byId('enTblEmpty');
    if (emp) {
      if (st.real) {
        emp.style.display = '';
        emp.innerHTML = '<span class="ov-empty-ico">' + icon('meter') + '</span><b>实机模式：统计明细已折叠</b>' +
          '<span>板端仅提供 INA219 单台风扇实测，页面已按 4 台风机合计显示（当前功率、累计电量、压缩机、运行占空比见上方汇总）；未提供按日 / 按批次 / 按单库历史汇总，不生成估算明细行。</span>';
      } else {
        emp.style.display = 'none';
        emp.innerHTML = '';
      }
    }
    var af = applyTableFilter();
    if (tag && !st.real && tableFilter.active) tag.textContent = '演示统计 · 筛选 ' + af.shown + '/' + af.total + ' 行';
    var ft = byId('enFilterToggle');
    if (ft) { ft.classList.toggle('is-on', !!tableFilterOpen); ft.setAttribute('aria-expanded', tableFilterOpen ? 'true' : 'false'); }
  }

  /* =========================================================
     交互：确认处理、范围 / 口径切换、重置、跳转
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
  function setRange(v) {
    var st = getState(); if (!st || !v) return;
    if (st.range === v) { schedule(); return; }
    st.range = v;
    var sel = byId('selRange'); if (sel) sel.value = v;
    try { if (typeof window.renderCharts === 'function') window.renderCharts(); } catch (e) {}
    try { if (typeof window.renderKPI === 'function') window.renderKPI(); } catch (e) {}
    schedule();
  }
  function setMode(v) {
    var st = getState(); if (!st || !v) return;
    if (['day', 'batch', 'unit'].indexOf(v) < 0) return;
    st.energyMode = v;
    try { if (typeof window.renderEnergy === 'function') window.renderEnergy(); } catch (e) {}
    schedule();
  }
  function resetAll() {
    var st = getState(); if (!st) return;
    st.zone = 'ALL'; st.range = '6h'; st.energyMode = 'day'; st.alarmFilter = '全部';
    var list = getBatchList();
    if (list.length) st.batch = list[0].id;
    var sr = byId('selRange'); if (sr) sr.value = '6h';
    var sb = byId('selBatch'); if (sb && list.length) sb.value = list[0].id;
    tableFilter = tableFilterDefault();
    tableFilterOpen = false;
    var bx = byId('enFilterRow');
    if (bx) { var es = bx.querySelectorAll('[data-en-f]'); for (var q = 0; q < es.length; q++) es[q].value = ''; }
    try { if (typeof buildSeedFrames === 'function') buildSeedFrames(); } catch (e) {}
    try { if (typeof window.renderAll === 'function') window.renderAll(); } catch (e) {}
    schedule();
  }
  function onPageClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var ack = t.closest('[data-en-ack]');
    if (ack) { e.preventDefault(); ackAlarm(ack.getAttribute('data-en-ack')); return; }
    /* 阶段九：统计表筛选查询 / 重置（仅作用于已渲染的演示统计行） */
    if (t.closest('[data-en-hq]')) { e.preventDefault(); readTableFilter(); return; }
    if (t.closest('[data-en-hr]')) { e.preventDefault(); resetTableFilter(); return; }
    if (t.closest('#enFilterToggle')) { e.preventDefault(); tableFilterOpen = !tableFilterOpen; schedule(); return; }
    var rb = t.closest('[data-en-range]');
    if (rb) { setRange(rb.getAttribute('data-en-range')); return; }
    var mb = t.closest('[data-en-mode]');
    if (mb) { setMode(mb.getAttribute('data-en-mode')); return; }
    var rst = t.closest('#enReset');
    if (rst) { e.preventDefault(); resetAll(); return; }
    var go = t.closest('[data-en-go]');
    if (go) {
      var pg = go.getAttribute('data-en-go');
      if (pg) { try { V2.go(pg); } catch (err) {} }
      return;
    }
  }

  /* ---------- 悬停：横向条形 / 环形图 ---------- */
  function bindHover() {
    var hc = byId('enHChart');
    if (hc && !hc.__enHover) {
      hc.__enHover = true;
      function showRow(row, tip) {
        if (!lastCtx) return;
        var i = Number(row.getAttribute('data-en-hi'));
        var d = lastCtx.d;
        if (!(i >= 0 && i < d.bars.length)) { tip.style.display = 'none'; return; }
        var v = d.bars[i], c = d.cum[i];
        tip.innerHTML =
          '<div class="ov-tip-t">' + esc(d.full[i] || d.labels[i] || '') + '</div>' +
          '<div class="ov-tip-r"><i style="background:#3B82F6"></i><span>分时用电</span><b>' + (v === null ? '—' : fmtE(v) + ' Wh') + '</b></div>' +
          '<div class="ov-tip-r"><i style="background:#0FA79B"></i><span>累计增量</span><b>' + (c === null ? '—' : fmtE(c) + ' Wh') + '</b></div>';
        tip.style.display = 'block';
        var hr = hc.getBoundingClientRect(), rr = row.getBoundingClientRect();
        var tx = Math.max(4, Math.min(hr.width - 152, hr.width - 158));
        var ty = Math.max(0, Math.min(hr.height - 60, rr.top - hr.top - 6));
        tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
      }
      function unpin() {
        hc.__enPinned = null;
        var old = hc.querySelectorAll('.en-hrow.is-picked');
        for (var i = 0; i < old.length; i++) old[i].classList.remove('is-picked');
        var tp = hc.querySelector('.en-core-tip');
        if (tp) { tp.classList.remove('is-pin'); tp.style.display = 'none'; }
      }
      hc.__enPin = function (row) {
        var tip = hc.querySelector('.en-core-tip');
        if (!tip) return;
        if (hc.__enPinned === row) { unpin(); return; }
        unpin();
        hc.__enPinned = row;
        row.classList.add('is-picked');
        tip.classList.add('is-pin');
        showRow(row, tip);
      };
      hc.addEventListener('click', function (e) {
        var row = (e.target && e.target.closest) ? e.target.closest('.en-hrow') : null;
        if (row) hc.__enPin(row);
      });
      hc.setAttribute('tabindex', '0');
      hc.addEventListener('keydown', function (e) {
        var k = e.key, rows = hc.querySelectorAll('.en-hrow');
        if (!rows.length) return;
        if (k === 'Escape') { e.preventDefault(); unpin(); return; }
        if (k !== 'ArrowUp' && k !== 'ArrowDown' && k !== 'Home' && k !== 'End') return;
        e.preventDefault();
        var cur = hc.__enPinned ? [].indexOf.call(rows, hc.__enPinned) : (k === 'End' ? rows.length - 1 : 0);
        if (k === 'Home') cur = 0; else if (k === 'End') cur = rows.length - 1;
        else cur = Math.max(0, Math.min(rows.length - 1, cur + (k === 'ArrowUp' ? -1 : 1)));
        hc.__enPin(rows[cur]);
      });
      hc.addEventListener('mousemove', function (e) {
        if (hc.__enPinned) return;
        var t = e.target;
        var row = (t && t.closest) ? t.closest('.en-hrow') : null;
        var tip = hc.querySelector('.en-core-tip');
        if (!tip) return;
        if (!row) { tip.style.display = 'none'; return; }
        showRow(row, tip);
      });
      hc.addEventListener('mouseleave', function () {
        if (hc.__enPinned) return;
        var tip = hc.querySelector('.en-core-tip');
        if (tip) tip.style.display = 'none';
      });
    }
    var dn = byId('enDonut');
    if (dn && !dn.__enHover) {
      dn.__enHover = true;
      dn.addEventListener('mousemove', function (e) {
        var t = e.target;
        var arc = (t && t.closest) ? t.closest('.en-arc') : null;
        var tip = dn.querySelector('.en-donut-tip');
        if (!tip) return;
        if (!arc) { tip.style.display = 'none'; return; }
        var name = arc.getAttribute('data-en-name') || '';
        var kwh = arc.getAttribute('data-en-kwh') || '—';
        var pct = arc.getAttribute('data-en-pct') || '—';
        var col = arc.getAttribute('data-en-col') || '#2563EB';
        tip.innerHTML =
          '<div class="ov-tip-t">' + esc(name) + '</div>' +
          '<div class="ov-tip-r"><i style="background:' + col + '"></i><span>用电量</span><b>' + esc(kwh) + ' kWh</b></div>' +
          '<div class="ov-tip-r"><i style="background:' + col + '"></i><span>占比</span><b>' + esc(pct) + '%</b></div>';
        tip.style.display = 'block';
        var hr = dn.getBoundingClientRect();
        tip.style.left = Math.max(2, Math.min(hr.width - 136, e.clientX - hr.left + 8)) + 'px';
        tip.style.top = Math.max(2, Math.min(hr.height - 56, e.clientY - hr.top - 40)) + 'px';
      });
      dn.addEventListener('mouseleave', function () {
        var tip = dn.querySelector('.en-donut-tip');
        if (tip) tip.style.display = 'none';
      });
    }
  }

  /* =========================================================
     渲染调度：合并同帧多次调用；仅在能耗页激活时绘制
     ========================================================= */
  var mounted = false, dirty = false, rafId = 0, timId = 0, rzT = 0;
  var lastCtx = null;

  function flush() {
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
    if (timId) { clearTimeout(timId); timId = 0; }
    if (!dirty) return;
    var page = doc.querySelector('.v2-page[data-page="energy"]');
    if (!page) return;
    if (!page.classList.contains('is-active')) return;
    dirty = false;
    try {
      var st = getState() || {};
      var rows = getRows();
      var cfg = getRangeCfg();
      var d = seriesOf(cfg);
      var s = statsOf(d);
      var cur = frameEnergy(st.frame, st.real);
      var ctx = { st: st, rows: rows, cfg: cfg, d: d, s: s, cur: cur };
      lastCtx = ctx;
      renderBanner(ctx, rows);
      renderKpis(ctx);
      renderCore(ctx);
      renderTrend(ctx);
      renderDevices(ctx);
      renderAlerts(ctx);
      renderRank(ctx);
      renderDonut(ctx);
      renderCmp(ctx);
      renderAnomaly(ctx);
      syncTable(ctx);
      bindHover();
    } catch (err) {
      if (window.console && console.error) console.error('[V2 energy]', err && err.stack ? err.stack : err);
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
    ['renderAll', 'renderKPI', 'renderAlarms', 'renderLive', 'renderCharts', 'renderEnergy', 'renderHistory'].forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__enWrapped) return;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        schedule();
        return r;
      };
      wrapped.__enWrapped = true;
      window[name] = wrapped;
    });
  }

  function mount() {
    if (mounted) return;
    var page = doc.querySelector('.v2-page[data-page="energy"]');
    if (!page) return;
    mounted = true;

    /* 旧能耗统计输出节点（#energySum / #energyTbl / #energyNote）移入新表卡，沿用旧 renderEnergy 写入 */
    var oldSum = byId('energySum'), oldTbl = byId('energyTbl'), oldNote = byId('energyNote');
    var sSum = byId('enSumSlot'), sTbl = byId('enTblSlot'), sNote = byId('enNoteSlot');
    if (oldSum && sSum) sSum.appendChild(oldSum);
    if (oldTbl && sTbl) sTbl.appendChild(oldTbl);
    if (oldNote && sNote) sNote.appendChild(oldNote);
    if (oldTbl) oldTbl.style.maxHeight = 'none';

    /* 阶段九：能耗统计筛选行（默认折叠，由表头「筛选」按钮展开；仅对已渲染演示统计行做条件显示） */
    var ectl = byId('enTableCtl');
    if (ectl && !byId('enFilterToggle')) {
      var eft = doc.createElement('button');
      eft.type = 'button';
      eft.className = 'ov-hf-toggle';
      eft.id = 'enFilterToggle';
      eft.textContent = '筛选';
      eft.title = '展开 / 收起能耗统计筛选条件（统计日期 · 关键字）';
      eft.setAttribute('aria-expanded', 'false');
      ectl.appendChild(eft);
    }
    if (sTbl && sTbl.parentNode && !byId('enFilterRow')) {
      var fbox = doc.createElement('div');
      fbox.className = 'ov-hist-filter';
      fbox.id = 'enFilterRow';
      fbox.setAttribute('data-active', '0');
      fbox.hidden = true;
      fbox.innerHTML =
        '<span class="ov-hf-k">筛选</span>' +
        '<input class="ov-hf-time" type="date" data-en-f="from" aria-label="起始统计日期" title="起始统计日期（仅按日口径生效）"/>' +
        '<input class="ov-hf-time" type="date" data-en-f="to" aria-label="结束统计日期" title="结束统计日期（仅按日口径生效）"/>' +
        '<input class="ov-hf-kw" type="text" data-en-f="kw" placeholder="批次/单库/数值关键字" aria-label="关键字"/>' +
        '<button type="button" class="ov-hf-btn is-primary" data-en-hq title="按当前条件筛选已渲染的统计行">查询</button>' +
        '<button type="button" class="ov-hf-btn" data-en-hr title="清除筛选，恢复全部统计行">重置</button>' +
        '<span class="ov-hf-res">演示统计 · 日期条件仅「按日」口径生效</span>';
      sTbl.parentNode.insertBefore(fbox, sTbl);
    }

    page.addEventListener('click', onPageClick);
    page.addEventListener('change', function (e) {
      if (e.target && e.target.matches && e.target.matches('[data-en-f]')) readTableFilter();
    });
    page.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (t && t.matches && t.matches('[data-en-go][role="button"]')) {
        e.preventDefault();
        try { V2.go(t.getAttribute('data-en-go')); } catch (err) {}
      }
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
    try { mount(); } catch (e) { if (window.console && console.error) console.error('[V2 energy] mount', e); }
    return r;
  };
  V2.energy = { refresh: function () { dirty = true; flush(); } };
})();
