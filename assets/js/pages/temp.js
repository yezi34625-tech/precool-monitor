/* =========================================================
   智慧冷链监控平台 V2 · 温度监测页（阶段四）
   - 库区状态横幅 / 4 个 KPI 标准指标卡 / 温湿度综合趋势
   - 测点在线状态 / 温度报警与通知
   - 库区温度分布 / 测点温度对比与参考区间 / 温度异常统计
   - 测点明细表 / 温度历史追溯表（整行页签）
   - 数据全部来自现有 state / allPointRows / POINTS / ZONES /
     frameSlice / rangeCfg / pointStatuses 等既有数据层，
     只读复用，不虚构、不补 0；实机空值显示「— / 未接入」
   - 旧 #planCard / 趋势卡 / #pointsCard 保留 DOM 但隐藏
     （旧渲染函数继续写入），不修改原数据层与适配器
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

  /* ---------- 内联线性图标（与总览页同一套） ---------- */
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
  function getZones() { try { return ZONES || []; } catch (e) { return []; } }
  function getBatchList() { try { return BATCHES || []; } catch (e) { return []; } }
  function zoneName(id) {
    var z = getZones().filter(function (x) { return x.id === id; })[0];
    return z ? z.name : id;
  }
  function zoneSel() { var st = getState(); return (st && st.zone) || 'ALL'; }
  function rangeSel() { var st = getState(); return (st && st.range) || '6h'; }
  function getRangeCfg() { try { return rangeCfg(); } catch (e) { return { n: 25, step: 15, label: '近 6 小时' }; } }
  function getTimes(cfg) { try { return seriesTimes(cfg) || []; } catch (e) { return []; } }
  function getFrameSlice(cfg) { try { return frameSlice(cfg) || []; } catch (e) { return []; } }
  function durationOf(p, st) {
    var s = getState() || {};
    if (s.real) return null; /* 实机越限时长待接入/标定，不用演示随机值冒充 */
    try { return (typeof durationFor === 'function') ? durationFor(p, st) : 0; } catch (e) { return 0; }
  }
  function updatedOf(p) {
    try { return (typeof updatedFor === 'function') ? updatedFor(p) : fmtTimeSafe(getState().lastUpdate); } catch (e) { return '—'; }
  }
  function tempPoints() { return getPoints().filter(function (p) { return p.kind === 'temp'; }); }
  function tempRows() { return getRows().filter(function (r) { return r.p && r.p.kind === 'temp'; }); }

  /* 趋势/对比的测点范围：全库=库内 Z1–Z4（不含库外基准）；选中库区=该区测点（含 Z5） */
  function scopePoints() {
    var z = zoneSel();
    return tempPoints().filter(function (p) {
      if (z === 'ALL') return p.zone !== 'Z5';
      return p.zone === z;
    });
  }
  function scopeRows(rows) {
    var z = zoneSel();
    return rows.filter(function (r) {
      if (z === 'ALL') return r.p.zone !== 'Z5';
      return r.p.zone === z;
    });
  }
  function allScopeRows(rows) {
    var z = zoneSel();
    return z === 'ALL' ? rows : rows.filter(function (r) { return r.p.zone === z; });
  }

  /* 状态分档（与 pointStatuses 的四档判定口径一致） */
  function classify(r) {
    var sts = (r && r.st) || [];
    var sev = 0;
    sts.forEach(function (s) { var v = (typeof SEVERITY !== 'undefined' && SEVERITY[s]) || 0; if (v > sev) sev = v; });
    if (sts.indexOf('未接入') >= 0) return { key: 'na', txt: '未接入', tone: 'off', sev: 0, bad: false };
    if (sts.indexOf('探头故障') >= 0) return { key: 'fault', txt: '探头故障', tone: 'bad', sev: 5, bad: true };
    if (sts.indexOf('明显偏高') >= 0) return { key: 'high', txt: '明显偏高', tone: 'bad', sev: 4, bad: true };
    if (sts.indexOf('轻度偏高') >= 0) return { key: 'mild', txt: '轻度偏高', tone: 'warn', sev: 2, bad: false };
    if (sts.indexOf('偏低') >= 0) return { key: 'low', txt: '偏低', tone: 'info', sev: 1, bad: false };
    return { key: 'ok', txt: sts[0] || '达标', tone: 'ok', sev: sev, bad: false };
  }
  function gradeTemp(t) {
    if (t === null) return null;
    if (t < 3.5) return { txt: '偏低', tone: 'info' };
    if (t <= 4.5) return { txt: '达标', tone: 'ok' };
    if (t <= 6.0) return { txt: '轻度偏高', tone: 'warn' };
    return { txt: '明显偏高', tone: 'bad' };
  }

  /* 帧聚合：温度均值 / 湿度均值 / 区间最高最低（空值不参与、不补 0） */
  function aggregateFrame(f, pts) {
    var t = [], h = [], hi = null, lo = null;
    if (f && f.points) {
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var v = f.points[p.id];
        if (!v) continue;
        var a = num(v.temp), b = num(v.rh);
        if (a !== null) {
          t.push(a);
          if (!hi || a > hi.temp) hi = { id: p.id, temp: a };
          if (!lo || a < lo.temp) lo = { id: p.id, temp: a };
        }
        if (b !== null) h.push(b);
      }
    }
    var ta = avg(t), ha = avg(h);
    return {
      temp: ta === null ? null : r2(ta),
      rh: ha === null ? null : r2(ha),
      min: lo === null ? null : r2(lo.temp),
      max: hi === null ? null : r2(hi.temp),
      hi: hi, lo: lo, n: t.length
    };
  }

  /* 温度类报警判定：测点编号 T-* 或 超温/低温/探头故障 */
  function isTempAlarm(a) {
    if (!a) return false;
    var p = String(a.point || '');
    return /^T-/.test(p) || a.type === '超温' || a.type === '低温' || a.type === '探头故障';
  }
  function tempAlarms() {
    var st = getState() || {};
    return (st.alarms || []).filter(isTempAlarm);
  }
  function lvRank(a) { return a && a.lv === 'high' ? 0 : (a && a.lv === 'warn' ? 1 : 2); }
  var PROC_TXT = ['未处理', '处理中', '已处理'];
  var PROC_TONE = ['bad', 'warn', 'ok'];

  /* =========================================================
     1. 库区状态横幅
     ========================================================= */
  function renderBanner(rows) {
    var el = byId('tpBanner'); if (!el) return;
    var st = getState() || {};
    var list = rows;
    var total = list.length || tempPoints().length || 0;
    var bad = 0, fault = 0, na = 0, mild = 0, low = 0, okN = 0;
    list.forEach(function (r) {
      var c = classify(r);
      if (c.key === 'na') na++;
      else if (c.key === 'fault') fault++;
      else if (c.key === 'high') bad++;
      else if (c.key === 'mild') mild++;
      else if (c.key === 'low') low++;
      else okN++;
    });
    var allNa = total > 0 && na >= total;
    var level;
    if (!list.length || allNa) level = 'offline';
    else if (bad > 0 || fault > 0) level = 'alarm';
    else if (mild > 0 || low > 0) level = 'warn';
    else level = 'ok';

    var pre, word;
    if (level === 'offline') {
      pre = st.real ? '实机' : '等待';
      word = '数据未接入';
    } else if (st.real) {
      pre = '实机';
      word = (fault > 0) ? '探头故障' : (bad > 0 ? '温度告警' : ((mild > 0 || low > 0) ? '温度预警' : '温度正常'));
    } else {
      pre = '预冷中';
      word = (fault > 0) ? '探头故障' : (bad > 0 ? '分区调控' : ((mild > 0 || low > 0) ? '温度预警' : '温度平稳'));
    }

    var z = zoneSel();
    var zoneTxt = z === 'ALL' ? '全库' : zoneName(z);
    var mrows = scopeRows(rows);
    var mvals = mrows.map(function (r) { return num(r.v.temp); }).filter(function (v) { return v !== null; });
    var mavg = mvals.length ? r1(avg(mvals)) : null;
    var mspr = mvals.length > 1 ? r1(Math.max.apply(null, mvals) - Math.min.apply(null, mvals)) : null;
    var grade = (z === 'Z5') ? null : gradeTemp(mavg);
    var alarms = tempAlarms();
    var active = alarms.filter(function (a) { return a && a.proc < 2; }).length;
    var srcLabel = st.real ? '实机数据' : '演示数据';
    var srcTone = st.real ? 'ok' : 'sim';
    var inZoneTotal = list.filter(function (r) { return r.p.zone !== 'Z5'; }).length || 4;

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
          (z === 'Z5' ? '库外温度' : '库内均温') + ' <b>' + (mavg === null ? '—' : mavg.toFixed(1) + ' ℃') + '</b>' +
          (grade ? '<span class="ov-chip tone-' + grade.tone + '">' + grade.txt + '</span>' : '') +
          '<i class="ov-dot-sep"></i>最大温差 <b>' + (mspr === null ? '—' : mspr.toFixed(1) + ' ℃') + '</b>' +
          '<i class="ov-dot-sep"></i>异常 <b>' + bad + '/' + inZoneTotal + '</b>' +
          '<i class="ov-dot-sep"></i>预警 <b>' + (mild + low) + '</b>' +
          '<i class="ov-dot-sep"></i>故障 <b>' + fault + '</b>' +
          (na ? '<i class="ov-dot-sep"></i>未接入 <b>' + na + '</b>' : '') +
          '<i class="ov-dot-sep"></i>数据源 <b>' + esc(st.real ? '实机数据帧' : '模拟/演示数据') + '</b>' +
        '</div>' +
      '</div>' +
      '<div class="ov-banner-right">' +
        '<div class="ov-banner-time"><span class="ov-btk">最后更新</span><b class="ov-num">' + fmtTimeSafe(st.lastUpdate) + '</b><span class="ov-btd">' + fmtDateSafe(st.lastUpdate) + '</span></div>' +
        '<button type="button" class="ov-btn ov-btn-' + (active > 0 ? 'primary' : 'ghost') + '" data-tp-go="alarm">' + icon('bell') + '<span>查看报警' + (active > 0 ? ' · ' + active : '') + '</span></button>' +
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
    var el = byId('tpKpis'); if (!el) return;
    var st = getState() || {};
    var z = zoneSel();
    var mrows = scopeRows(rows);
    var mvals = mrows.map(function (r) { return num(r.v.temp); }).filter(function (v) { return v !== null; });
    var mavg = mvals.length ? r1(avg(mvals)) : null;
    var isZ5 = z === 'Z5';
    var label1 = z === 'ALL' ? '库内均温' : (isZ5 ? '库外环境温度' : '分区均温');
    var grade = isZ5 ? null : gradeTemp(mavg);
    var hi = null, lo = null;
    mrows.forEach(function (r) {
      var t = num(r.v.temp); if (t === null) return;
      if (!hi || t > num(hi.v.temp)) hi = r;
      if (!lo || t < num(lo.v.temp)) lo = r;
    });
    var sub1, sub1T;
    if (mavg === null) {
      sub1 = st.real ? '当前范围读数缺失（未接入）· 不以 0 代替' : '暂无可用测温数据';
      sub1T = sub1;
    } else if (z === 'ALL') {
      sub1 = '库内 4 个测温点均值（不含库外）· 区间 <b>' + (lo ? num(lo.v.temp).toFixed(1) : '—') + '–' + (hi ? num(hi.v.temp).toFixed(1) : '—') + ' ℃</b>';
      sub1T = '库内 4 个测温点均值（不含库外环境点）· 区间 ' + (lo ? lo.p.id + ' ' + num(lo.v.temp).toFixed(1) : '—') + ' ~ ' + (hi ? hi.p.id + ' ' + num(hi.v.temp).toFixed(1) : '—') + ' ℃ · 基准带 3.5–4.5 ℃ 示意待标定';
    } else {
      var row0 = mrows[0];
      sub1 = zoneName(z) + ' · ' + (row0 ? row0.p.id : '—') + ' · ' + (st.real ? '实机读数' : '演示读数');
      sub1T = sub1;
    }

    var spr = mvals.length > 1 ? r1(Math.max.apply(null, mvals) - Math.min.apply(null, mvals)) : null;
    var sprTxt = spr === null ? '—' : spr.toFixed(1);
    var sprTag = '目标 ≤1℃·待验证';
    var sub2, sub2T;
    if (spr === null) {
      sub2 = mvals.length === 0 ? '当前范围无可用温度读数，不计算温差' : '当前范围仅 1 个测温点，不计算温差';
      sub2T = sub2;
    } else {
      sub2 = '最高 <b>' + esc(hi.p.id) + ' ' + num(hi.v.temp).toFixed(1) + ' ℃</b> · 最低 <b>' + esc(lo.p.id) + ' ' + num(lo.v.temp).toFixed(1) + ' ℃</b>';
      sub2T = '最高 ' + hi.p.id + ' ' + num(hi.v.temp).toFixed(1) + ' ℃ · 最低 ' + lo.p.id + ' ' + num(lo.v.temp).toFixed(1) + ' ℃ · 方案目标多点温差 ≤1 ℃（待试点标定）';
    }

    var abn = 0, mild = 0, low = 0, na = 0, okN = 0, fault = 0;
    mrows.forEach(function (r) {
      var c = classify(r);
      if (c.key === 'na') na++;
      else if (c.key === 'fault') fault++;
      else if (c.key === 'high') abn++;
      else if (c.key === 'mild') mild++;
      else if (c.key === 'low') low++;
      else okN++;
    });
    var badN = abn + fault;
    var sub3 = '预警（轻度偏高/偏低）<b>' + (mild + low) + '</b> · 达标 <b>' + okN + '</b>' + (na ? ' · 未接入 <b>' + na + '</b>' : '') + ' · 点击进入报警中心';
    var sub3T = '异常测点=明显偏高+探头故障；预警=轻度偏高+偏低；达标 ' + okN + ' · 未接入 ' + na + ' · 点击进入报警中心';

    var online = 0, off = 0, faultAll = 0;
    rows.forEach(function (r) {
      var c = classify(r);
      if (c.key === 'na') off++;
      else if (c.key === 'fault') faultAll++;
      else if (num(r.v.temp) !== null) online++;
    });
    var totalPts = rows.length || tempPoints().length || 5;
    var sub4 = '故障 <b>' + faultAll + '</b> · 未接入 <b>' + off + '</b> · ' + totalPts + ' 个温湿度探头（含库外基准）';

    el.innerHTML =
      kpiCard({
        cls: 'tp-kpi-temp', icon: 'thermo', label: label1, tag: st.real ? '实机' : '演示',
        value: mavg === null ? '—' : mavg.toFixed(1), unit: '℃', sub: sub1, subTitle: sub1T
      }) +
      kpiCard({
        cls: 'tp-kpi-spread', icon: 'compare', label: z === 'ALL' ? '库内最大温差' : '测点温差', tag: sprTag,
        value: sprTxt, unit: '℃', sub: sub2, subTitle: sub2T
      }) +
      kpiCard({
        cls: 'ov-kpi-alarm' + (badN > 0 ? ' is-alarm' : '') + ' is-clickable', icon: 'alert', label: '异常测点',
        tag: badN > 0 ? '需关注' : '无异常',
        value: String(badN), unit: '个', sub: sub3, subTitle: sub3T,
        attrs: ' data-tp-go="alarm" role="button" tabindex="0" aria-label="异常测点 ' + badN + ' 个，进入报警中心"'
      }) +
      kpiCard({
        cls: 'tp-kpi-online', icon: 'wifi', label: '测温点在线', tag: st.real ? '实机' : '演示',
        value: String(online), unit: '/ ' + totalPts + ' 在线', sub: sub4, subTitle: sub4
      });
  }

  /* =========================================================
     3. 温湿度综合趋势图（双轴 + 分区区间带，手写 SVG）
     ========================================================= */
  function drawTrendChart(host, d) {
    var W = Math.max(280, Math.round(host.clientWidth || 0));
    var H = Math.max(140, Math.round(host.clientHeight || 0));
    var n = d.temp.length;
    var P = { l: 40, r: d.hasH ? 44 : 16, t: 16, b: 24 };
    var iw = W - P.l - P.r, ih = H - P.t - P.b;
    if (iw < 60 || ih < 40) return;

    var tPool = [];
    for (var q = 0; q < n; q++) {
      if (d.temp[q] !== null) tPool.push(d.temp[q]);
      if (d.hasBand) {
        if (d.min[q] !== null) tPool.push(d.min[q]);
        if (d.max[q] !== null) tPool.push(d.max[q]);
      }
    }
    var tMinV = Math.min.apply(null, tPool), tMaxV = Math.max.apply(null, tPool);
    var yMin = Math.floor(Math.min(3.0, tMinV - 0.3));
    var yMax = Math.ceil(Math.max(5.5, tMaxV + 0.5));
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
      '<linearGradient id="tpGradT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2563EB" stop-opacity=".20"/><stop offset="1" stop-color="#2563EB" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="tpGradH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0FA79B" stop-opacity=".14"/><stop offset="1" stop-color="#0FA79B" stop-opacity="0"/></linearGradient>' +
      '</defs>');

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
      return seg.map(function (i, k2) { return (k2 ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(vals[i]).toFixed(1); }).join(' ');
    }
    function areaD(seg, vals, Y) {
      if (seg.length < 2) return '';
      return lineD(seg, vals, Y) + ' L' + X(seg[seg.length - 1]).toFixed(1) + ',' + baseY.toFixed(1) + ' L' + X(seg[0]).toFixed(1) + ',' + baseY.toFixed(1) + ' Z';
    }

    /* 分区温度区间（最高–最低）面积带，置底 */
    if (d.hasBand) {
      var rseg = [], rcur = [];
      for (var bi = 0; bi < n; bi++) {
        if (d.min[bi] !== null && d.max[bi] !== null) rcur.push(bi);
        else if (rcur.length) { rseg.push(rcur); rcur = []; }
      }
      if (rcur.length) rseg.push(rcur);
      rseg.forEach(function (seg) {
        if (seg.length < 2) return;
        var top = seg.map(function (i, k2) { return (k2 ? 'L' : 'M') + X(i).toFixed(1) + ',' + YT(d.max[i]).toFixed(1); }).join(' ');
        var bot = seg.slice().reverse().map(function (i) { return 'L' + X(i).toFixed(1) + ',' + YT(d.min[i]).toFixed(1); }).join(' ');
        parts.push('<path d="' + top + ' ' + bot + ' Z" fill="#2563EB" opacity=".085"/>');
      });
    }

    /* 湿度（右轴，虚线，置底） */
    if (d.hasH) {
      segsOf(d.rh).forEach(function (seg) {
        var ad = areaD(seg, d.rh, YH);
        if (ad) parts.push('<path d="' + ad + '" fill="url(#tpGradH)"/>');
        parts.push('<path d="' + lineD(seg, d.rh, YH) + '" fill="none" stroke="#0FA79B" stroke-width="1.9" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round"/>');
        if (seg.length === 1) parts.push('<circle cx="' + X(seg[0]).toFixed(1) + '" cy="' + YH(d.rh[seg[0]]).toFixed(1) + '" r="3" fill="#fff" stroke="#0FA79B" stroke-width="2"/>');
      });
    }
    /* 温度（左轴，实线 + 渐变面积） */
    segsOf(d.temp).forEach(function (seg) {
      var ad = areaD(seg, d.temp, YT);
      if (ad) parts.push('<path d="' + ad + '" fill="url(#tpGradT)"/>');
      parts.push('<path d="' + lineD(seg, d.temp, YT) + '" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>');
      if (seg.length === 1) parts.push('<circle cx="' + X(seg[0]).toFixed(1) + '" cy="' + YT(d.temp[seg[0]]).toFixed(1) + '" r="3.2" fill="#fff" stroke="#2563EB" stroke-width="2"/>');
    });
    /* 末端标记（最近一帧真实位置） */
    for (var ti = n - 1; ti >= 0; ti--) {
      if (d.temp[ti] !== null) {
        var tX = X(ti), tY = YT(d.temp[ti]);
        parts.push('<circle cx="' + tX.toFixed(1) + '" cy="' + tY.toFixed(1) + '" r="6" fill="#2563EB" opacity=".14"/><circle cx="' + tX.toFixed(1) + '" cy="' + tY.toFixed(1) + '" r="3.2" fill="#fff" stroke="#2563EB" stroke-width="2"/>');
        break;
      }
    }
    if (d.hasH) {
      for (var hi2 = n - 1; hi2 >= 0; hi2--) {
        if (d.rh[hi2] !== null) {
          var hX = X(hi2), hY = YH(d.rh[hi2]);
          parts.push('<circle cx="' + hX.toFixed(1) + '" cy="' + hY.toFixed(1) + '" r="3" fill="#fff" stroke="#0FA79B" stroke-width="2"/>');
          break;
        }
      }
    }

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
      '<svg class="ov-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(d.aria || '温湿度综合趋势：温度（左轴 ℃）与相对湿度（右轴 %RH）') + '">' +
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
    var sig = (d.labels || []).length + '|' + (d.labels || []).join(',') + '|' + (d.tempName || '');
    if (chartPickSig !== sig) { chartPick = -1; chartPickSig = sig; }
    var pickIdx = chartPick >= 0 && chartPick < n ? chartPick : -1;
    function paint(idx) {
      var x = X(idx);
      cross.setAttribute('x1', x.toFixed(1)); cross.setAttribute('x2', x.toFixed(1)); cross.style.display = '';
      var h = '';
      if (d.temp[idx] !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YT(d.temp[idx]).toFixed(1) + '" r="3.8" fill="#fff" stroke="#2563EB" stroke-width="2"/>';
      if (d.hasH && d.rh[idx] !== null) h += '<circle cx="' + x.toFixed(1) + '" cy="' + YH(d.rh[idx]).toFixed(1) + '" r="3.6" fill="#fff" stroke="#0FA79B" stroke-width="2"/>';
      hov.innerHTML = h;
      var rows = '<div class="ov-tip-r"><i style="background:#2563EB"></i><span>' + esc(d.tempName || '温度') + '</span><b>' + (d.temp[idx] === null ? '—' : d.temp[idx].toFixed(1) + ' ℃') + '</b></div>';
      if (d.hasBand) {
        rows += '<div class="ov-tip-r"><i style="background:#93B4F5"></i><span>区间最高</span><b>' + (d.max[idx] === null ? '—' : d.max[idx].toFixed(1) + ' ℃') + '</b></div>';
        rows += '<div class="ov-tip-r"><i style="background:#C7D9F8"></i><span>区间最低</span><b>' + (d.min[idx] === null ? '—' : d.min[idx].toFixed(1) + ' ℃') + '</b></div>';
      }
      rows += '<div class="ov-tip-r"><i style="background:#0FA79B"></i><span>相对湿度均值</span><b>' + (d.hasH && d.rh[idx] !== null ? d.rh[idx].toFixed(1) + ' %RH' : '—') + '</b></div>';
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
    function hide() {
      if (pickIdx >= 0) return;
      tip.style.display = 'none'; cross.style.display = 'none'; hov.innerHTML = '';
    }
    function setPick(idx) {
      if (idx < 0 || idx >= n) {
        chartPick = -1; pickIdx = -1;
        tip.classList.remove('is-pin'); host.classList.remove('is-picked');
        hide(); return;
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
    function move(e) {
      if (pickIdx >= 0) return;
      paint(idxOf(e));
      place(e);
    }
    hit.addEventListener('mousemove', move);
    hit.addEventListener('mouseleave', hide);
    hit.addEventListener('touchmove', function (e) { if (e.touches && e.touches[0]) move(e.touches[0]); }, { passive: true });
    hit.addEventListener('touchend', hide);
    hit.addEventListener('click', function (e) {
      var i = idxOf(e);
      setPick(i === pickIdx ? -1 : i);
    });
    host.setAttribute('tabindex', '0');
    host.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'Home' && k !== 'End' && k !== 'Escape') return;
      e.preventDefault();
      if (k === 'Escape') { setPick(-1); return; }
      var cur = pickIdx >= 0 ? pickIdx : (k === 'End' ? n - 1 : 0);
      if (k === 'Home') cur = 0;
      else if (k === 'End') cur = n - 1;
      else cur = Math.max(0, Math.min(n - 1, cur + (k === 'ArrowLeft' ? -1 : 1)));
      setPick(cur);
    });
    if (pickIdx >= 0) setPick(pickIdx);
    else { tip.classList.remove('is-pin'); host.classList.remove('is-picked'); }
  }

  function renderTrend() {
    var st = getState() || {};
    var z = zoneSel();
    var pts = scopePoints();
    var cfg = getRangeCfg();
    var times = getTimes(cfg);
    var labels = times.map(function (t) { return t.short; });
    var fulls = times.map(function (t) { return t.full; });
    var frames = getFrameSlice(cfg);
    var temp = [], rh = [], mins = [], maxs = [];
    var hasBand = z === 'ALL' && pts.length > 1;
    for (var i = 0; i < cfg.n; i++) {
      var f = frames[i];
      if (!f || f.blank) { temp.push(null); rh.push(null); mins.push(null); maxs.push(null); continue; }
      var a = aggregateFrame(f, pts);
      temp.push(a.temp); rh.push(a.rh);
      mins.push(a.n > 1 ? a.min : null);
      maxs.push(a.n > 1 ? a.max : null);
    }
    var actual = 0;
    for (var j = 0; j < frames.length; j++) { if (frames[j] && !frames[j].blank && frames[j].points) actual++; }
    var hasT = temp.some(function (v) { return v !== null; });
    var hasH = rh.some(function (v) { return v !== null; });
    var cur = aggregateFrame(st.frame, pts);
    var isZ5 = z === 'Z5';
    var grade = isZ5 ? null : gradeTemp(cur.temp);
    var tempName = z === 'ALL' ? '库内均温' : (isZ5 ? '库外环境温度' : zoneName(z) + '温度');
    var zoneTxt = z === 'ALL' ? '库内均值（不含库外环境点）' : zoneName(z);

    /* 时间范围分段高亮 */
    var seg = byId('tpRangeSeg');
    if (seg) {
      var bs = seg.querySelectorAll('button');
      for (var k = 0; k < bs.length; k++) {
        var on = bs[k].getAttribute('data-tp-range') === rangeSel();
        bs[k].classList.toggle('is-on', on);
        bs[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
    var zsel = byId('tpZoneSel');
    if (zsel && zsel.value !== z) zsel.value = z;

    /* 图例 + 当前读数 */
    var legend = byId('tpLegend');
    if (legend) {
      var lh = '<div class="ov-lg-items">' +
        '<span class="ov-lg"><i class="ov-sw" style="background:#2563EB"></i>' + esc(tempName) + '<em>℃ · 左轴</em></span>';
      if (hasH) lh += '<span class="ov-lg"><i class="ov-sw ov-sw-dash" style="border-color:#0FA79B"></i>相对湿度均值<em>%RH · 右轴</em></span>';
      if (hasBand) lh += '<span class="ov-lg"><i class="ov-sw tp-sw-rng"></i>分区温度区间<em>最高–最低</em></span>';
      lh += '<span class="ov-lg"><i class="ov-sw-band"></i>示意基准带 4.0±0.5 ℃<em>非方案阈值</em></span></div>';
      lh += '<div class="ov-now">' +
        '<span class="ov-now-item" title="' + esc(zoneTxt) + '"><span class="ov-now-k">' + (z === 'ALL' ? '当前均温' : '当前温度') + '</span><b class="ov-num">' + (cur.temp === null ? '—' : cur.temp.toFixed(1)) + '</b><span class="ov-now-u">℃</span>' +
          (grade ? '<span class="ov-chip tone-' + grade.tone + '">' + grade.txt + '</span>' : (isZ5 ? '<span class="ov-chip tone-off">库外基准</span>' : '')) + '</span>' +
        '<span class="ov-now-item"><span class="ov-now-k">当前湿度</span><b class="ov-num">' + (cur.rh === null ? '—' : cur.rh.toFixed(1)) + '</b><span class="ov-now-u">%RH</span>' +
          (cur.rh === null && st.real ? '<span class="ov-chip tone-off">未上报</span>' : '') + '</span>' +
      '</div>';
      legend.innerHTML = lh;
    }

    /* 说明行（不补造、口径如实） */
    var note = byId('tpTrendNote');
    if (note) {
      var bits = [];
      bits.push(pts.length ? ('范围：' + zoneTxt + ' · ' + pts.length + ' 个测温点') : '当前库区无温湿度测点');
      if (!hasT && !hasH) bits.push('暂无可用数据帧，不补造曲线');
      else if (st.real) bits.push('实机数据帧 ' + actual + ' 帧' + (actual < cfg.n ? '（会话跨度不足 ' + cfg.n + ' 帧，未覆盖时段留空）' : ''));
      else bits.push('演示/模拟曲线（非实测）');
      bits.push('基准带 4.0±0.5 ℃ 为界面示意，待试点标定');
      note.textContent = bits.join(' · ');
      note.title = note.textContent;
    }

    var host = byId('tpTrendChart'); if (!host) return;
    if (pts.length === 0 || (!hasT && !hasH)) {
      host.innerHTML = '<div class="ov-empty"><span class="ov-empty-ico">' + icon('chart') + '</span><b>' +
        (pts.length === 0 ? '当前库区无温湿度测点' : '暂无可用的温湿度数据帧') + '</b><span>' +
        (pts.length === 0
          ? '请选择其他库区查看温度趋势。'
          : (st.real ? '等待设备上报温湿度数据；未接入 / 断线测点显示「—」，不以 0 代替、不绘制虚拟曲线。' : '模拟数据源尚未生成数据帧。')) +
        '</span></div>';
      return;
    }
    drawTrendChart(host, {
      labels: labels, full: fulls, temp: temp, rh: rh, hasH: hasH,
      min: mins, max: maxs, hasBand: hasBand && (mins.some(function (v) { return v !== null; })),
      tempName: tempName,
      aria: '温湿度综合趋势：' + tempName + '（左轴 ℃）与相对湿度均值（右轴 %RH）'
    });
  }

  /* =========================================================
     4. 测点在线状态（设备运行状态：5 个温湿度探头）
     ========================================================= */
  function renderProbes(rows) {
    var el = byId('tpProbeList'); if (!el) return;
    var st = getState() || {};
    var z = zoneSel();
    var pts = tempPoints();
    var byP = {};
    rows.forEach(function (r) { byP[r.p.id] = r; });
    var online = 0, fault = 0, na = 0, warn = 0, bad = 0, ok = 0;

    var html = pts.map(function (p) {
      var r = byP[p.id] || { p: p, v: { temp: null, rh: null }, st: ['未接入'] };
      var c = classify(r);
      var t = num(r.v.temp), h = num(r.v.rh);
      if (c.key === 'fault') fault++;
      else if (c.key === 'na') na++;
      else if (t === null) na++;
      else {
        online++;
        if (c.key === 'high' || c.key === 'fault') bad++;
        else if (c.key === 'mild' || c.key === 'low') warn++;
        else ok++;
      }
      var reading = t === null ? '读数缺失' : t.toFixed(1) + ' ℃' + (h === null ? '' : ' / ' + h.toFixed(1) + ' %RH');
      var sub;
      if (c.key === 'fault') sub = '信号中断（帧标记 probeFail）· 不参与均值/温差';
      else if (c.key === 'na' || t === null) sub = p.pos + ' · 读数缺失（未接入）';
      else sub = p.pos + ' · ' + reading;
      var selCls = z !== 'ALL' && p.zone === z ? ' is-sel' : '';
      return '<div class="ov-dev tp-probe' + selCls + '" data-tone="' + c.tone + '" data-tp-zone="' + p.zone + '" data-point="' + esc(p.id) + '" role="button" tabindex="0" aria-pressed="' + (z !== 'ALL' && p.zone === z ? 'true' : 'false') + '" title="' + esc(p.id + ' · ' + zoneName(p.zone) + ' · ' + sub + '（点击切换库区）') + '">' +
        '<span class="ov-dev-ico" aria-hidden="true">' + icon('thermo') + '</span>' +
        '<span class="ov-dev-main"><span class="ov-dev-name">' + esc(p.id) + ' · ' + esc(zoneName(p.zone)) + '</span><span class="ov-dev-sub">' + esc(sub) + '</span></span>' +
        '<span class="ov-dev-side"><span class="ov-chip tone-' + c.tone + '">' + esc(c.txt) + '</span></span>' +
      '</div>';
    }).join('');
    el.innerHTML = html;

    var tag = byId('tpProbeTag');
    if (tag) {
      var abn = bad + fault;
      var bits = ['在线 ' + online + '/' + pts.length, '异常 ' + abn];
      if (warn) bits.push('预警 ' + warn);
      if (ok && !abn && !warn) bits.push('全部达标');
      if (na) bits.push('未接入 ' + na);
      tag.textContent = bits.join(' · ');
      tag.title = '在线 ' + online + ' · 达标/正常 ' + ok + ' · 预警 ' + warn + ' · 异常 ' + bad + ' · 故障 ' + fault + ' · 未接入 ' + na + '（共 ' + pts.length + ' 个温湿度探头）';
    }
    var note = byId('tpProbeNote');
    if (note) {
      note.textContent = '由当前数据帧推导：读数为空计「未接入」，探头故障按帧标记；不估算、不补值。' + pts.length + ' 个温湿度探头（库内 4 个 + 库外基准 1 个）· ' + (st.real ? '实机数据帧' : '演示读数') + '；点击探头切换库区。';
      note.title = note.textContent;
    }
  }

  /* =========================================================
     5. 库区温度分布（5 库区：均温 / 分档 / 越限）
     ========================================================= */
  function renderZones(rows) {
    var el = byId('tpZoneList'); if (!el) return;
    var st = getState() || {};
    var z = zoneSel();
    var byZone = {};
    rows.forEach(function (r) { byZone[r.p.zone] = r; });
    var zones = getZones();

    el.innerHTML = zones.map(function (zn) {
      var r = byZone[zn.id] || { p: { id: zn.pts[0], zone: zn.id, kind: 'temp', pos: '' }, v: { temp: null, rh: null }, st: ['未接入'] };
      var c = classify(r);
      var t = num(r.v.temp);
      var dur = c.sev >= 2 ? durationOf(r.p, r.st || []) : 0;
      var sel = z === zn.id;
      var sub = zn.pts[0];
      if (c.sev >= 2 && (c.key === 'fault' || c.key === 'high' || c.key === 'mild')) {
        sub += ' · 越限 ' + (dur === null ? '—' : dur + ' min');
      }
      return '<button type="button" class="tp-zone' + (sel ? ' is-sel' : '') + '" data-tp-zone="' + zn.id + '" aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + esc(zn.name + ' · ' + zn.desc + '（点击联动筛选）') + '">' +
        '<span class="tp-z-top"><span class="tp-z-name">' + esc(zn.name) + '</span><span class="tp-z-code">' + esc(zn.code) + '</span></span>' +
        '<span class="tp-z-val"><b class="ov-num">' + (t === null ? '—' : t.toFixed(1)) + '</b><span>℃</span></span>' +
        '<span class="tp-z-foot"><span class="ov-chip tone-' + c.tone + '">' + esc(c.txt) + '</span><span class="tp-z-sub">' + esc(sub) + '</span></span>' +
      '</button>';
    }).join('');

    var tag = byId('tpZoneTag');
    if (tag) tag.textContent = zones.length + ' 库区 · 当前 ' + (z === 'ALL' ? '全库' : zoneName(z));
    var note = byId('tpZoneNote');
    if (note) {
      note.textContent = '5 个库区（送风口区 / 货物堆芯 / 回风区 / 库内死角 / 库外环境）每区 1 个温湿度探头；库外环境为基准，不参与库内调控判定。' + (st.real ? '实机数据帧' : '演示读数') + '；点击库区联动趋势、对比与测点表。';
      note.title = note.textContent;
    }
  }

  /* =========================================================
     6. 测点温度对比与上下限参考区间
     ---------------------------------------------------------
     横向刻度条：分段背景即参考区间（偏低 <3.5 / 达标 3.5–4.5 /
     轻度偏高 4.5–6.0 / 明显偏高 >6.0 ℃，界面示意待标定）
     ========================================================= */
  var RANGE = { low: 3.5, okHi: 4.5, high: 6.0 };
  function renderCompare(rows) {
    var el = byId('tpCompare'); if (!el) return;
    var st = getState() || {};
    var z = zoneSel();
    var inAll = rows.filter(function (r) { return r.p.zone !== 'Z5'; });
    var list = z === 'ALL' ? inAll : inAll.filter(function (r) { return r.p.zone === z; });
    var z5 = rows.filter(function (r) { return r.p.zone === 'Z5'; })[0];

    var vals = list.map(function (r) { return num(r.v.temp); }).filter(function (v) { return v !== null; });
    var lo = Math.floor(Math.min.apply(null, vals.concat([3.0])) * 2) / 2;
    var hi = Math.ceil(Math.max.apply(null, vals.concat([6.6])) * 2) / 2;
    if (hi - lo < 3) hi = lo + 3;
    function pct(v) { return climb((v - lo) / (hi - lo) * 100, 0, 100); }
    var p1 = pct(RANGE.low), p2 = pct(RANGE.okHi), p3 = pct(RANGE.high);
    var grad = 'linear-gradient(90deg,#E3EEFB 0 ' + p1.toFixed(1) + '%,#D7E7FF ' + p1.toFixed(1) + '% ' + p2.toFixed(1) + '%,#FFEAC8 ' + p2.toFixed(1) + '% ' + p3.toFixed(1) + '%,#FBD9D6 ' + p3.toFixed(1) + '% 100%)';

    var legend = '<div class="tp-c-lg" aria-hidden="true">' +
      '<span title="偏低：低于 3.5 ℃"><i style="background:#DCE9FA"></i>偏低<em>&lt;3.5</em></span>' +
      '<span title="达标：3.5–4.5 ℃"><i style="background:#BFD8FE"></i>达标<em>3.5–4.5</em></span>' +
      '<span title="轻度偏高：4.5–6.0 ℃"><i style="background:#FFD79A"></i>轻度<em>4.5–6.0</em></span>' +
      '<span title="明显偏高：高于 6.0 ℃"><i style="background:#F6B4AF"></i>明显<em>&gt;6.0</em></span>' +
    '</div>';

    var body = '';
    if (z === 'Z5') {
      var t5m = z5 ? num(z5.v.temp) : null;
      body = '<div class="ov-empty ov-empty-sm tp-c-empty"><span class="ov-empty-ico">' + icon('thermo') + '</span><b>库外环境点为环境基准</b><span>不参与库内四档对比；当前 ' + esc(z5 ? z5.p.id : 'T-EX-01') + ' ' + (t5m === null ? '—' : t5m.toFixed(1) + ' ℃') + '。切回「全库」或库内库区查看对比。</span></div>';
    } else if (!list.length) {
      body = '<div class="ov-empty ov-empty-sm tp-c-empty"><span class="ov-empty-ico">' + icon('chart') + '</span><b>当前库区无测温点</b><span>请选择其他库区。</span></div>';
    } else {
      body = list.map(function (r) {
        var c = classify(r);
        var t = num(r.v.temp);
        var sel = z !== 'ALL' && r.p.zone === z;
        return '<div class="tp-c-row' + (sel ? ' is-sel' : '') + '" data-tp-zone="' + r.p.zone + '" title="' + esc(r.p.id + ' · ' + zoneName(r.p.zone) + ' · ' + c.txt + (t === null ? '' : ' ' + t.toFixed(1) + ' ℃') + '（点击切换库区）') + '">' +
          '<span class="tp-c-id">' + esc(r.p.id) + '</span>' +
          '<span class="tp-c-track" style="background:' + grad + '">' + (t === null ? '' : '<i style="left:' + pct(t).toFixed(1) + '%;background:' + (c.tone === 'bad' ? '#D9534F' : (c.tone === 'warn' ? '#C27A0A' : '#2563EB')) + '"></i>') + '</span>' +
          '<b class="ov-num tp-c-val" data-tone="' + c.tone + '">' + (t === null ? '—' : t.toFixed(1)) + '</b>' +
        '</div>';
      }).join('');
    }

    if (z5) {
      var c5 = classify(z5);
      var t5 = num(z5.v.temp);
      body += '<div class="tp-c-z5' + (z === 'Z5' ? ' is-sel' : '') + '" data-tp-zone="Z5" title="库外环境基准点（点击切换库区）">' +
        '<span class="tp-c-z5k">库外基准 ' + esc(z5.p.id) + '</span>' +
        '<b class="ov-num">' + (t5 === null ? '—' : t5.toFixed(1)) + ' ℃</b>' +
        '<span class="ov-chip tone-' + c5.tone + '">' + (t5 === null ? '未接入' : '基准 ' + c5.txt) + '</span>' +
      '</div>';
    }

    el.innerHTML = legend + '<div class="tp-c-rows">' + body + '</div>';

    var tag = byId('tpCompareTag');
    if (tag) { tag.textContent = '示意区间 · 待标定'; tag.title = '参考区间为界面示意（偏低 <3.5 / 达标 3.5–4.5 / 轻度偏高 4.5–6.0 / 明显偏高 >6.0 ℃），非方案阈值，待试点标定'; }
    var note = byId('tpCompareNote');
    if (note) {
      var z5Txt = '';
      if (z5 && z !== 'Z5') {
        var z5t = num(z5.v.temp);
        z5Txt = '；库外基准 ' + z5.p.id + ' ' + (z5t === null ? '—（未接入）' : z5t.toFixed(1) + ' ℃') + '（不参与分档）';
      }
      note.textContent = '温度上下限参考区间（界面示意 · 非方案阈值，待试点标定）：偏低 <3.5 ℃ · 达标 3.5–4.5 ℃ · 轻度偏高 4.5–6.0 ℃ · 明显偏高 >6.0 ℃；' + (st.real ? '实机读数' : '演示读数') + z5Txt + '。';
      note.title = note.textContent;
    }
  }

  /* =========================================================
     7. 温度异常统计
     ========================================================= */
  function renderAnomaly(rows) {
    var el = byId('tpAnomaly'); if (!el) return;
    var st = getState() || {};
    var z = zoneSel();
    var inAll = rows.filter(function (r) { return r.p.zone !== 'Z5'; });
    var z5 = rows.filter(function (r) { return r.p.zone === 'Z5'; })[0];
    var list = z === 'ALL' ? inAll : inAll.filter(function (r) { return r.p.zone === z; });
    var cnt = { ok: 0, low: 0, mild: 0, high: 0, fault: 0, na: 0 };
    var names = [];
    list.forEach(function (r) {
      var c = classify(r);
      if (c.key === 'na') cnt.na++;
      else if (c.key === 'fault') cnt.fault++;
      else if (c.key === 'high') cnt.high++;
      else if (c.key === 'mild') cnt.mild++;
      else if (c.key === 'low') cnt.low++;
      else cnt.ok++;
      if (c.key === 'na') names.push({ id: r.p.id, text: r.p.id + ' 未接入' });
      else if (c.key === 'fault') names.push({ id: r.p.id, text: r.p.id + ' 探头故障' });
      else if (c.key === 'high' || c.key === 'mild') names.push({ id: r.p.id, text: r.p.id + ' ' + c.txt + ' ' + (num(r.v.temp) === null ? '—' : num(r.v.temp).toFixed(1) + ' ℃') });
    });
    var total = list.length;
    var abn = cnt.high + cnt.fault;
    var warnN = cnt.mild + cnt.low;
    var items = [
      { k: 'ok', label: '达标', n: cnt.ok },
      { k: 'low', label: '偏低', n: cnt.low },
      { k: 'mild', label: '轻度偏高', n: cnt.mild },
      { k: 'high', label: '明显偏高', n: cnt.high }
    ];
    var grid = '<div class="tp-an-grid">' + items.map(function (it) {
      return '<div class="tp-an-item" data-tone="' + it.k + '"><b class="ov-num">' + it.n + '</b><span>' + it.label + '</span></div>';
    }).join('') + '</div>';

    var bar = '';
    if (total > 0) {
      var segs = [['ok', '#2E7BE0'], ['low', '#A9BCD8'], ['mild', '#EDB63F'], ['high', '#D9534F']].map(function (s) {
        var w = cnt[s[0]] / total * 100;
        return w > 0 ? '<i style="width:' + w.toFixed(1) + '%;background:' + s[1] + '" title="' + s[0] + ' ' + cnt[s[0]] + '"></i>' : '';
      }).join('');
      bar = '<div class="tp-an-bar" aria-hidden="true">' + segs + '</div>';
    }

    var extraBits = [];
    if (total > 0) {
      if (cnt.fault) extraBits.push('探头故障 <b>' + cnt.fault + '</b>');
      if (cnt.na) extraBits.push('未接入 <b>' + cnt.na + '</b>');
      if (!cnt.fault && !cnt.na) extraBits.push('无故障 / 未接入');
    }
    if (z5) extraBits.push('库外基准 <b>' + (num(z5.v.temp) === null ? '未接入' : classify(z5).txt) + '</b>');
    var extra = extraBits.length ? '<div class="tp-an-extra">' + extraBits.join(' · ') + '</div>' : '';

    var foot, footHtml;
    var nameTxts = names.map(function (x) { return x.text; });
    if (z === 'Z5') foot = '库外环境点为环境基准，不参与库内四档统计；四档统计针对库内 4 个测温点。';
    else if (!total) foot = '当前库区无测温点。';
    else if (!abn && !warnN && !cnt.na) foot = '库内 ' + total + ' 个测温点均在参考区间内（达标 / 正常）。';
    else if (cnt.na === total) foot = '当前数据帧无可用温度读数，未接入点不参与分档统计。';
    else foot = '异常 / 预警：' + (nameTxts.length ? nameTxts.join('、') : '无');
    footHtml = esc(foot);
    /* 阶段九：异常/预警测点与报警中心关联（点击测点 → 报警中心定位该测点报警记录） */
    if (z !== 'Z5' && total && !(cnt.na === total) && names.length && (abn || warnN || cnt.fault || cnt.na)) {
      footHtml = '异常 / 预警：' + names.map(function (x) {
        return '<button type="button" class="tp-an-pt" data-tp-locatealarm="' + esc(x.id) + '" title="在报警中心定位 ' + esc(x.id) + ' 的报警记录">' + esc(x.text) + '</button>';
      }).join('、');
    }

    el.innerHTML = grid + bar + extra + '<div class="tp-an-foot" title="' + esc(foot) + '">' + footHtml + '</div>';

    var tag = byId('tpAnomalyTag');
    if (tag) {
      tag.textContent = '库内 ' + total + ' 点 · 异常 ' + abn + (warnN ? ' · 预警 ' + warnN : '');
      tag.title = '异常=明显偏高+探头故障；预警=轻度偏高+偏低；' + (st.real ? '实机数据帧' : '演示读数');
    }
  }

  /* =========================================================
     8. 温度报警与通知
     ========================================================= */
  function alarmRowHTML(a) {
    var lv = a.lv === 'high' ? 'high' : (a.lv === 'warn' ? 'warn' : 'info');
    var val = a.value === null || a.value === undefined ? '—' : String(a.value);
    var proc = (a.proc === 0 || a.proc === 1) ? a.proc : 2;
    var sig = '声光 ' + (a.siren === '已触发' ? '已触发' : '已静音') + ' · 推送 ' + (a.push || '—') + ' · 持续 ' + (a.dur === null || a.dur === undefined ? '—' : a.dur) + ' min';
    return '<div class="tp-alarm" data-lv="' + lv + '" title="' + esc(a.type + ' · ' + a.point + ' · ' + val + ' · ' + sig) + '">' +
      '<span class="ov-alarm-dot" aria-hidden="true"></span>' +
      '<span class="tp-al-type">' + esc(a.type) + '</span>' +
      '<span class="tp-al-pt">' + esc(a.point) + '</span>' +
      '<span class="tp-al-val">' + esc(val) + '</span>' +
      '<span class="ov-chip tone-' + PROC_TONE[proc] + '">' + PROC_TXT[proc] + '</span>' +
      (proc < 2
        ? '<button type="button" class="ov-ack" data-tp-ack="' + esc(String(a.id)) + '">确认处理</button>'
        : '<span class="ov-ack-done">已闭环</span>') +
    '</div>';
  }
  function renderAlerts() {
    var st = getState() || {};
    var alarms = tempAlarms();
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

    var ctl = byId('tpAlertCtl');
    if (ctl) {
      ctl.innerHTML =
        '<span class="ov-head-count">未闭环 <b>' + active + '</b></span>' +
        '<button type="button" class="ov-btn ov-btn-ghost tp-mini-btn" data-tp-go="alarm" title="进入报警中心查看全部报警"><span>报警中心</span>' + icon('arrow') + '</button>';
    }

    var listEl = byId('tpAlertList');
    if (listEl) {
      if (!list.length) {
        listEl.innerHTML = '<div class="ov-empty ov-empty-sm"><span class="ov-empty-ico">' + icon('check') + '</span><b>当前无未处理温度报警</b><span>' +
          (alarms.length ? ('共 ' + alarms.length + ' 条已处理温度类记录，可在报警中心查看') : '数据源未上报温度类报警事件') + '</span></div>';
      } else {
        listEl.innerHTML = list.map(function (x) { return alarmRowHTML(x.a); }).join('');
      }
    }

    /* 通知与动态：仅取温度测点 T-* 的帧间变化 */
    var ch = st.changes || { changed: [], new: [], cleared: [] };
    var changed = (ch.changed || []).filter(function (c) { return c && /^T-/.test(String(c.id)); });
    var news = (ch.new || []).filter(function (c) { return c && /^T-/.test(String(c.id)); });
    var cleared = (ch.cleared || []).filter(function (c) { return c && /^T-/.test(String(c.id)); });
    var parts = [];
    news.forEach(function (c) { parts.push('新增/升级 ' + c.id + ' ' + c.from + '→' + c.to); });
    cleared.forEach(function (c) { parts.push('恢复 ' + c.id + ' ' + c.from + '→' + c.to); });
    changed.forEach(function (c) {
      if (!c || news.indexOf(c) >= 0 || cleared.indexOf(c) >= 0) return;
      var dv = Number(c.d || 0);
      parts.push(c.id + ' ' + (dv > 0 ? '+' : '') + dv.toFixed(1) + '℃');
    });
    var nEl = byId('tpNotice');
    if (nEl) {
      if (!st.changes) nEl.innerHTML = '<span class="tp-nt-k">较上一帧</span>暂无帧间变化记录';
      else if (!parts.length) nEl.innerHTML = '<span class="tp-nt-k">较上一帧</span>无显著温度变化（阈值内波动）';
      else {
        var full = '较上一帧 ' + parts.length + ' 处温度变化：' + parts.join(' · ');
        nEl.innerHTML = '<span class="tp-nt-k">较上一帧 ' + parts.length + ' 处</span>' + esc(parts.join(' · '));
        nEl.title = full;
      }
    }
  }

  /* =========================================================
     9. 测点明细表 / 温度历史追溯表（整行页签）
     ========================================================= */
  var tableTab = 'points';
  var HIST_MAX = 6;
  /* 阶段九：图表拾取点（跨重绘保留，范围/数据变化自动失效） */
  var chartPick = -1, chartPickSig = '';
  /* 阶段九：温度历史追溯筛选条件（仅作用于历史页签；默认值 = 旧口径「等间隔抽 6 帧」） */
  function histFilterDefault() { return { point: '', tone: '', from: '', to: '', n: HIST_MAX, kw: '', active: false }; }
  var histFilter = histFilterDefault();
  var histFilterOpen = false;
  function hmMin(s) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(s || ''));
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }
  function readHistFilter() {
    var box = byId('tpHistFilter'); if (!box) return;
    function val(k) { var el = box.querySelector('[data-tp-hf="' + k + '"]'); return el ? String(el.value || '') : ''; }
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
    var box = byId('tpHistFilter');
    if (box) {
      var els = box.querySelectorAll('[data-tp-hf]');
      for (var i = 0; i < els.length; i++) els[i].value = els[i].getAttribute('data-tp-hf') === 'n' ? String(HIST_MAX) : '';
    }
    schedule();
  }

  function renderPointsTable(rows) {
    var st = getState() || {};
    var z = zoneSel();
    var list = z === 'ALL' ? rows : rows.filter(function (r) { return r.p.zone === z; });
    var heads = [
      { t: '测点编号' },
      { t: '分区 / 安装位置' },
      { t: '温度 ℃<div class="tp-th-sub">目标叶温区间 待标定</div>', num: true },
      { t: '湿度 %RH<div class="tp-th-sub">' + (st.real ? '实机读数' : '演示读数') + '</div>', num: true },
      { t: '状态分档<div class="tp-th-sub">表3 定性划分</div>' },
      { t: '越限持续时间<div class="tp-th-sub">' + (st.real ? '实机时长待接入' : '演示值 · 门槛待标定') + '</div>', num: true },
      { t: '更新时间<div class="tp-th-sub">统一时间戳</div>' }
    ];
    byId('tpTableHead').innerHTML = heads.map(function (h) { return '<th' + (h.num ? ' class="num"' : '') + '>' + h.t + '</th>'; }).join('');
    var na = '<span class="tp-val na">— 未接入</span>';
    function cell(v, d, u) {
      return (v === null || v === undefined) ? na : '<span class="tp-val">' + v.toFixed(d) + '</span><span class="tp-u">' + u + '</span>';
    }
    var body = list.map(function (r) {
      var c = classify(r);
      var dur = c.sev >= 2 ? durationOf(r.p, r.st || []) : 0;
      var durTxt = c.sev >= 2 ? (dur === null ? '—' : dur + ' min') : '—';
      return '<tr data-tone="' + c.tone + '" data-pt="' + esc(r.p.id) + '">' +
        '<td><span class="tp-pt-id">' + esc(r.p.id) + '</span></td>' +
        '<td><span class="tp-zone-pill">' + esc(zoneName(r.p.zone)) + '</span><span class="tp-pt-pos" title="' + esc(r.p.pos) + '">' + esc(r.p.pos) + '</span></td>' +
        '<td class="num">' + cell(num(r.v.temp), 1, '℃') + '</td>' +
        '<td class="num">' + cell(num(r.v.rh), 1, '%RH') + '</td>' +
        '<td><span class="ov-chip tone-' + c.tone + '">' + esc(c.txt) + '</span></td>' +
        '<td class="num"><span class="tp-dur' + (dur ? '' : ' zero') + '">' + durTxt + '</span></td>' +
        '<td><span class="tp-upd">' + esc(updatedOf(r.p)) + '</span></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="7" class="empty">当前库区无温湿度测点</td></tr>';
    byId('tpTableBody').innerHTML = body;

    var mrows = scopeRows(rows);
    var mvals = mrows.map(function (r) { return num(r.v.temp); }).filter(function (v) { return v !== null; });
    var mavg = mvals.length ? r1(avg(mvals)) : null;
    var mspr = mvals.length > 1 ? r1(Math.max.apply(null, mvals) - Math.min.apply(null, mvals)) : null;
    var note = byId('tpTableNote');
    if (note) {
      note.textContent = '口径：' + (z === 'ALL' ? '全库 5 个温湿度测点（库内 4 个 + 库外基准 1 个）' : zoneName(z) + ' 1 个温湿度测点') +
        '；库内 4 区均值 ' + (mavg === null ? '—' : mavg.toFixed(1) + ' ℃') + ' · 最大温差 ' + (mspr === null ? '—' : mspr.toFixed(1) + ' ℃') +
        '，断线 / 未接入不参与统计；' + (st.real ? '当前为实机数据帧' : '当前为演示读数（非实测）') +
        '；越限持续时长' + (st.real ? '待接入 / 标定，不以演示值代替' : '为演示值（非实测），触发门槛待试点标定') + '。';
      note.title = note.textContent;
    }
  }

  function renderHistoryTable() {
    var st = getState() || {};
    var z = zoneSel();
    var pts = scopePoints();
    var cfg = getRangeCfg();
    var times = getTimes(cfg);
    var frames = getFrameSlice(cfg);
    var heads = [
      { t: '时间' },
      { t: z === 'Z5' ? '库外温度 ℃' : (z === 'ALL' ? '库内均温 ℃' : '分区温度 ℃'), num: true },
      { t: '最高测点' },
      { t: '最低测点' },
      { t: '温差 ℃', num: true },
      { t: '状态分档' }
    ];
    byId('tpTableHead').innerHTML = heads.map(function (h) { return '<th' + (h.num ? ' class="num"' : '') + '>' + h.t + '</th>'; }).join('');

    var hf = histFilter;
    var scopePts = pts;
    if (hf.active && hf.point) {
      var one = pts.filter(function (p) { return p.id === hf.point; });
      if (one.length) scopePts = one;
    }
    var samples = [];
    for (var i = 0; i < frames.length && i < cfg.n; i++) {
      var f = frames[i];
      if (!f || f.blank) continue;
      var a = aggregateFrame(f, scopePts);
      if (a.temp === null) continue;
      var tm0 = times[i] || { full: '—' };
      var gd = z === 'Z5' ? { txt: '库外基准', tone: 'off' } : gradeTemp(a.temp);
      if (hf.active) {
        var mm = hmMin(tm0.full);
        if (hf.from && (mm === null || mm < hmMin(hf.from))) continue;
        if (hf.to && (mm === null || mm > hmMin(hf.to))) continue;
        if (hf.tone && (!gd || gd.txt !== hf.tone)) continue;
        if (hf.kw) {
          var hay = [tm0.full, a.hi ? a.hi.id : '', a.lo ? a.lo.id : '', String(a.temp), gd ? gd.txt : '', hf.point].join(' ');
          if (hay.toLowerCase().indexOf(hf.kw.toLowerCase()) < 0) continue;
        }
      }
      samples.push({ i: i, a: a, gd: gd });
    }
    var limit = hf.active ? hf.n : HIST_MAX;
    var picked = [];
    if (samples.length <= limit) picked = samples.slice();
    else {
      for (var k = 0; k < limit; k++) picked.push(samples[Math.round(k * (samples.length - 1) / (limit - 1))]);
    }
    picked.reverse();

    var rowsHtml = picked.map(function (s) {
      var a = s.a;
      var tm = times[s.i] || { full: '—' };
      var grade = s.gd || (z === 'Z5' ? { txt: '库外基准', tone: 'off' } : gradeTemp(a.temp));
      var hiTxt = a.hi ? a.hi.id + ' ' + a.hi.temp.toFixed(1) : '—';
      var loTxt = a.lo ? a.lo.id + ' ' + a.lo.temp.toFixed(1) : '—';
      var spr = (a.n > 1 && a.max !== null && a.min !== null) ? (a.max - a.min).toFixed(1) : '—';
      return '<tr>' +
        '<td><span class="tp-h-time">' + esc(tm.full || tm.short || '—') + '</span></td>' +
        '<td class="num"><span class="tp-val">' + a.temp.toFixed(1) + '</span><span class="tp-u">℃</span></td>' +
        '<td><span class="tp-h-pt">' + esc(hiTxt) + '</span></td>' +
        '<td><span class="tp-h-pt">' + esc(loTxt) + '</span></td>' +
        '<td class="num"><span class="tp-val">' + spr + '</span>' + (spr === '—' ? '' : '<span class="tp-u">℃</span>') + '</td>' +
        '<td>' + (grade ? '<span class="ov-chip tone-' + grade.tone + '">' + grade.txt + '</span>' : '—') + '</td>' +
      '</tr>';
    }).join('') || (hf.active
      ? '<tr><td colspan="6" class="empty">当前筛选条件下无匹配的温度数据帧，不补造历史记录</td></tr>'
      : '<tr><td colspan="6" class="empty">当前时间范围暂无可用的温度数据帧，不补造历史记录</td></tr>');
    byId('tpTableBody').innerHTML = rowsHtml;

    var note = byId('tpTableNote');
    if (note) {
      if (hf.active) {
        var cond = [];
        if (hf.point) cond.push('测点 ' + hf.point + '（该列为该测点读数，非库内均值）');
        if (hf.tone) cond.push('状态 ' + hf.tone);
        if (hf.from || hf.to) cond.push('时段 ' + (hf.from || '不限') + '～' + (hf.to || '不限'));
        if (hf.kw) cond.push('关键字「' + hf.kw + '」');
        cond.push('条数 ' + limit);
        note.textContent = '口径：历史追溯筛选（' + cond.join(' · ') + '），按所选时间范围（' + (cfg.label || ('近 ' + cfg.step * (cfg.n - 1) + ' 分钟')) +
          '）缓存帧共 ' + samples.length + ' 帧符合条件、等间隔抽取 ' + picked.length + ' 帧、按时间倒序；' +
          (st.real ? '仅使用会话内已上报的实机数据帧' : '演示 / 模拟数据帧，非实测历史记录') +
          '；筛选仅在前端对现有缓存帧做条件匹配，不新增或修改数据帧；状态分档为界面示意（待试点标定）。';
      } else {
        note.textContent = '口径：按所选时间范围（' + (cfg.label || ('近 ' + cfg.step * (cfg.n - 1) + ' 分钟')) + '）等间隔抽取最近 ' + picked.length + ' 帧、按时间倒序；' +
          (st.real ? '仅使用会话内已上报的实机数据帧（有效 ' + samples.length + ' 帧' + (samples.length < cfg.n ? '，覆盖不足的时段不补造' : '') + '）' : '演示 / 模拟数据帧，非实测历史记录') +
          '；状态分档为界面示意（待试点标定）' + (z === 'Z5' ? '；库外环境点为基准，不参与库内分档。' : '。');
      }
      note.title = note.textContent;
    }
  }

  function renderTable(rows) {
    var isPoints = tableTab !== 'history';
    var tabs = byId('tpTableTabs');
    if (tabs) {
      var bs = tabs.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-tp-tab') === tableTab;
        bs[i].classList.toggle('is-on', on);
        bs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      }
    }
    var title = byId('tpTableTitle'), en = byId('tpTableEn');
    if (title) title.textContent = isPoints ? '测点明细表' : '温度历史追溯表';
    if (en) en.textContent = isPoints ? 'POINTS' : 'HISTORY TRACE';
    var fl = byId('tpHistFilter');
    if (fl) {
      fl.hidden = isPoints || !histFilterOpen;
      fl.setAttribute('data-active', histFilter.active ? '1' : '0');
    }
    var ft = byId('tpFilterToggle');
    if (ft) {
      ft.hidden = isPoints;
      ft.classList.toggle('is-on', !!histFilterOpen);
      ft.setAttribute('aria-expanded', histFilterOpen ? 'true' : 'false');
    }
    if (isPoints) renderPointsTable(rows); else renderHistoryTable();
    if (fl && !isPoints) {
      var res = fl.querySelector('.ov-hf-res');
      if (res) res.textContent = histFilter.active ? ('筛选已启用 · ' + byId('tpTableBody').children.length + ' 行') : '按所选时间范围等间隔抽 6 帧 · 演示 / 模拟数据帧';
    }
  }

  /* =========================================================
     交互：确认处理、范围/库区切换、页签、跳转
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
  function setZone(v) {
    var st = getState(); if (!st) return;
    if (v !== 'ALL' && !zoneById(v)) v = 'ALL';
    if (st.zone === v) { schedule(); return; }
    st.zone = v;
    try { if (typeof window.renderAll === 'function') window.renderAll(); } catch (e) {}
    schedule();
  }
  function resetAll() {
    var st = getState(); if (!st) return;
    st.zone = 'ALL'; st.range = '6h';
    try { if (getBatchList().length) st.batch = getBatchList()[0].id; } catch (e) {}
    st.alarmFilter = '全部';
    histFilter = histFilterDefault();
    histFilterOpen = false;
    var box0 = byId('tpHistFilter');
    if (box0) { var es = box0.querySelectorAll('[data-tp-hf]'); for (var q = 0; q < es.length; q++) es[q].value = es[q].getAttribute('data-tp-hf') === 'n' ? String(HIST_MAX) : ''; }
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
    var ack = t.closest('[data-tp-ack]');
    if (ack) { e.preventDefault(); ackAlarm(ack.getAttribute('data-tp-ack')); return; }
    /* 阶段九：异常测点 → 报警中心定位该测点报警记录 */
    var la = t.closest('[data-tp-locatealarm]');
    if (la) {
      e.preventDefault();
      var pid = la.getAttribute('data-tp-locatealarm');
      try { V2.openAlarm({ find: pid }); } catch (err) {}
      try { if (V2.setDataToast) V2.setDataToast('已在报警中心检索测点 ' + pid + ' 的报警记录', 'info'); } catch (err) {}
      return;
    }
    /* 阶段九：历史追溯筛选查询 / 重置（仅作用于历史页签已缓存帧） */
    if (t.closest('[data-tp-hq]')) { e.preventDefault(); readHistFilter(); return; }
    if (t.closest('[data-tp-hr]')) { e.preventDefault(); resetHistFilter(); return; }
    if (t.closest('#tpFilterToggle')) { e.preventDefault(); histFilterOpen = !histFilterOpen; schedule(); return; }
    var rb = t.closest('[data-tp-range]');
    if (rb) { e.preventDefault(); setRange(rb.getAttribute('data-tp-range')); return; }
    var tb = t.closest('[data-tp-tab]');
    if (tb) { e.preventDefault(); var tv = tb.getAttribute('data-tp-tab'); if (tv !== tableTab) { tableTab = tv; schedule(); } return; }
    var rst = t.closest('#tpReset');
    if (rst) { e.preventDefault(); resetAll(); return; }
    var go = t.closest('[data-tp-go]');
    if (go) { e.preventDefault(); goTarget(go.getAttribute('data-tp-go')); return; }
    var zn = t.closest('[data-tp-zone]');
    if (zn) { e.preventDefault(); setZone(zn.getAttribute('data-tp-zone')); return; }
  }
  function onPageKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-tp-go][role="button"]')) {
      e.preventDefault();
      goTarget(t.getAttribute('data-tp-go'));
      return;
    }
    if (t.matches('.tp-probe[role="button"]')) {
      e.preventDefault();
      setZone(t.getAttribute('data-tp-zone'));
    }
  }

  /* =========================================================
     渲染调度：合并同帧多次调用；仅在温度页激活时绘制
     ========================================================= */
  var mounted = false, dirty = false, rafId = 0, timId = 0, rzT = 0;

  function flush() {
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
    if (timId) { clearTimeout(timId); timId = 0; }
    if (!dirty) return;
    var page = doc.querySelector('.v2-page[data-page="temp"]');
    if (!page) return;
    if (!page.classList.contains('is-active')) return;
    dirty = false;
    try {
      var rows = tempRows();
      renderBanner(rows);
      renderKpis(rows);
      renderTrend();
      renderProbes(rows);
      renderZones(rows);
      renderCompare(rows);
      renderAnomaly(rows);
      renderAlerts();
      renderTable(rows);
      var zsel = byId('tpZoneSel'); var st = getState();
      if (zsel && st && zsel.value !== (st.zone || 'ALL')) zsel.value = st.zone || 'ALL';
    } catch (err) {
      if (window.console && console.error) console.error('[V2 temp]', err);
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
    ['renderAll', 'renderCharts', 'renderPlan', 'renderPoints', 'renderKPI', 'renderAlarms', 'renderLive', 'renderHistory'].forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__tpWrapped) return;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        schedule();
        return r;
      };
      wrapped.__tpWrapped = true;
      window[name] = wrapped;
    });
  }

  function mount() {
    if (mounted) return;
    var page = doc.querySelector('.v2-page[data-page="temp"]');
    if (!page) return;
    mounted = true;

    /* 库区筛选下拉（与总览页共用 state.zone） */
    var zsel = byId('tpZoneSel');
    if (zsel && !zsel.options.length) {
      var zones = getZones();
      zsel.innerHTML = '<option value="ALL">全库（全部五分区）</option>' + zones.map(function (z) {
        return '<option value="' + z.id + '">' + esc(z.name + '（' + z.code + '）') + '</option>';
      }).join('');
    }
    if (zsel) zsel.addEventListener('change', function () { setZone(zsel.value); });

    /* 原测点表头的批次下拉与「批次追溯」按钮移入新表卡头，沿用原 ID 与事件 */
    var ctl = byId('tpTableCtl');
    var sb = byId('selBatch');
    if (ctl && sb && !ctl.contains(sb)) ctl.appendChild(sb);
    var bh = byId('btnHistory');
    if (ctl && bh && !ctl.contains(bh)) {
      ctl.appendChild(bh);
      bh.classList.add('tp-hist-btn');
      bh.setAttribute('title', '跳转「报警与历史」页的批次追溯曲线');
      bh.addEventListener('click', function (e) {
        e.preventDefault();
        try { V2.go('alarm', {}, { focus: '#historyCard' }); } catch (err) {}
      });
    }

    /* 阶段九：历史追溯筛选行（置于表头与表格滚动区之间，仅历史页签显示） */
    var card = byId('tpTableCard'), scr = byId('tpTableScroll');
    var tctl = byId('tpTableCtl');
    if (tctl && !byId('tpFilterToggle')) {
      var ftb = doc.createElement('button');
      ftb.type = 'button';
      ftb.className = 'ov-hf-toggle';
      ftb.id = 'tpFilterToggle';
      ftb.textContent = '筛选';
      ftb.title = '展开 / 收起历史追溯筛选条件（测点 · 状态分档 · 条数 · 时段 · 关键字）';
      ftb.setAttribute('aria-expanded', 'false');
      tctl.appendChild(ftb);
    }
    if (card && scr && !byId('tpHistFilter')) {
      var tps = tempPoints().map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.id) + '</option>'; }).join('');
      var box = doc.createElement('div');
      box.className = 'ov-hist-filter';
      box.id = 'tpHistFilter';
      box.setAttribute('data-active', '0');
      box.hidden = true;
      box.innerHTML =
        '<span class="ov-hf-k">筛选</span>' +
        '<select class="ov-hf-sel" data-tp-hf="point" aria-label="按测点筛选"><option value="">全部测点</option>' + tps + '</select>' +
        '<select class="ov-hf-sel" data-tp-hf="tone" aria-label="按状态分档筛选"><option value="">全部分档</option><option>达标</option><option>偏低</option><option>轻度偏高</option><option>明显偏高</option></select>' +
        '<select class="ov-hf-sel" data-tp-hf="n" aria-label="抽取条数"><option value="6">6 帧</option><option value="12">12 帧</option><option value="24">24 帧</option></select>' +
        '<input class="ov-hf-time" type="time" data-tp-hf="from" aria-label="起始时刻" title="起始时刻（HH:MM）"/>' +
        '<input class="ov-hf-time" type="time" data-tp-hf="to" aria-label="结束时刻" title="结束时刻（HH:MM）"/>' +
        '<input class="ov-hf-kw" type="text" data-tp-hf="kw" placeholder="时间/测点/分档" aria-label="关键字"/>' +
        '<button type="button" class="ov-hf-btn is-primary" data-tp-hq title="按当前条件查询已缓存的数据帧">查询</button>' +
        '<button type="button" class="ov-hf-btn" data-tp-hr title="清除筛选，恢复默认 6 帧口径">重置</button>' +
        '<span class="ov-hf-res">按所选时间范围等间隔抽 6 帧 · 演示 / 模拟数据帧</span>';
      card.insertBefore(box, scr);
    }

    page.addEventListener('click', onPageClick);
    page.addEventListener('keydown', onPageKey);
    page.addEventListener('change', function (e) {
      if (e.target && e.target.matches && e.target.matches('[data-tp-hf]')) readHistFilter();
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
    try { mount(); } catch (e) { if (window.console && console.error) console.error('[V2 temp] mount', e); }
    return r;
  };
  V2.temp = { refresh: function () { dirty = true; flush(); } };
})();
