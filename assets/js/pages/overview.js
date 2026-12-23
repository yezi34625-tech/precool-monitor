/* =========================================================
   智慧冷链监控平台 V2 · 总览页（阶段二）
   - 库区状态横幅 / 4 个 KPI 标准指标卡 / 温湿度综合趋势
   - 设备运行状态 / 实时报警与通知
   - 12 列栅格 + 单屏预算；数据全部来自现有 state / allPointRows /
     frameSlice / seriesTimes 等既有数据层，不虚构、不补 0
   - 旧 #kpis / #liveCard 保留 DOM 但隐藏（旧渲染函数继续写入），
     不修改原数据层、适配器与报警确认语义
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
  function fmtWhSafe(wh) {
    try { if (typeof fmtWh === 'function') return fmtWh(wh); } catch (e) {}
    return Number(wh).toFixed(1);
  }
  /* 能耗台数口径：INA219 实测单台风扇能耗，整库 4 台风机 → 整库/总体能耗按 4 台合计（单台 × 4） */
  function energyFanCount() {
    try { if (typeof ENERGY_FAN_COUNT === 'number' && ENERGY_FAN_COUNT > 0) return ENERGY_FAN_COUNT; } catch (e) {}
    return 4;
  }
  function fanEnergyWh(kwh) {
    var v = num(kwh);
    return v === null ? null : v * 1000 * energyFanCount();
  }

  /* ---------- 内联线性图标 ---------- */
  var ICON = {
    shield: '<path d="M12 3 4.5 6.2v5.2c0 4.4 3.1 7.4 7.5 8.8 4.4-1.4 7.5-4.4 7.5-8.8V6.2L12 3z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.4"/>',
    alert: '<path d="M12 3.5 2.8 19.5h18.4L12 3.5z" stroke-linejoin="round"/><path d="M12 9.5v4.5M12 17h.01"/>',
    plug: '<path d="M9 3.5v4M15 3.5v4M7 7.5h10v3.2a5 5 0 0 1-10 0V7.5z"/><path d="M12 15.7v4.8"/>',
    layers: '<path d="M12 3.5 3.5 8 12 12.5 20.5 8 12 3.5z"/><path d="m3.5 12.2 8.5 4.4 8.5-4.4"/><path d="m3.5 16.2 8.5 4.4 8.5-4.4"/>',
    bolt: '<path d="M13 2.8 5.5 13h5l-1 8.2L18 10h-5l0-7.2z" stroke-linejoin="round"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
    thermo: '<path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z"/><path d="M12 8v6"/>',
    wind: '<path d="M4 8.5h9a2.5 2.5 0 1 0-2.5-2.5"/><path d="M4 12.5h13a2.5 2.5 0 1 1-2.5 2.5"/><path d="M4 16.5h6"/>',
    meter: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 14 4-4"/><circle cx="12" cy="14" r="1.4"/>',
    cam: '<path d="M4 7.5h9a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z"/><path d="m15 10.5 5-2.5v8l-5-2.5"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-12 14"/><path d="M5 19c3-5 6-7 9-8"/>',
    wifi: '<path d="M3.5 9.5a13 13 0 0 1 17 0"/><path d="M6.5 13a8.2 8.2 0 0 1 11 0"/><path d="M9.5 16.4a3.6 3.6 0 0 1 5 0"/><circle cx="12" cy="19.4" r="1"/>',
    arrow: '<path d="M5 12h13"/><path d="m13 6.5 5.5 5.5-5.5 5.5"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>',
    chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 14 3.5-4 3 2.2L18 7"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[name] || ICON.shield) + '</svg>';
  }

  var RANGES = [
    { v: '1h', t: '1 小时', title: '近 1 小时' },
    { v: '6h', t: '6 小时', title: '近 6 小时' },
    { v: '24h', t: '24 小时', title: '近 24 小时' },
    { v: 'batch', t: '本批次', title: '本批次全过程' }
  ];

  /* ---------- 既有数据层访问（只读） ---------- */
  function getState() { try { return state; } catch (e) { return null; } }
  function getRows() { try { return allPointRows() || []; } catch (e) { return []; } }
  function getPoints() { try { return POINTS || []; } catch (e) { return []; } }
  function getZones() { try { return ZONES || []; } catch (e) { return []; } }
  function zoneName(id) {
    var z = getZones().filter(function (x) { return x.id === id; })[0];
    return z ? z.name : id;
  }
  function zoneSel() { var st = getState(); return (st && st.zone) || 'ALL'; }
  function getRangeCfg() { try { return rangeCfg(); } catch (e) { return { n: 25, step: 15, label: '近 6 小时' }; } }
  function getTimes(cfg) { try { return seriesTimes(cfg) || []; } catch (e) { return []; } }
  function getFrameSlice(cfg) { try { return frameSlice(cfg) || []; } catch (e) { return []; } }

  /* 参与温湿度均值的测点：仅测温点；全库时不含库外环境点 Z5 */
  function ovPoints() {
    var zone = zoneSel();
    return getPoints().filter(function (p) {
      if (p.kind !== 'temp') return false;
      if (zone === 'ALL') return p.zone !== 'Z5';
      return p.zone === zone;
    });
  }
  function aggregateFrame(f, pts) {
    var t = [], h = [];
    if (f && f.points) {
      for (var i = 0; i < pts.length; i++) {
        var v = f.points[pts[i].id];
        if (!v) continue;
        var a = num(v.temp), b = num(v.rh);
        if (a !== null) t.push(a);
        if (b !== null) h.push(b);
      }
    }
    var ta = avg(t), ha = avg(h);
    return {
      temp: ta === null ? null : Math.round(ta * 100) / 100,
      rh: ha === null ? null : Math.round(ha * 100) / 100
    };
  }
  function gradeTemp(t) {
    if (t === null) return null;
    if (t < 3.5) return { txt: '偏低', tone: 'info' };
    if (t <= 4.5) return { txt: '达标', tone: 'ok' };
    if (t <= 6.0) return { txt: '轻度偏高', tone: 'warn' };
    return { txt: '明显偏高', tone: 'bad' };
  }

  /* =========================================================
     1. 库区状态横幅
     ========================================================= */
  function renderBanner(rows) {
    var el = byId('ovBanner'); if (!el) return;
    var st = getState() || {};
    var total = rows.length || getPoints().length || 0;
    var bad = 0, fault = 0, na = 0, mild = 0, low = 0;
    rows.forEach(function (r) {
      var sts = r.st || [];
      var sev = 0;
      sts.forEach(function (s) { var v = (typeof SEVERITY !== 'undefined' && SEVERITY[s]) || 0; if (v > sev) sev = v; });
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
    if (level === 'offline') {
      pre = st.real ? '实机' : '等待';
      word = '数据未接入';
    } else if (st.real) {
      pre = '实机';
      word = (fault > 0 || na >= total) ? '探头故障' : (bad > 0 ? '告警' : ((mild > 0 || low > 0) ? '预警' : '正常运行'));
    } else {
      pre = '预冷中';
      word = (bad > 0 || fault > 0) ? '分区调控' : ((mild > 0 || low > 0) ? '运行预警' : '运行平稳');
    }

    var zoneTxt = zoneSel() === 'ALL' ? '全库' : zoneName(zoneSel());
    var alarms = st.alarms || [];
    var active = alarms.filter(function (a) { return a && a.proc < 2; }).length;
    var srcLabel = st.real ? '实机数据' : '演示数据';
    var srcTone = st.real ? 'ok' : 'sim';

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
          '当前分区 <b>' + esc(zoneTxt) + '</b><i class="ov-dot-sep"></i>' +
          '全库越限 <b>' + bad + '/' + total + '</b>' +
          '<i class="ov-dot-sep"></i>故障 <b>' + fault + '</b>' +
          (na ? '<i class="ov-dot-sep"></i>未接入 <b>' + na + '</b>' : '') +
          '<i class="ov-dot-sep"></i>数据源 <b>' + esc(st.real ? '实机数据帧' : '模拟/演示数据') + '</b>' +
        '</div>' +
      '</div>' +
      '<div class="ov-banner-right">' +
        '<div class="ov-banner-time"><span class="ov-btk">最后更新</span><b class="ov-num">' + fmtTimeSafe(st.lastUpdate) + '</b><span class="ov-btd">' + fmtDateSafe(st.lastUpdate) + '</span></div>' +
        '<button type="button" class="ov-btn ov-btn-' + (active > 0 ? 'primary' : 'ghost') + '" data-ov-go="alarm">' + icon('bell') + '<span>查看报警' + (active > 0 ? ' · ' + active : '') + '</span></button>' +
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
  function renderKpis(rows) {
    var el = byId('ovKpis'); if (!el) return;
    var st = getState() || {};
    var b = null;
    try { b = currentBatch(); } catch (e) {}
    if (!b) b = { id: st.batch || '—', name: '—', tons: 0 };
    var batchId = (st.frame && st.frame.batch) ? String(st.frame.batch) : b.id;
    var batchObj = b;
    try {
      var found = BATCHES.filter(function (x) { return x.id === batchId; })[0];
      if (found) batchObj = found;
    } catch (e) {}
    var batchCount = batchId && batchId !== '—' ? 1 : 0;
    var batchSub = '<b>' + esc(batchId) + '</b> · ' + esc(batchObj.name || '') + ' · ' + Number(batchObj.tons || 0).toFixed(1) + ' t';

    var en = num(st.frame && st.frame.energy ? st.frame.energy.cumulative : null);
    var energyTxt, energyUnit, energySub;
    if (en === null) {
      energyTxt = '—'; energyUnit = '未接入';
      energySub = '能耗计量（INA219）未接入 · 不以 0 值代替';
    } else {
      energyTxt = fmtWhSafe(fanEnergyWh(en)); energyUnit = 'Wh';
      energySub = energyFanCount() + ' 台风机合计 · ' + (st.real ? '实机 INA219' : '演示数据') + ' · 目标 −25%～30%（待验证）';
    }

    var alarms = st.alarms || [];
    var pending = 0, doing = 0, done = 0;
    alarms.forEach(function (a) {
      if (!a) return;
      if (a.proc === 0) pending++; else if (a.proc === 1) doing++; else done++;
    });
    var active = pending + doing;
    var alarmSub = '未处理 <b>' + pending + '</b> · 处理中 <b>' + doing + '</b> · 已处理 <b>' + done + '</b>';

    var ts = toDate(st.lastUpdate);
    var frames = (st.frames && st.frames.length) || 0;
    var timeSub = fmtDateSafe(ts) + ' · 可用数据帧 <b>' + frames + '</b> 帧';

    el.innerHTML =
      kpiCard({
        cls: 'ov-kpi-batch is-clickable', icon: 'layers', label: '当前批次', tag: '暂无对比数据',
        value: batchCount ? String(batchCount) : '—', unit: '个批次',
        sub: batchSub, subTitle: batchId + ' · ' + (batchObj.name || '') + ' · ' + Number(batchObj.tons || 0).toFixed(1) + ' t · 暂无历史对比数据 · 点击进入报警与历史页查看批次全过程',
        attrs: ' data-ov-go="alarm" role="button" tabindex="0" aria-label="当前批次 ' + esc(batchId) + '，进入报警与历史页查看批次全过程"'
      }) +
      kpiCard({
        cls: 'ov-kpi-energy is-clickable', icon: 'bolt', label: '整库能耗', tag: '目标·待验证',
        value: energyTxt, unit: energyUnit, sub: energySub, subTitle: energySub,
        attrs: ' data-ov-go="energy" role="button" tabindex="0" aria-label="整库能耗，进入能耗分析页"'
      }) +
      kpiCard({
        cls: 'ov-kpi-alarm' + (active > 0 ? ' is-alarm' : '') + ' is-clickable', icon: 'bell', label: '报警数量',
        tag: active > 0 ? '需关注' : '无未处理',
        value: String(active), unit: '条未闭环', sub: alarmSub, subTitle: '未处理 ' + pending + ' · 处理中 ' + doing + ' · 已处理 ' + done + ' · 点击进入报警中心',
        attrs: ' data-ov-go="alarm" role="button" tabindex="0" aria-label="报警数量 ' + active + ' 条未闭环，进入报警中心"'
      }) +
      kpiCard({
        cls: 'ov-kpi-time', icon: 'clock', label: '最后更新时间', tag: st.real ? '实机' : '演示',
        value: fmtTimeSafe(ts), unit: '', sub: timeSub, subTitle: '统一时间戳 ' + fmtDateSafe(ts) + ' ' + fmtTimeSafe(ts) + ' · 可用数据帧 ' + frames + ' 帧'
      });
  }

  /* =========================================================
     3. 温湿度综合趋势图（双轴，手写 SVG）
     ========================================================= */
  function drawTrendChart(host, d) {
    var W = Math.max(280, Math.round(host.clientWidth || 0));
    var H = Math.max(140, Math.round(host.clientHeight || 0));
    var n = d.temp.length;
    var P = { l: 40, r: d.hasH ? 44 : 16, t: 16, b: 24 };
    var iw = W - P.l - P.r, ih = H - P.t - P.b;
    if (iw < 60 || ih < 40) return;

    var tVals = d.temp.filter(function (v) { return v !== null; });
    var tMin = Math.min.apply(null, tVals), tMax = Math.max.apply(null, tVals);
    var yMin = Math.floor(Math.min(3.0, tMin - 0.3));
    var yMax = Math.ceil(Math.max(5.5, tMax + 0.5));
    if (yMax - yMin < 2) yMax = yMin + 2;

    var rMin = 0, rMax = 100;
    if (d.hasH) {
      var hVals = d.rh.filter(function (v) { return v !== null; });
      var hMin = Math.min.apply(null, hVals), hMax = Math.max.apply(null, hVals);
      rMin = Math.max(0, Math.floor((hMin - 1) / 2) * 2);
      rMax = Math.min(100, Math.ceil((hMax + 1) / 2) * 2);
      if (rMax - rMin < 8) {
        rMax = Math.min(100, rMin + 8);
        rMin = rMax - 8;
        if (rMin < 0) { rMin = 0; rMax = 8; }
      }
    }
    var X = function (i) { return P.l + (n <= 1 ? iw / 2 : iw * i / (n - 1)); };
    var YT = function (v) { return P.t + ih * (1 - (v - yMin) / (yMax - yMin)); };
    var YH = function (v) { return P.t + ih * (1 - (v - rMin) / (rMax - rMin)); };
    var baseY = P.t + ih;

    var parts = [];
    parts.push('<defs>' +
      '<linearGradient id="ovGradT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2563EB" stop-opacity=".20"/><stop offset="1" stop-color="#2563EB" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="ovGradH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0FA79B" stop-opacity=".14"/><stop offset="1" stop-color="#0FA79B" stop-opacity="0"/></linearGradient>' +
      '</defs>');

    /* 网格 + 左右轴刻度 */
    for (var k = 0; k <= 4; k++) {
      var gv = yMin + (yMax - yMin) * k / 4;
      var gy = YT(gv);
      parts.push('<line x1="' + P.l + '" y1="' + gy.toFixed(1) + '" x2="' + (W - P.r) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(15,30,51,.06)" stroke-width="1"/>');
      parts.push('<text x="' + (P.l - 7) + '" y="' + (gy + 3.4).toFixed(1) + '" text-anchor="end" class="ov-axis">' + gv.toFixed(1) + '</text>');
      if (d.hasH) {
        var rv = rMin + (rMax - rMin) * k / 4;
        parts.push('<text x="' + (W - P.r + 7) + '" y="' + (gy + 3.4).toFixed(1) + '" text-anchor="start" class="ov-axis">' + rv.toFixed(0) + '</text>');
      }
    }
    parts.push('<text x="' + (P.l - 7) + '" y="' + (P.t - 4) + '" text-anchor="end" class="ov-axis-t">℃</text>');
    if (d.hasH) parts.push('<text x="' + (W - P.r + 7) + '" y="' + (P.t - 4) + '" text-anchor="start" class="ov-axis-t">%RH</text>');

    /* 示意基准带 3.5 – 4.5 ℃ */
    if (yMin < 4.5 && yMax > 3.5) {
      var bTop = YT(Math.min(4.5, yMax)), bBot = YT(Math.max(3.5, yMin));
      parts.push('<rect x="' + P.l + '" y="' + Math.min(bTop, bBot).toFixed(1) + '" width="' + iw + '" height="' + Math.abs(bBot - bTop).toFixed(1) + '" fill="#E8F1FE" opacity=".8"/>');
      if (Math.abs(bBot - bTop) >= 18) {
        parts.push('<text x="' + (P.l + 6) + '" y="' + (Math.min(bTop, bBot) + 11).toFixed(1) + '" class="ov-band-t">示意基准带 3.5–4.5 ℃（非方案阈值）</text>');
      }
    }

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
      return seg.map(function (i, k) { return (k ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(vals[i]).toFixed(1); }).join(' ');
    }
    function areaD(seg, vals, Y) {
      if (seg.length < 2) return '';
      return lineD(seg, vals, Y) + ' L' + X(seg[seg.length - 1]).toFixed(1) + ',' + baseY.toFixed(1) + ' L' + X(seg[0]).toFixed(1) + ',' + baseY.toFixed(1) + ' Z';
    }

    /* 湿度（右轴，虚线，置底） */
    if (d.hasH) {
      segsOf(d.rh).forEach(function (seg) {
        var ad = areaD(seg, d.rh, YH);
        if (ad) parts.push('<path d="' + ad + '" fill="url(#ovGradH)"/>');
        parts.push('<path d="' + lineD(seg, d.rh, YH) + '" fill="none" stroke="#0FA79B" stroke-width="1.9" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round"/>');
        if (seg.length === 1) parts.push('<circle cx="' + X(seg[0]).toFixed(1) + '" cy="' + YH(d.rh[seg[0]]).toFixed(1) + '" r="3" fill="#fff" stroke="#0FA79B" stroke-width="2"/>');
      });
    }
    /* 温度（左轴，实线 + 渐变面积） */
    segsOf(d.temp).forEach(function (seg) {
      var ad = areaD(seg, d.temp, YT);
      if (ad) parts.push('<path d="' + ad + '" fill="url(#ovGradT)"/>');
      parts.push('<path d="' + lineD(seg, d.temp, YT) + '" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>');
      if (seg.length === 1) parts.push('<circle cx="' + X(seg[0]).toFixed(1) + '" cy="' + YT(d.temp[seg[0]]).toFixed(1) + '" r="3.2" fill="#fff" stroke="#2563EB" stroke-width="2"/>');
    });
    /* 末端点标记（最近一帧真实位置） */
    for (var ti = n - 1; ti >= 0; ti--) {
      if (d.temp[ti] !== null) {
        var tX = X(ti), tY = YT(d.temp[ti]);
        parts.push('<circle cx="' + tX.toFixed(1) + '" cy="' + tY.toFixed(1) + '" r="6" fill="#2563EB" opacity=".14"/><circle cx="' + tX.toFixed(1) + '" cy="' + tY.toFixed(1) + '" r="3.2" fill="#fff" stroke="#2563EB" stroke-width="2"/>');
        break;
      }
    }
    if (d.hasH) {
      for (var hi = n - 1; hi >= 0; hi--) {
        if (d.rh[hi] !== null) {
          var hX = X(hi), hY = YH(d.rh[hi]);
          parts.push('<circle cx="' + hX.toFixed(1) + '" cy="' + hY.toFixed(1) + '" r="3" fill="#fff" stroke="#0FA79B" stroke-width="2"/>');
          break;
        }
      }
    }

    /* 横轴时间标签 */
    var step = Math.max(1, Math.ceil(n / 6));
    for (var xi = 0; xi < n; xi += step) {
      var lb = d.labels[xi]; if (!lb) continue;
      var anchor = xi === 0 ? 'start' : (xi + step >= n ? 'end' : 'middle');
      parts.push('<text x="' + X(xi).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="' + anchor + '" class="ov-axis ov-axis-x">' + esc(lb) + '</text>');
    }
    if (n > 1 && (n - 1) % step !== 0) {
      parts.push('<text x="' + X(n - 1).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="end" class="ov-axis ov-axis-x">' + esc(d.labels[n - 1] || '') + '</text>');
    }

    host.innerHTML =
      '<svg class="ov-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="库区温湿度综合趋势：温度均值（左轴 ℃）与相对湿度均值（右轴 %RH）">' +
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
    var sig = (d.labels || []).length + '|' + (d.labels || []).join(',');
    if (chartPickSig !== sig) { chartPick = -1; chartPickSig = sig; }
    var pickIdx = chartPick >= 0 && chartPick < n ? chartPick : -1;
    function paint(idx) {
      var x = X(idx);
      cross.setAttribute('x1', x.toFixed(1)); cross.setAttribute('x2', x.toFixed(1)); cross.style.display = '';
      var h = '';
      if (d.temp[idx] !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YT(d.temp[idx]).toFixed(1) + '" r="3.8" fill="#fff" stroke="#2563EB" stroke-width="2"/>';
      if (d.hasH && d.rh[idx] !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YH(d.rh[idx]).toFixed(1) + '" r="3.6" fill="#fff" stroke="#0FA79B" stroke-width="2"/>';
      hov.innerHTML = h;
      tip.innerHTML =
        '<div class="ov-tip-t">' + esc(d.full[idx] || d.labels[idx] || '') + '</div>' +
        '<div class="ov-tip-r"><i style="background:#2563EB"></i><span>温度均值</span><b>' + (d.temp[idx] === null ? '—' : d.temp[idx].toFixed(1) + ' ℃') + '</b></div>' +
        '<div class="ov-tip-r"><i style="background:#0FA79B"></i><span>相对湿度均值</span><b>' + (d.hasH && d.rh[idx] !== null ? d.rh[idx].toFixed(1) + ' %RH' : '—') + '</b></div>' +
        (pickIdx >= 0 ? '<div class="ov-tip-pick">已拾取数据点 · 按 Esc 取消</div>' : '');
      tip.setAttribute('data-idx', String(idx));
      tip.style.display = 'block';
    }
    function place(e) {
      var hr = host.getBoundingClientRect();
      var tx = Math.min(hr.width - 164, Math.max(6, e.clientX - hr.left + 14));
      var ty = Math.max(4, Math.min(hr.height - 84, e.clientY - hr.top - 10));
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

  function renderTrend() {
    var st = getState() || {};
    var pts = ovPoints();
    var cfg = getRangeCfg();
    var times = getTimes(cfg);
    var labels = times.map(function (t) { return t.short; });
    var fulls = times.map(function (t) { return t.full; });
    var frames = getFrameSlice(cfg);
    var temp = [], rh = [];
    for (var i = 0; i < cfg.n; i++) {
      var f = frames[i];
      if (!f || f.blank) { temp.push(null); rh.push(null); continue; }
      var a = aggregateFrame(f, pts);
      temp.push(a.temp); rh.push(a.rh);
    }
    var actual = 0;
    for (var j = 0; j < frames.length; j++) { if (frames[j] && !frames[j].blank && frames[j].points) actual++; }
    var hasT = temp.some(function (v) { return v !== null; });
    var hasH = rh.some(function (v) { return v !== null; });
    var cur = aggregateFrame(st.frame, pts);
    var grade = gradeTemp(cur.temp);
    var zoneTxt = zoneSel() === 'ALL' ? '库内均值（不含库外环境点）' : zoneName(zoneSel());

    /* 时间范围分段控件高亮 */
    var seg = byId('ovRangeSeg');
    if (seg) {
      var bs = seg.querySelectorAll('button');
      for (var k = 0; k < bs.length; k++) {
        var on = bs[k].getAttribute('data-ov-range') === (st.range || '6h');
        bs[k].classList.toggle('is-on', on);
        bs[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }

    /* 图例 + 当前读数 */
    var legend = byId('ovLegend');
    if (legend) {
      var lh = '<div class="ov-lg-items">' +
        '<span class="ov-lg"><i class="ov-sw" style="background:#2563EB"></i>温度均值<em>℃ · 左轴</em></span>';
      if (hasH) lh += '<span class="ov-lg"><i class="ov-sw ov-sw-dash" style="border-color:#0FA79B"></i>相对湿度均值<em>%RH · 右轴</em></span>';
      lh += '<span class="ov-lg"><i class="ov-sw-band"></i>示意基准带 4.0±0.5 ℃<em>非方案阈值</em></span></div>';
      lh += '<div class="ov-now">' +
        '<span class="ov-now-item" title="' + esc(zoneTxt) + '"><span class="ov-now-k">当前均温</span><b class="ov-num">' + (cur.temp === null ? '—' : cur.temp.toFixed(1)) + '</b><span class="ov-now-u">℃</span>' +
          (grade ? '<span class="ov-chip tone-' + grade.tone + '">' + grade.txt + '</span>' : '') + '</span>' +
        '<span class="ov-now-item"><span class="ov-now-k">当前湿度</span><b class="ov-num">' + (cur.rh === null ? '—' : cur.rh.toFixed(1)) + '</b><span class="ov-now-u">%RH</span>' +
          (cur.rh === null && st.real ? '<span class="ov-chip tone-off">未上报</span>' : '') + '</span>' +
      '</div>';
      legend.innerHTML = lh;
    }

    /* 说明行（不补造、口径如实） */
    var note = byId('ovTrendNote');
    if (note) {
      var bits = [];
      bits.push(pts.length ? ('范围：' + zoneTxt + ' · ' + pts.length + ' 个测温点') : '当前分区无温湿度测点');
      if (!hasT && !hasH) bits.push('暂无可用数据帧，不补造曲线');
      else if (st.real) bits.push('实机数据帧 ' + actual + ' 帧' + (actual < cfg.n ? '（会话跨度不足 ' + cfg.n + ' 帧，未覆盖时段留空）' : ''));
      else bits.push('演示/模拟曲线（非实测）');
      bits.push('基准带 4.0±0.5 ℃ 为界面示意，待试点标定');
      note.textContent = bits.join(' · ');
      note.title = note.textContent;
    }

    var host = byId('ovTrendChart'); if (!host) return;
    if (pts.length === 0 || (!hasT && !hasH)) {
      host.innerHTML = '<div class="ov-empty"><span class="ov-empty-ico">' + icon('chart') + '</span><b>' +
        (pts.length === 0 ? '当前分区无温湿度测点' : '暂无可用的温湿度数据帧') + '</b><span>' +
        (pts.length === 0
          ? '当前分区无温湿度测点；请选择其他库区，或到「气体与 VOC」查看气体浓度趋势。'
          : (st.real ? '等待设备上报温湿度数据；未接入 / 断线测点显示「—」，不以 0 代替、不绘制虚拟曲线。' : '模拟数据源尚未生成数据帧。')) +
        '</span></div>';
      return;
    }
    drawTrendChart(host, { labels: labels, full: fulls, temp: temp, rh: rh, hasH: hasH });
  }

  /* =========================================================
     4. 设备运行状态（由当前帧与连接状态推导）
     ========================================================= */
  function renderDevices(rows) {
    var el = byId('ovDevList'); if (!el) return;
    var st = getState() || {};
    var ptsAll = getPoints();
    var tempPts = ptsAll.filter(function (p) { return p.kind === 'temp'; });
    var gasPts = ptsAll.filter(function (p) { return p.kind === 'gas'; });
    var byP = {};
    rows.forEach(function (r) { byP[r.p.id] = r; });

    /* 测温探头 */
    var tOnline = 0, tFault = 0, tNa = 0;
    tempPts.forEach(function (p) {
      var r = byP[p.id];
      var sts = r ? (r.st || []) : ['未接入'];
      if (sts.indexOf('探头故障') >= 0) tFault++;
      else if (sts.indexOf('未接入') >= 0 || !r || r.v.temp === null) tNa++;
      else tOnline++;
    });
    var tTone = tFault > 0 ? 'bad' : (tOnline === 0 ? 'off' : (tNa > 0 ? 'warn' : 'ok'));
    var tTxt = tFault > 0 ? ('故障 ' + tFault) : (tOnline === 0 ? '未接入' : ('在线 ' + tOnline + '/' + tempPts.length));
    var tSub = (tFault > 0 || tNa > 0)
      ? ('在线 ' + tOnline + ' · 故障 ' + tFault + (tNa ? ' · 未接入 ' + tNa : ''))
      : (tempPts.length + ' 个测温点 · 送风口/堆芯/回风/死角/库外' + (st.real ? '' : ' · 演示读数'));

    /* 气体探头 */
    var gOnline = 0, gBad = 0, gWarn = 0;
    gasPts.forEach(function (p) {
      var r = byP[p.id]; if (!r) return;
      var has = num(r.v.o2) !== null || num(r.v.co2) !== null || num(r.v.c2h4) !== null;
      if (!has || (r.st || []).indexOf('未接入') >= 0) return;
      gOnline++;
      var sev = 0;
      (r.st || []).forEach(function (s) { var v = (typeof SEVERITY !== 'undefined' && SEVERITY[s]) || 0; if (v > sev) sev = v; });
      if (sev >= 3) gBad++; else if (sev === 2) gWarn++;
    });
    var gTone, gTxt;
    if (gOnline === 0) { gTone = 'off'; gTxt = '未接入'; }
    else if (gBad > 0) { gTone = 'bad'; gTxt = '超限 ' + gBad; }
    else if (gWarn > 0) { gTone = 'warn'; gTxt = '预警 ' + gWarn; }
    else { gTone = 'ok'; gTxt = '在线 ' + gOnline + '/' + gasPts.length; }
    var gSub = gOnline > 0
      ? ('O₂ / CO₂' + (st.ethylene ? ' / C₂H₄' : '（乙烯未配置）') + ' · ' + (st.real ? '实机帧' : '演示读数'))
      : '选配探头 · 当前帧无浓度上报';

    /* 能耗计量 */
    var en = num(st.frame && st.frame.energy ? st.frame.energy.cumulative : null);
    var eTone, eTxt, eSub;
    if (en === null) { eTone = 'off'; eTxt = '未接入'; eSub = 'INA219 计量模块未上报 · 不以 0 代替'; }
    else if (!st.real) { eTone = 'sim'; eTxt = '演示值'; eSub = '累计 ' + fmtWhSafe(fanEnergyWh(en)) + ' Wh · 模拟数据源生成'; }
    else { eTone = 'ok'; eTxt = '在线'; eSub = '累计 ' + fmtWhSafe(fanEnergyWh(en)) + ' Wh · INA219 实机'; }

    /* 摄像头（沿用原 initCam / MQTT 通道状态） */
    var camEl = byId('camState');
    var camTxt = camEl && camEl.textContent ? camEl.textContent.trim() : '';
    var camTone = 'warn', camWord = '检测中';
    if (/在线/.test(camTxt)) { camTone = 'ok'; camWord = '在线'; }
    else if (/等待/.test(camTxt)) { camTone = 'warn'; camWord = '等待画面'; }
    else if (/失败|不可用|未接入|断开/.test(camTxt)) { camTone = 'bad'; camWord = '未连接'; }
    else if (!camTxt) { camTone = 'off'; camWord = '未知'; }
    var camSub = 'QVGA 320×240 · ' + esc(camTxt || '未初始化') + ' <button type="button" class="ov-link" data-ov-cam>查看画面' + icon('arrow') + '</button>';

    /* 21VOC 模块（演示模式为贴近实机的模拟基线；实机缺项时为模拟补位并如实标注） */
    var vocRaw = st.frame && st.frame.raw ? st.frame.raw.voc : null;
    var vocOk = !!(vocRaw && vocRaw.ok !== false && num(vocRaw.voc) !== null);
    var vocSim = !!(vocOk && (!st.real || vocRaw.simFallback));
    var vocTone = vocOk ? (vocSim ? 'sim' : 'ok') : 'off';
    var vocTxt = vocOk ? (vocSim ? (st.real ? '模拟补位' : '演示值') : '在线') : '未接入';
    var vocSub = vocOk
      ? ('VOC ' + num(vocRaw.voc).toFixed(0) + ' μg/m³ · ' + (vocSim ? (st.real ? '实机未上报，模拟补位' : '贴近实机的演示基线') : '模块上报'))
      : '21VOC 模块未上报数据';

    /* 数据链路 */
    var sim = !st.real, proto = '';
    try {
      if (typeof Conn !== 'undefined' && Conn.cfg) {
        sim = Conn.cfg.dataSource === 'simulation';
        proto = String(Conn.cfg.protocol || Conn.cfg.dataSource || '');
      }
    } catch (e) {}
    var frames = (st.frames && st.frames.length) || 0;
    var lTone, lTxt, lSub;
    if (sim) { lTone = 'sim'; lTxt = '模拟数据源'; lSub = '演示/模拟数据 · 非实测 · 可用帧 ' + frames + ' 帧'; }
    else if (st.connStatus === 'connected') { lTone = 'ok'; lTxt = '已连接'; lSub = (proto || 'hardware') + ' · 可用帧 ' + frames + ' 帧'; }
    else if (st.connStatus === 'connecting') { lTone = 'warn'; lTxt = '连接中'; lSub = '等待数据源握手'; }
    else if (st.connStatus === 'error') { lTone = 'bad'; lTxt = '连接失败'; lSub = '请检查热点与连接配置'; }
    else { lTone = 'off'; lTxt = '未连接'; lSub = '等待数据源接入'; }

    var devs = [
      { icon: 'thermo', name: '测温探头', sub: tSub, tone: tTone, txt: tTxt },
      { icon: 'wind', name: '气体探头', sub: gSub, tone: gTone, txt: gTxt },
      { icon: 'meter', name: '能耗计量', sub: eSub, tone: eTone, txt: eTxt },
      { icon: 'cam', name: '摄像头', sub: camSub, tone: camTone, txt: camWord },
      { icon: 'leaf', name: '21VOC 模块', sub: vocSub, tone: vocTone, txt: vocTxt },
      { icon: 'wifi', name: '数据链路', sub: lSub, tone: lTone, txt: lTxt }
    ];

    el.innerHTML = devs.map(function (dv) {
      return '<div class="ov-dev" data-tone="' + dv.tone + '">' +
        '<span class="ov-dev-ico" aria-hidden="true">' + icon(dv.icon) + '</span>' +
        '<span class="ov-dev-main"><span class="ov-dev-name">' + esc(dv.name) + '</span><span class="ov-dev-sub">' + dv.sub + '</span></span>' +
        '<span class="ov-dev-side"><span class="ov-chip tone-' + dv.tone + '">' + esc(dv.txt) + '</span></span>' +
      '</div>';
    }).join('');

    var tag = byId('ovDevTag');
    if (tag) {
      var c = { ok: 0, warn: 0, bad: 0, off: 0, sim: 0 };
      devs.forEach(function (d) { c[d.tone] = (c[d.tone] || 0) + 1; });
      var parts = [];
      if (c.ok) parts.push('在线 ' + c.ok);
      if (c.sim) parts.push('模拟 ' + c.sim);
      if (c.warn) parts.push('关注 ' + c.warn);
      if (c.bad) parts.push('异常 ' + c.bad);
      if (c.off) parts.push('未接入 ' + c.off);
      tag.textContent = parts.join(' · ');
      tag.title = '在线 ' + c.ok + ' · 模拟/演示 ' + c.sim + ' · 关注 ' + c.warn + ' · 异常 ' + c.bad + ' · 未接入 ' + c.off + '（共 6 类设备）';
    }
  }

  /* =========================================================
     5. 实时报警与通知
     ========================================================= */
  function lvRank(a) { return a && a.lv === 'high' ? 0 : (a && a.lv === 'warn' ? 1 : 2); }
  var PROC_TXT = ['未处理', '处理中', '已处理'];
  var PROC_TONE = ['bad', 'warn', 'ok'];
  /* 阶段九：图表拾取点（跨重绘保留，范围/数据变化自动失效） */
  var chartPick = -1, chartPickSig = '';

  function alarmRowHTML(a, st) {
    var lv = a.lv === 'high' ? 'high' : (a.lv === 'warn' ? 'warn' : 'info');
    var val = a.value === null || a.value === undefined ? '—' : String(a.value);
    if (!st.ethylene && val.indexOf('乙烯') >= 0) val = '换气周期替代判定';
    var proc = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
    var sig = '声光 ' + (a.siren === '已触发' ? '已触发' : '已静音') + ' · 推送 ' + (a.push || '—');
    return '<div class="ov-alarm" data-lv="' + lv + '">' +
      '<span class="ov-alarm-dot" aria-hidden="true"></span>' +
      '<span class="ov-alarm-type" title="' + esc((lv === 'high' ? '报警' : (lv === 'warn' ? '警告' : '提示')) + ' · ' + a.type) + '">' + esc(a.type) + '</span>' +
      '<span class="ov-alarm-pt" title="触发测点 ' + esc(a.point) + '">' + esc(a.point) + '</span>' +
      '<span class="ov-alarm-val" title="' + esc(val) + '">' + esc(val) + '</span>' +
      '<span class="ov-alarm-dur" title="持续时间">' + esc(String(a.dur === undefined || a.dur === null ? '—' : a.dur)) + ' min</span>' +
      '<span class="ov-alarm-x" title="' + esc(sig) + '">' + esc(sig) + '</span>' +
      '<span class="ov-chip tone-' + PROC_TONE[proc] + '">' + PROC_TXT[proc] + '</span>' +
      (proc < 2
        ? '<button type="button" class="ov-ack" data-ov-ack="' + esc(String(a.id)) + '">确认处理</button>'
        : '<span class="ov-ack-done">已闭环</span>') +
    '</div>';
  }

  function renderAlerts() {
    var st = getState() || {};
    var alarms = (st.alarms || []).filter(function (a) { return !!a; });
    var pending = 0, doing = 0, done = 0;
    alarms.forEach(function (a) {
      if (a.proc === 0) pending++; else if (a.proc === 1) doing++; else done++;
    });
    var active = pending + doing;
    var list = alarms.map(function (a, i) { return { a: a, i: i }; })
      .filter(function (x) { return x.a.proc < 2; })
      .sort(function (x, y) {
        if (x.a.proc !== y.a.proc) return x.a.proc - y.a.proc;
        var rx = lvRank(x.a), ry = lvRank(y.a);
        if (rx !== ry) return rx - ry;
        return x.i - y.i;
      });

    var head = byId('ovAlertsHead');
    if (head) {
      head.innerHTML =
        '<span class="ov-head-count">未处理 <b>' + pending + '</b> · 处理中 <b>' + doing + '</b> · 已处理 <b>' + done + '</b></span>' +
        '<span class="ov-tag tone-' + (st.real ? 'ok' : 'sim') + '">' + (st.real ? '实机数据' : '演示数据') + '</span>' +
        '<button type="button" class="ov-btn ov-btn-ghost" data-ov-go="alarm"><span>进入报警中心</span>' + icon('arrow') + '</button>';
    }

    var listEl = byId('ovAlarmList');
    if (listEl) {
      if (!list.length) {
        listEl.innerHTML = '<div class="ov-empty ov-empty-sm"><span class="ov-empty-ico">' + icon('check') + '</span><b>当前无未处理报警</b><span>' +
          (alarms.length ? ('共 ' + alarms.length + ' 条已处理记录，可在报警中心查看') : '数据源未上报报警事件') + '</span></div>';
      } else {
        listEl.innerHTML = list.map(function (x) { return alarmRowHTML(x.a, st); }).join('');
      }
    }
    var sum = byId('ovAlarmSum');
    if (sum) sum.textContent = '未闭环 ' + active + ' 条 · 按状态与级别排序';

    /* 通知与动态：本轮帧间变化（沿用原 state.changes 语义） */
    var ch = st.changes || { changed: [], new: [], cleared: [] };
    var changed = ch.changed || [], news = ch.new || [], cleared = ch.cleared || [];
    var chips = [];
    news.forEach(function (c) {
      if (!c) return;
      chips.push({ k: 'new', h: '新增/升级 ' + esc(c.id) + ' ' + esc(c.from) + ' → ' + esc(c.to) });
    });
    cleared.forEach(function (c) {
      if (!c) return;
      chips.push({ k: 'clear', h: '恢复 ' + esc(c.id) + ' ' + esc(c.from) + ' → ' + esc(c.to) });
    });
    changed.forEach(function (c) {
      if (!c || news.indexOf(c) >= 0 || cleared.indexOf(c) >= 0) return;
      var dv = Number(c.d || 0);
      chips.push({ k: 'shift', h: esc(c.id) + ' 读数变化 ' + (dv > 0 ? '+' : '') + dv.toFixed(1) + '℃' });
    });
    var chipsEl = byId('ovNoticeChips');
    if (chipsEl) {
      if (!chips.length) {
        chipsEl.innerHTML = '<span class="ov-nchip is-none">本轮无显著变化（阈值内波动）</span>';
      } else {
        var shown = chips.slice(0, 10);
        chipsEl.innerHTML = shown.map(function (c) {
          return '<span class="ov-nchip is-' + c.k + '"><i></i>' + c.h + '</span>';
        }).join('') + (chips.length > shown.length ? '<span class="ov-nchip is-none">另有 ' + (chips.length - shown.length) + ' 项</span>' : '');
      }
    }
    var nsum = byId('ovNoticeSum');
    if (nsum) nsum.textContent = '较上一帧 ' + chips.length + ' 处变化';

    var foot = byId('ovNoticeFoot');
    if (foot) {
      var connTxt = st.connText || (st.real ? '实机数据源' : '模拟/演示数据源');
      foot.innerHTML =
        '<span class="ov-foot-l1" title="' + esc(connTxt) + '">数据链路：' + esc(connTxt) + '</span>' +
        '<span class="ov-foot-l2">最后更新 ' + fmtTimeSafe(st.lastUpdate) + ' · 可用帧 ' + ((st.frames && st.frames.length) || 0) + ' 帧 · ' + (st.real ? '实机数据' : '演示/模拟数据') + '</span>';
    }
  }

  /* =========================================================
     交互：确认处理、范围切换、跳转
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
  function onPageClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var ack = t.closest('[data-ov-ack]');
    if (ack) { e.preventDefault(); ackAlarm(ack.getAttribute('data-ov-ack')); return; }
    var rb = t.closest('[data-ov-range]');
    if (rb) { setRange(rb.getAttribute('data-ov-range')); return; }
    var go = t.closest('[data-ov-go]');
    if (go) {
      var pg = go.getAttribute('data-ov-go');
      if (pg) { try { V2.go(pg); } catch (err) {} }
      return;
    }
    var cam = t.closest('[data-ov-cam]');
    if (cam) { try { V2.go('overview', { view: 'cam' }); } catch (err) {} return; }
  }
  function onPageKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-ov-go][role="button"]')) {
      e.preventDefault();
      try { V2.go(t.getAttribute('data-ov-go')); } catch (err) {}
    }
  }

  /* =========================================================
     渲染调度：合并同帧多次调用；仅在总览页激活时绘制
     ========================================================= */
  var mounted = false, dirty = false, rafId = 0, timId = 0, rzT = 0;
  var SCROLL_HOSTS = ['ovAlarmList', 'ovNoticeChips', 'ovDevList'];

  /* 内部滚动列表的底部渐隐（仅在可滚动且未到底时） */
  function markScroll(el) {
    if (!el || !el.classList) return;
    var over = el.scrollHeight > el.clientHeight + 1;
    el.classList.toggle('is-over', over);
    el.classList.toggle('is-end', !over || (el.scrollTop + el.clientHeight) >= (el.scrollHeight - 2));
  }
  function updateScrollHints() {
    for (var i = 0; i < SCROLL_HOSTS.length; i++) markScroll(byId(SCROLL_HOSTS[i]));
  }

  function flush() {
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
    if (timId) { clearTimeout(timId); timId = 0; }
    if (!dirty) return;
    var page = doc.querySelector('.v2-page[data-page="overview"]');
    if (!page) return;
    if (!page.classList.contains('is-active') || page.classList.contains('v2-view-cam')) return;
    dirty = false;
    try {
      var rows = getRows();
      renderBanner(rows);
      renderKpis(rows);
      renderTrend();
      renderDevices(rows);
      renderAlerts();
      updateScrollHints();
    } catch (err) {
      if (window.console && console.error) console.error('[V2 overview]', err);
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
    ['renderAll', 'renderKPI', 'renderAlarms', 'renderLive'].forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__ovWrapped) return;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        schedule();
        return r;
      };
      wrapped.__ovWrapped = true;
      window[name] = wrapped;
    });
  }

  function mount() {
    if (mounted) return;
    var page = doc.querySelector('.v2-page[data-page="overview"]');
    if (!page) return;
    mounted = true;

    /* 原「库区 / 分区」筛选工具条（#selZone / #btnReset）移入趋势卡标题右侧，沿用原 ID 与事件 */
    var ctl = byId('ovTrendCtl');
    var tb = page.querySelector('.toolbar');
    if (ctl && tb) {
      tb.classList.add('ov-toolbar');
      ctl.appendChild(tb);
    }
    if (ctl && !byId('ovRangeSeg')) {
      var seg = doc.createElement('div');
      seg.className = 'ov-seg'; seg.id = 'ovRangeSeg';
      seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', '趋势时间范围');
      seg.innerHTML = RANGES.map(function (r) {
        return '<button type="button" data-ov-range="' + r.v + '" title="' + r.title + '" aria-pressed="false">' + r.t + '</button>';
      }).join('');
      ctl.insertBefore(seg, ctl.firstChild);
    }

    var devNote = byId('ovDevNote');
    if (devNote) devNote.textContent = '由当前数据帧与连接状态推导：读数为空计「未接入」、探头故障按帧判定；不估算、不补值。';

    page.addEventListener('click', onPageClick);
    page.addEventListener('keydown', onPageKey);
    page.addEventListener('scroll', function (e) {
      var t = e.target;
      if (t && t.classList && (t.classList.contains('ov-alarm-list') || t.classList.contains('ov-notice-chips') || t.classList.contains('ov-dev-list'))) markScroll(t);
    }, true);
    wrapFns();

    window.addEventListener('hashchange', function () { schedule(); setTimeout(flush, 120); });
    window.addEventListener('resize', function () {
      clearTimeout(rzT);
      rzT = setTimeout(flush, 150);
    });
    schedule();
  }

  var origInit = V2.init;
  V2.init = function () {
    var r = origInit.apply(this, arguments);
    try { mount(); } catch (e) { if (window.console && console.error) console.error('[V2 overview] mount', e); }
    return r;
  };
  V2.overview = { refresh: function () { dirty = true; flush(); } };
})();
