'use strict';
const $ = (s) => document.querySelector(s);
const h = (t, p = {}, ...k) => { const e = document.createElement(t);
  for (const [a, v] of Object.entries(p)) { if (a === 'class') e.className = v; else if (a === 'style') e.style.cssText = v; else if (a.startsWith('on')) e.addEventListener(a.slice(2), v); else if (v != null && v !== false) e.setAttribute(a, v === true ? '' : v); }
  e.append(...k.flat().filter((x) => x != null && x !== false)); return e; };
// icono SVG a partir de trazos (path "d")
const NS = 'http://www.w3.org/2000/svg';
const ico = (...paths) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24');
  for (const d of paths) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); } return s; };
const I = {
  shield: ['M12 2.5 4 5.5v6c0 5 3.4 8.9 8 10 4.6-1.1 8-5 8-10v-6z'],
  alert: ['M12 3 2 20h20z', 'M12 10v4M12 17h.01'],
  money: ['M3 7h18v10H3z', 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 10v.01M18 14v.01'],
  bell: ['M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4'],
  net: ['M6 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', 'M8 7.5l7.6-.4M7.3 8.2l3.6 7.6M16.8 9.2l-3.6 6.6'],
  brain: ['M4 19V5M4 19h16M8 15l3-4 3 2 5-6'],
  pulse: ['M2 12h4l3-8 4 16 3-8h6'],
  bolt: ['M13 2 4 14h7l-1 8 9-12h-7z'],
  x: ['M6 6l12 12M18 6 6 18'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4'],
  filter: ['M3 5h18l-7 8v6l-4 2v-8z'],
  arrow: ['M5 12h14M13 6l6 6-6 6'],
  flag: ['M5 21V4M5 4h11l-2 4 2 4H5'],
  lock: ['M6 10h12v11H6z', 'M8 10V7a4 4 0 0 1 8 0v3'],
  download: ['M12 4v11M7 10l5 5 5-5', 'M5 20h14'],
  print: ['M7 9V4h10v5', 'M6 17H4v-7h16v7h-2', 'M7 14h10v6H7z'],
  history: ['M12 7v5l3 2', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'],
  target: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h.01'],
  gauge: ['M4 15a8 8 0 1 1 16 0', 'M12 15l4-5'],
  check: ['M5 12l4.5 4.5L19 7'],
  server: ['M4 4h16v6H4zM4 14h16v6H4z', 'M8 7h.01M8 17h.01'],
};
const money = (n) => '$' + new Intl.NumberFormat('es-MX', { notation: 'compact', maximumFractionDigits: 1 }).format(n || 0);
const num = (n) => new Intl.NumberFormat('es-MX').format(n || 0);
const fdate = (d) => (d ? new Date(d).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const masked = (r) => String(r).includes('*');
let S = JSON.parse(sessionStorage.getItem('fg') || 'null');
const charts = {};
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.Chart) Chart.defaults.animation = false;

async function api(path, o = {}) {
  const r = await fetch(path, { method: o.method || 'GET', headers: { 'content-type': 'application/json', ...(S && { authorization: 'Bearer ' + S.token }) }, body: o.body && JSON.stringify(o.body) });
  if (r.status === 401 && S) { logout(); throw new Error('Tu sesión expiró. Inicia sesión de nuevo.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Error ' + r.status);
  return d;
}
const say = (m) => { $('#msg').textContent = m || ''; };
const guard = (fn) => (...a) => fn(...a).catch((e) => say(e.message));

/* ---------- login ---------- */
function logout() { sessionStorage.removeItem('fg'); S = null; location.reload(); }
$('#lf').addEventListener('submit', async (e) => {
  e.preventDefault(); $('#le').textContent = ''; const b = $('#lb'); b.classList.add('busy'); b.firstChild.textContent = 'Verificando…';
  try { S = await api('/auth/login', { method: 'POST', body: { usuario: $('#u').value, password: $('#p').value } }); sessionStorage.setItem('fg', JSON.stringify(S)); start(); }
  catch (er) { $('#le').textContent = er.message; }
  finally { b.classList.remove('busy'); b.firstChild.textContent = 'Entrar'; }
});
$('#eye').addEventListener('click', () => { const p = $('#p'); p.type = p.type === 'password' ? 'text' : 'password'; $('#eye').setAttribute('aria-label', p.type === 'password' ? 'Mostrar contraseña' : 'Ocultar contraseña'); });
$('#out').addEventListener('click', logout);
document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => view(b.dataset.v)));
$('#scrim').addEventListener('click', closePanel);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

const VIEWS = { resumen: ['Resumen', 'Panorama de riesgo fiscal y desempeño del modelo'], alertas: ['Alertas', 'Bandeja de casos priorizados para revisión'],
  contrib: ['Contribuyente y red', 'Búsqueda, perfil de riesgo y facturación circular'], rend: ['Modelo y rendimiento', 'Calidad del clasificador y desempeño de la plataforma Big Data'] };
let VIEW = 'resumen';
function view(v) {
  say(''); closePanel(); VIEW = v;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  $('#vt').textContent = VIEWS[v][0]; $('#vs').textContent = VIEWS[v][1];
  for (const s of Object.keys(VIEWS)) $('#' + s).hidden = s !== v;
  if (v === 'resumen') guard(resumen)(); if (v === 'alertas') guard(alertas)(); if (v === 'contrib' && !$('#contrib').children.length) contribUI();
  if (v === 'rend') guard(rend)();
}
async function badge() { try { const d = await api('/alertas?estatus=nueva&limit=1'); $('#nb').textContent = d.total > 999 ? '999+' : d.total || ''; } catch (e) { /* sin badge */ } }
async function start() {
  $('#login').hidden = true; $('#app').hidden = false; $('#who').textContent = S.usuario; $('#rol').textContent = S.rol;
  $('.av').textContent = String(S.usuario || '?').slice(0, 1).toUpperCase();
  $('#today').textContent = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
  view('resumen'); badge(); live();
}

/* ---------- alertas en vivo (consulta periódica de las más recientes) ---------- */
const LIVE = { ultima: null, timer: null, cada: 15000 };
async function live() {
  try {
    const d = await api('/alertas?orden=recientes&limit=1');
    LIVE.ultima = d.items[0] ? d.items[0].fecha_creacion : new Date().toISOString();
    $('#live').classList.add('on');
  } catch (e) { return; }
  const tick = async () => {
    if (!S) return;
    if (!document.hidden) {
      try {
        const d = await api(`/alertas?orden=recientes&limit=5&desde=${encodeURIComponent(LIVE.ultima)}`);
        if (d.items.length) {
          LIVE.ultima = d.items[0].fecha_creacion;
          [...d.items].reverse().slice(-3).forEach(toastAlerta);
          if (d.total > 3) toast(h('div', {}, h('b', {}, `+${d.total - 3} alertas más`), h('small', {}, 'Revísalas en la bandeja de alertas.')));
          badge();
          if (VIEW === 'alertas' && $('#panel').hidden) guard(alertas)(); // no refresca si el analista tiene un caso abierto
        }
        $('#live').classList.add('on');
      } catch (e) { $('#live').classList.remove('on'); }
    }
    LIVE.timer = setTimeout(tick, LIVE.cada);
  };
  LIVE.timer = setTimeout(tick, LIVE.cada);
}
function toast(content, actions = []) {
  const t = h('div', { class: 'toast', role: 'status' }, content, actions.length && h('div', { class: 'tact' }, ...actions),
    h('button', { class: 'tx', 'aria-label': 'Cerrar aviso', onclick: () => t.remove() }, ico(...I.x)));
  $('#toasts').append(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 9000);
}
const toastAlerta = (a) => toast(h('div', { class: 'tbody' }, h('span', { class: 'tic' }, ico(...I.bolt)),
  h('div', {}, h('b', {}, `Nueva alerta · ${TIPOS[a.tipo] || a.tipo}`), h('small', {}, h('span', { class: 'mono' }, a.rfc), ` · puntaje ${a.puntaje}`))),
  [h('button', { class: 'ghost', onclick: (e) => { e.target.closest('.toast').remove(); panel(a); } }, 'Ver alerta')]);
function openRfc(r) { if (masked(r)) return say('Tu rol ve los RFC enmascarados; para consultar uno, escríbelo completo en la pestaña Contribuyente y red.'); view('contrib'); $('#rq').value = r; guard(buscar)(r); }

/* ---------- utilidades visuales ---------- */
const C = { blue: '#2F5BFF', blue2: '#7C9BFF', blue3: '#CBD7FF', green: '#10B981', coral: '#EF4444', amber: '#F59E0B', violet: '#8B5CF6', ink: '#0F172A', mute: '#64748B', grid: '#EEF1F7' };
const EST_COL = { nueva: C.blue, en_revision: C.violet, revisada: C.green, escalada: C.coral, descartada: '#CBD5E1' };
const riskCol = (p) => (p >= 62 ? C.coral : p >= 31 ? C.amber : C.blue);
const pill = (n, label) => h('span', { class: 'pill ' + n }, label || String(n).charAt(0).toUpperCase() + String(n).slice(1));
const ring = (p, cls = '', lab = 'puntaje') => h('div', { class: 'ring ' + cls, style: `--p:${Math.max(0, Math.min(100, p || 0))};--c:${riskCol(p)}` }, h('div', {}, h('div', {}, h('b', {}, p ?? '–'), h('small', {}, lab))));
const score = (p) => h('span', { class: 'score' }, h('span', {}, h('i', { style: `width:${Math.min(100, p)}%;background:${riskCol(p)}` })), String(p));
const TIPO_IC = { clasificador: [I.brain, 'blue'], red_circular: [I.net, 'violet'], anomalia: [I.pulse, 'amber'], streaming: [I.bolt, 'teal'] };
const BG = { blue: ['var(--blue-bg)', 'var(--blue)'], violet: ['var(--violet-bg)', 'var(--violet)'], amber: ['var(--amber-bg)', '#D97706'], teal: ['var(--teal-bg)', 'var(--teal)'] };
const tipo = (t) => { const [ic, c] = TIPO_IC[t] || [I.alert, 'blue']; const s = ico(...ic); s.style.background = BG[c][0]; s.style.color = BG[c][1]; return h('span', { class: 'tipo' }, s, TIPOS[t] || t); };

/* ---------- Resumen ---------- */
/* mapa coroplético de la República (contornos en mx-estados.js) */
const MAP_LO = [232, 238, 255], MAP_HI = [27, 52, 196];
const mixCol = (t) => `rgb(${MAP_LO.map((a, i) => Math.round(a + (MAP_HI[i] - a) * t)).join(',')})`;
const SIN_ETIQ = new Set(['CDMX', 'TLA', 'MOR', 'AGS', 'COL', 'QRO']); // muy pequeños para rotularlos
function mapa(k) {
  const wrap = $('#mapa'), M = window.MX_MAP;
  if (!M) { wrap.replaceChildren(h('p', { class: 'mut' }, 'No se pudo cargar el mapa.')); return; }
  const ent = Object.fromEntries(k.por_entidad.map((x) => [x.clave, x])), cnt = Object.fromEntries(k.contribuyentes_por_estado.map((x) => [x.estado, x]));
  const max = Math.max(1, ...k.por_entidad.map((x) => x.total_en_riesgo));
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${M.w} ${M.h}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Mapa de México coloreado por monto en riesgo');
  const tip = h('div', { class: 'mtip', hidden: true }), gl = document.createElementNS(NS, 'g'); gl.setAttribute('class', 'mlab');
  for (const st of M.estados) {
    const e = ent[st.n] || {}, q = cnt[st.n] || {}, t = (e.total_en_riesgo || 0) / max;
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', st.d); p.setAttribute('fill', e.total_en_riesgo ? mixCol(Math.sqrt(t)) : '#EEF1F7');
    p.addEventListener('mouseenter', () => { svg.append(p); svg.append(gl); // trae el estado al frente para que su borde se vea completo
      tip.replaceChildren(h('b', {}, st.n), h('div', {}, h('span', {}, 'En riesgo'), h('b', {}, money(e.total_en_riesgo))), h('div', {}, h('span', {}, 'Facturado'), h('b', {}, money(e.total_facturado))),
        h('div', {}, h('span', {}, '% en riesgo'), h('b', {}, pct(e.total_en_riesgo, e.total_facturado).toFixed(1) + '%')),
        h('div', {}, h('span', {}, 'Contribuyentes'), h('b', {}, h('i', { class: 'd alto' }), num(q.alto || 0), ' ', h('i', { class: 'd medio' }), num(q.medio || 0)))); tip.hidden = false; });
    p.addEventListener('mousemove', (ev) => { const r = wrap.getBoundingClientRect(); const x = ev.clientX - r.left, y = ev.clientY - r.top;
      tip.style.left = Math.min(x + 14, r.width - tip.offsetWidth - 4) + 'px'; tip.style.top = (y > r.height / 2 ? y - tip.offsetHeight - 12 : y + 14) + 'px'; });
    p.addEventListener('mouseleave', () => { tip.hidden = true; });
    p.addEventListener('click', () => verEstado(st.n));
    svg.append(p);
    if (!SIN_ETIQ.has(st.ab)) { const tx = document.createElementNS(NS, 'text'); tx.setAttribute('x', st.c[0]); tx.setAttribute('y', st.c[1]); tx.textContent = st.ab; if (Math.sqrt(t) > 0.55) tx.setAttribute('class', 'inv'); gl.append(tx); }
  }
  svg.append(gl); wrap.replaceChildren(svg, tip);
  $('#mscale').replaceChildren(h('small', {}, '$0'), h('span', { style: `background:linear-gradient(90deg,${mixCol(0)},${mixCol(0.5)},${mixCol(1)})` }), h('small', {}, money(max)));
  const top = [...k.por_entidad].sort((a, b) => b.total_en_riesgo - a.total_en_riesgo).slice(0, 5);
  $('#mtop').replaceChildren(...top.map((x, i) => h('div', { class: 'cl', tabindex: 0, title: 'Ver contribuyentes de ' + x.clave, onclick: () => verEstado(x.clave),
    onkeydown: (e) => { if (e.key === 'Enter') verEstado(x.clave); } }, h('small', {}, `${i + 1}. ${x.clave}`), h('b', {}, money(x.total_en_riesgo)),
    h('span', {}, h('i', { style: `width:${(x.total_en_riesgo / max) * 100}%` })))));
}

function chart(id, cfg) { if (charts[id]) charts[id].destroy(); charts[id] = new Chart($('#' + id), cfg); }
const pct = (a, b) => (b ? (a / b) * 100 : 0);
const box = (id, title, sub, cls, tag) => h('div', { class: 'box' + (cls ? ' ' + cls : '') }, h('div', { class: 'bh' }, h('h2', {}, title), tag && h('span', { class: 'chip' }, tag)), sub && h('p', { class: 'sub' }, sub), h('div', { class: 'cw' }, h('canvas', { id })));
const noLegend = { legend: { display: false } };
const legendB = { legend: { position: 'bottom', labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, pointStyle: 'circle', padding: 14 } } };
if (window.Chart) {
  Object.assign(Chart.defaults, { maintainAspectRatio: false, color: C.mute, borderColor: C.grid });
  Chart.defaults.font.family = '"Inter Variable","Segoe UI Variable","Segoe UI",system-ui,sans-serif'; Chart.defaults.font.size = 11.5;
  Chart.defaults.scale.grid.color = C.grid; Chart.defaults.scale.border.display = false;
  Chart.defaults.elements.bar.borderRadius = 6; Chart.defaults.elements.bar.borderSkipped = false;
  Object.assign(Chart.defaults.plugins.tooltip, { backgroundColor: '#0F172A', titleColor: '#fff', bodyColor: '#E2E8F0', padding: 10, cornerRadius: 10, boxPadding: 4, titleFont: { weight: '600' } });
}
const grad = (c1, c2) => (ctx) => { const a = ctx.chart.chartArea; if (!a) return c2; const g = ctx.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom); g.addColorStop(0, c1); g.addColorStop(1, c2); return g; };
// texto al centro de una dona / medidor
const centro = { id: 'centro', afterDraw(ch, _a, o) { if (!o || !o.text) return; const { ctx, chartArea: a } = ch; const x = (a.left + a.right) / 2, y = o.y === 'bottom' ? a.bottom - 8 : (a.top + a.bottom) / 2;
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = '700 24px "Inter Variable","Segoe UI",system-ui'; ctx.fillText(o.text, x, y); if (o.sub) { ctx.font = '500 12px "Inter Variable","Segoe UI",system-ui'; ctx.fillStyle = C.mute; ctx.fillText(o.sub, x, y + 18); } ctx.restore(); } };
const CORTO = { 'Montos redondos frecuentes': 'Montos redondos', 'Factura conceptos ajenos a su sector': 'Conceptos ajenos', 'Contribuyente reciente': 'Recién creado',
  'Empezó a facturar poco después de su alta': 'Recién creado', 'Factura mucho a pocos clientes': 'Pocos clientes', 'Montos que se desvían de la Ley de Benford': 'Benford' };
const corto = (f) => CORTO[f] || (f.startsWith('Opera con') ? 'Contrapartes 69-B' : f.startsWith('Participa en') ? 'Fact. circular' : /grupo atípico/i.test(f) ? 'Grupo atípico' : f);

const RV = { anio: '', vista: 'mensual', anios: [] };
async function resumen() {
  const q = RV.anio ? `?desde=${RV.anio}-01&hasta=${RV.anio}-12` : '';
  const k = await api('/kpis' + q), r = k.resumen, n = r.contribuyentes_por_nivel || {}, root = $('#resumen'), pf = k.perfil;
  const pr = r.total_facturado ? (r.total_en_riesgo / r.total_facturado) * 100 : 0;
  if (!RV.anio) RV.anios = [...new Set(k.tendencia.map((x) => String(x.clave).slice(0, 4)))];
  const seg = (lab, on, fn) => h('button', { class: 'seg' + (on ? ' on' : ''), onclick: fn }, lab);
  const top = h('div', { class: 'top' },
    h('div', {}, h('p', { class: 'eyebrow' }, RV.anio ? `Año ${RV.anio}` : `Periodo ${RV.anios[0] || ''} – ${RV.anios[RV.anios.length - 1] || ''}`),
      h('div', { class: 'hero' }, h('b', {}, money(r.total_facturado)), h('span', {}, 'facturado en CFDI')), h('h1', {}, `${money(r.total_en_riesgo)} emitidos por contribuyentes en riesgo`)),
    h('div', { class: 'ctrl' },
      h('select', { id: 'fa', 'aria-label': 'Periodo', onchange: (e) => { RV.anio = e.target.value; if (RV.anio) RV.vista = 'mensual'; guard(resumen)(); } },
        h('option', { value: '' }, 'Todo el periodo'), ...RV.anios.map((y) => h('option', { value: y, selected: y === RV.anio }, y))),
      h('div', { class: 'segs' }, seg('Mes', RV.vista === 'mensual' || RV.anio, () => { RV.vista = 'mensual'; guard(resumen)(); }),
        seg('Año', RV.vista === 'anual' && !RV.anio, () => { if (!RV.anio) { RV.vista = 'anual'; guard(resumen)(); } }))));
  const kp = (ic, c, l, v, s, tag) => h('div', { class: 'kpi' }, h('span', { class: 'ic ' + c }, ico(...ic)), h('small', {}, l), h('b', {}, v), s && h('i', { class: tag ? 'tag ' + tag : '' }, s));
  root.replaceChildren(top,
    h('div', { class: 'kpis' },
      h('div', { class: 'kpi gauge' }, h('small', {}, '% del facturado en riesgo'), h('div', { class: 'gw' }, h('canvas', { id: 'g0' }))),
      kp(I.money, 'blue', 'Monto en riesgo', money(r.total_en_riesgo), pr.toFixed(1) + ' % del total', 'red'),
      kp(I.alert, 'red', 'Riesgo alto', num(n.alto), num(n.medio) + ' en riesgo medio', 'amber'),
      kp(I.bell, 'amber', 'Alertas nuevas', num(r.alertas_nuevas), 'pendientes de revisar'),
      kp(I.net, 'violet', 'Redes circulares', num(r.redes), 'detectadas en el grafo')),
    h('div', { class: 'grid' },
      box('c1', (RV.vista === 'anual' && !RV.anio ? 'Facturación anual' : 'Facturación mensual') + ' y participación en riesgo', 'Área: monto facturado. Línea punteada: % emitido por contribuyentes en riesgo (eje derecho).', 'wide2'),
      pf ? box('c6', '¿Ya estaban en la 69-B?', 'Contribuyentes de riesgo alto y medio.', 'dn') : h('div'),
      pf && box('c4', 'Puntaje de riesgo', 'Contribuyentes por rango de puntaje (0-100).'),
      pf && box('c5', 'Factores de riesgo', 'Cuántos contribuyentes presentan cada señal.'),
      pf && box('c3', 'Alertas por tipo y estatus', 'Avance de los analistas.'),
      h('div', { class: 'box mapbox' }, h('div', { class: 'bh' }, h('h2', {}, 'Riesgo por entidad'), h('span', { class: 'chip' }, 'Monto emitido por contribuyentes en riesgo')),
        h('p', { class: 'sub' }, 'Pasa el cursor sobre un estado para ver el detalle; haz clic para ver sus contribuyentes.'), h('div', { class: 'mapw', id: 'mapa' }), h('div', { class: 'scale', id: 'mscale' }), h('div', { class: 'mtop', id: 'mtop' })),
      box('c2', 'Riesgo por sector', '% del facturado del sector emitido por contribuyentes en riesgo.'),
      pf && box('c7', 'Antigüedad', 'Años desde su alta en el padrón.')),
    h('div', { class: 'box tbox' }, h('div', { class: 'bh' }, h('h2', {}, 'Los 20 contribuyentes con mayor riesgo'), h('span', { class: 'chip' }, 'Clic para ver detalle')), h('div', { class: 'tw', id: 't20' })));

  // medidor (% en riesgo)
  const gmax = Math.max(20, Math.ceil(pr / 10) * 10);
  chart('g0', { type: 'doughnut', data: { datasets: [{ data: [pr, gmax - pr], backgroundColor: [C.blue, C.grid], borderWidth: 0, borderRadius: 8 }] },
    options: { rotation: -90, circumference: 180, cutout: '76%', plugins: { ...noLegend, tooltip: { enabled: false }, centro: { text: pr.toFixed(1) + '%', y: 'bottom' } } }, plugins: [centro] });

  // 1. tendencia
  let t = k.tendencia;
  if (RV.vista === 'anual' && !RV.anio) {
    const m = {}; for (const x of t) { const y = String(x.clave).slice(0, 4); const e = (m[y] = m[y] || { clave: y, total_facturado: 0, total_en_riesgo: 0 }); e.total_facturado += x.total_facturado; e.total_en_riesgo += x.total_en_riesgo; }
    t = Object.values(m);
  }
  const porc = t.map((x) => +pct(x.total_en_riesgo, x.total_facturado).toFixed(1));
  chart('c1', { type: 'line', data: { labels: t.map((x) => x.clave), datasets: [
    { label: 'Facturado', data: t.map((x) => x.total_facturado), yAxisID: 'y', borderColor: C.blue, borderWidth: 2.5, fill: true,
      backgroundColor: grad('rgba(47,91,255,.25)', 'rgba(47,91,255,0)'), tension: .38, pointRadius: t.length > 40 ? 0 : 3, pointBackgroundColor: '#fff', pointBorderColor: C.blue, pointHoverRadius: 6, pointHoverBorderWidth: 3 },
    { label: '% en riesgo', data: porc, yAxisID: 'y1', borderColor: C.coral, borderWidth: 2, borderDash: [5, 4], tension: .38, pointRadius: 0, pointHoverRadius: 4 }] },
    options: { interaction: { mode: 'index', intersect: false },
      scales: { x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 16 } }, y: { ticks: { callback: (v) => money(v) } },
        y1: { position: 'right', min: 0, suggestedMax: Math.max(10, Math.ceil(Math.max(...porc, 0) / 5) * 5 + 5), grid: { drawOnChartArea: false }, ticks: { callback: (v) => v + '%' } } },
      plugins: { ...legendB, legend: { ...legendB.legend, position: 'top', align: 'end' },
        tooltip: { callbacks: { label: (c) => c.datasetIndex ? ` En riesgo: ${money(t[c.dataIndex].total_en_riesgo)} (${c.parsed.y}%)` : ` Facturado: ${money(c.parsed.y)}` } } } } });

  // 2. sector
  const ps = [...k.por_sector].map((x) => ({ ...x, p: pct(x.total_en_riesgo, x.total_facturado) })).sort((a, b) => b.p - a.p);
  chart('c2', { type: 'bar', data: { labels: ps.map((x) => x.clave), datasets: [{ data: ps.map((x) => +x.p.toFixed(1)), backgroundColor: ps.map((_, i) => (i < 3 ? [C.coral, '#F87171', '#FCA5A5'][i] : C.blue3)), maxBarThickness: 14 }] },
    options: { indexAxis: 'y', plugins: { ...noLegend, tooltip: { callbacks: { label: (c) => ` ${c.parsed.x}% · ${money(ps[c.dataIndex].total_en_riesgo)} de ${money(ps[c.dataIndex].total_facturado)}` } } },
      scales: { x: { ticks: { callback: (v) => v + '%' } }, y: { grid: { display: false }, ticks: { autoSkip: false, color: C.ink } } } } });

  mapa(k);

  if (pf) {
    const at = pf.alertas_por_tipo;
    chart('c3', { type: 'bar', data: { labels: at.map((x) => TIPOS[x.tipo] || x.tipo),
      datasets: Object.keys(ESTS).map((e) => ({ label: ESTS[e], data: at.map((x) => x[e] || 0), backgroundColor: EST_COL[e], maxBarThickness: 18, borderRadius: 4 })) },
      options: { indexAxis: 'y', scales: { x: { stacked: true }, y: { stacked: true, grid: { display: false }, ticks: { color: C.ink } } }, plugins: legendB } });
    chart('c4', { type: 'bar', data: { labels: pf.puntaje.map((x) => x.rango), datasets: [
      { label: 'Alto', data: pf.puntaje.map((x) => x.alto), backgroundColor: C.coral, maxBarThickness: 18 },
      { label: 'Medio', data: pf.puntaje.map((x) => x.medio), backgroundColor: '#FCD34D', maxBarThickness: 18 }] },
      options: { scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true } }, plugins: legendB } });
    const fm = {}; for (const f of pf.factores) fm[corto(f.clave)] = (fm[corto(f.clave)] || 0) + f.n;
    const fx = Object.entries(fm).map(([clave, v]) => ({ clave, n: v })).sort((a, b) => b.n - a.n).slice(0, 8);
    chart('c5', { type: 'radar', data: { labels: fx.map((x) => x.clave), datasets: [{ data: fx.map((x) => x.n), borderColor: C.violet, borderWidth: 2,
      backgroundColor: 'rgba(139,92,246,.18)', pointBackgroundColor: C.violet, pointRadius: 3 }] },
      options: { plugins: noLegend, scales: { r: { beginAtZero: true, grid: { color: C.grid }, angleLines: { color: C.grid }, ticks: { display: false }, pointLabels: { color: C.ink, font: { size: 11, weight: '500' } } } } } });
    const l = pf.lista_69b, nuevos = l.alto.nuevos + l.medio.nuevos, ya = l.alto.en_69b + l.medio.en_69b;
    chart('c6', { type: 'doughnut', data: { labels: ['Ya en la lista 69-B', 'Nuevos candidatos'], datasets: [{ data: [ya, nuevos], backgroundColor: [C.blue, C.green], borderWidth: 0, spacing: 4, borderRadius: 8 }] },
      options: { cutout: '74%', plugins: { ...legendB, centro: { text: num(nuevos), sub: 'nuevos candidatos' } } }, plugins: [centro] });
    const am = Math.max(...pf.antiguedad.map((x) => x.n));
    chart('c7', { type: 'bar', data: { labels: pf.antiguedad.map((x) => x.clave), datasets: [{ data: pf.antiguedad.map((x) => x.n), backgroundColor: pf.antiguedad.map((x) => (x.n === am ? C.blue : C.blue3)), maxBarThickness: 26 }] },
      options: { plugins: noLegend, scales: { x: { grid: { display: false } } } } });
  }

  $('#t20').replaceChildren(tabla(['#', 'RFC', 'Razón social', 'Entidad', 'Actividad', 'Puntaje', 'Nivel', 'Emitido'],
    k.top20.map((c, i) => ({ r: c.rfc, cells: [h('span', { class: 'mut' }, i + 1), h('span', { class: 'mono' }, c.rfc), c.razon_social, c.estado, c.actividad, score(c.puntaje_riesgo), pill(c.nivel_riesgo), money(c.monto_emitido)] })), [5, 7]));
}
function tabla(cols, rows, numCols = [], wrapCols = []) {
  const cls = (i) => [numCols.includes(i) && 'n', wrapCols.includes(i) && 'wrap'].filter(Boolean).join(' ');
  const t = h('table', {}, h('thead', {}, h('tr', {}, ...cols.map((c, i) => h('th', { class: cls(i) }, c)))), h('tbody'));
  for (const r of rows) t.tBodies[0].append(h('tr', { class: 'cl', tabindex: 0, onclick: r.fn || (() => openRfc(r.r)), onkeydown: (e) => { if (e.key === 'Enter') (r.fn || (() => openRfc(r.r)))(); } },
    ...r.cells.map((c, i) => h('td', { class: cls(i) }, c))));
  if (!rows.length) t.tBodies[0].append(h('tr', {}, h('td', { colspan: cols.length, class: 'mut', style: 'text-align:center;padding:2rem' }, 'Sin resultados con estos filtros.')));
  return t;
}

/* ---------- Alertas ---------- */
const F = { tipo: '', estatus: '', min: '', page: 1 };
const TIPOS = { clasificador: 'Clasificador', red_circular: 'Red circular', streaming: 'Streaming', anomalia: 'Anomalía' };
const ESTS = { nueva: 'Nueva', en_revision: 'En revisión', revisada: 'Revisada', descartada: 'Descartada', escalada: 'Escalada' };
const sel = (id, label, opts, val) => h('label', {}, label, h('select', { id }, h('option', { value: '' }, 'Todos'), ...Object.entries(opts).map(([k, v]) => h('option', { value: k, selected: k === val }, v))));
async function alertas() {
  const q = new URLSearchParams({ page: F.page, limit: 15 }); for (const k of ['tipo', 'estatus']) if (F[k]) q.set(k, F[k]); if (F.min) q.set('min_puntaje', F.min);
  const [d, ...cuentas] = await Promise.all([api('/alertas?' + q), ...Object.keys(ESTS).map((e) => api(`/alertas?estatus=${e}&limit=1`).then((x) => x.total).catch(() => 0))]);
  const root = $('#alertas'), pages = Math.max(1, Math.ceil(d.total / d.limit));
  const stats = h('div', { class: 'stats' }, ...Object.keys(ESTS).map((e, i) => h('button', { class: 'stat' + (F.estatus === e ? ' on' : ''), style: `--c:${EST_COL[e]}`,
    onclick: () => { F.estatus = F.estatus === e ? '' : e; F.page = 1; guard(alertas)(); } }, h('small', {}, ESTS[e]), h('b', {}, num(cuentas[i])))));
  const aplicar = () => { F.tipo = $('#ft').value; F.estatus = $('#fe').value; F.min = $('#fm').value; F.page = 1; guard(alertas)(); };
  root.replaceChildren(stats,
    h('div', { class: 'bar' }, sel('ft', 'Tipo de alerta', TIPOS, F.tipo), sel('fe', 'Estatus', ESTS, F.estatus),
      h('label', {}, 'Puntaje mínimo', h('input', { id: 'fm', type: 'number', min: 0, max: 100, placeholder: '0 – 100', value: F.min, onkeydown: (e) => { if (e.key === 'Enter') aplicar(); } })),
      h('button', { onclick: aplicar }, ico(...I.filter), 'Aplicar filtros'),
      (F.tipo || F.estatus || F.min) && h('button', { class: 'ghost', onclick: () => { Object.assign(F, { tipo: '', estatus: '', min: '', page: 1 }); guard(alertas)(); } }, 'Limpiar'),
      h('span', { class: 'sp' }), h('button', { class: 'ghost', onclick: guard(exportAlertas), title: 'Descarga las alertas que cumplen los filtros actuales' }, ico(...I.download), 'Exportar CSV')),
    h('div', { class: 'tcard' }, h('div', { class: 'tw' }, tabla(['Tipo', 'RFC', 'Puntaje', 'Descripción', 'Estatus', 'Creada'], d.items.map((a) => ({ fn: () => panel(a),
      cells: [tipo(a.tipo), h('span', { class: 'mono' }, a.rfc), score(a.puntaje), a.descripcion, pill(a.estatus, ESTS[a.estatus]), h('span', { class: 'mut' }, fdate(a.fecha_creacion))] })), [2], [3])),
    h('div', { class: 'pg' }, h('span', {}, `Mostrando ${d.items.length ? (d.page - 1) * d.limit + 1 : 0}–${(d.page - 1) * d.limit + d.items.length} de ${num(d.total)} alertas`),
      h('div', {}, h('button', { class: 'ghost', disabled: F.page <= 1, onclick: () => { F.page--; guard(alertas)(); } }, '← Anterior'),
        h('span', { style: 'align-self:center;padding:0 .4rem' }, `${d.page} / ${pages}`),
        h('button', { class: 'ghost', disabled: F.page >= pages, onclick: () => { F.page++; guard(alertas)(); } }, 'Siguiente →')))));
}
function closePanel() { $('#panel').hidden = true; $('#scrim').hidden = true; }

/* historial + comentarios de una alerta en una sola línea de tiempo */
function actividad(a) {
  const ev = [{ fecha: a.fecha_creacion, k: 'alta' },
    ...(a.historial || []).map((x) => ({ ...x, k: 'cambio' })), ...(a.comentarios || []).map((x) => ({ ...x, k: 'com' }))]
    .sort((x, y) => new Date(x.fecha) - new Date(y.fecha));
  const est = (e) => (e ? pill(e, ESTS[e]) : h('span', { class: 'mut' }, '—'));
  return h('ol', { class: 'tl' }, ...ev.map((e) => {
    if (e.k === 'alta') return h('li', { class: 'sys' }, h('span', { class: 'dot' }, ico(...I.bell)), h('div', {}, h('b', {}, 'Alerta generada'), ' por el sistema', h('small', {}, fdate(e.fecha))));
    if (e.k === 'cambio') {
      const c = e.cambios || {};
      return h('li', {}, h('span', { class: 'dot' }, ico(...I.history)), h('div', {}, h('b', {}, e.usuario),
        c.estatus && h('span', {}, ' cambió el estatus ', est(c.estatus.de), ' → ', est(c.estatus.a)),
        c.estatus && c.analista_asignado && h('span', {}, ' y'),
        c.analista_asignado && h('span', {}, ' asignó el caso a ', h('b', {}, c.analista_asignado.a)), h('small', {}, fdate(e.fecha))));
    }
    return h('li', { class: 'com' }, h('span', { class: 'av' }, String(e.usuario || '?')[0].toUpperCase()),
      h('div', {}, h('b', {}, e.usuario), h('small', {}, fdate(e.fecha)), h('p', {}, e.texto)));
  }));
}

/* ---------- exportar ---------- */
async function fetchAll(path, params) {
  const out = []; let total = 0;
  for (let page = 1; page <= 50; page++) { // tope: 5,000 filas
    const d = await api(`${path}?${new URLSearchParams({ ...params, page, limit: 100 })}`);
    out.push(...d.items); total = d.total;
    if (out.length >= d.total || !d.items.length) break;
  }
  return { rows: out, total };
}
function csvDownload(name, cols, rows) {
  const esc = (v) => { let s = v == null ? '' : v instanceof Array ? v.join(' | ') : String(v);
    if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; // evita que Excel lo interprete como fórmula
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const txt = '﻿' + [cols.map((c) => c[0]).join(','), ...rows.map((r) => cols.map((c) => esc(c[1](r))).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
  const a = h('a', { href: url, download: `${name}_${new Date().toISOString().slice(0, 10)}.csv` }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function exportAlertas() {
  const p = {}; if (F.tipo) p.tipo = F.tipo; if (F.estatus) p.estatus = F.estatus; if (F.min) p.min_puntaje = F.min;
  say('Preparando exportación…');
  const { rows, total } = await fetchAll('/alertas', p);
  csvDownload('alertas', [['id_alerta', (a) => a.id_alerta], ['tipo', (a) => TIPOS[a.tipo] || a.tipo], ['rfc', (a) => a.rfc], ['puntaje', (a) => a.puntaje],
    ['estatus', (a) => ESTS[a.estatus] || a.estatus], ['analista', (a) => a.analista_asignado], ['descripcion', (a) => a.descripcion],
    ['fecha_creacion', (a) => a.fecha_creacion], ['comentarios', (a) => (a.comentarios || []).length]], rows);
  say(rows.length < total ? `Se exportaron ${num(rows.length)} de ${num(total)} alertas (tope de 5,000).` : '');
}
async function exportContrib() {
  say('Preparando exportación…');
  const { rows, total } = await fetchAll('/contribuyentes', cfParams());
  csvDownload('contribuyentes', [['rfc', (c) => c.rfc], ['razon_social', (c) => c.razon_social], ['entidad', (c) => c.estado], ['actividad', (c) => c.actividad],
    ['puntaje', (c) => c.puntaje_riesgo], ['nivel', (c) => c.nivel_riesgo], ['monto_emitido', (c) => c.monto_emitido], ['en_lista_69b', (c) => (c.en_lista_69b ? 'sí' : 'no')],
    ['red', (c) => c.id_red], ['factores', (c) => c.factores_riesgo]], rows);
  say(rows.length < total ? `Se exportaron ${num(rows.length)} de ${num(total)} contribuyentes (tope de 5,000).` : '');
}
function panel(a) {
  const edit = S.rol !== 'auditor', p = $('#panel');
  const m = (l, v) => h('div', {}, h('small', {}, l), h('b', {}, v));
  p.replaceChildren(
    h('div', { class: 'ph' }, h('p', { class: 'eyebrow' }, 'Alerta ' + (a.id_alerta || '')), h('button', { class: 'ghost', 'aria-label': 'Cerrar', onclick: closePanel }, ico(...I.x))),
    h('div', { class: 'pscore' }, ring(a.puntaje, 'sm'), h('div', {}, tipo(a.tipo), h('h2', { style: 'margin-top:.35rem' }, a.descripcion))),
    h('div', { class: 'meta' }, m('RFC', h('span', { class: 'mono' }, a.rfc)), m('Estatus', pill(a.estatus, ESTS[a.estatus])), m('Analista', a.analista_asignado || 'Sin asignar'), m('Creada', fdate(a.fecha_creacion))),
    h('button', { class: 'ghost btn-link', onclick: () => openRfc(a.rfc) }, 'Ver contribuyente y red', ico(...I.arrow)),
    h('h3', {}, `Actividad (${(a.comentarios || []).length} comentario${(a.comentarios || []).length === 1 ? '' : 's'})`),
    actividad(a),
    edit ? h('div', { class: 'form' }, sel('pe', 'Estatus', ESTS, a.estatus), h('label', {}, 'Analista asignado', h('input', { id: 'pa', value: a.analista_asignado || S.usuario, maxlength: 60 })),
      h('label', {}, 'Agregar comentario', h('textarea', { id: 'pc', rows: 3, maxlength: 1000, placeholder: 'Describe hallazgos o siguientes pasos…' })),
      h('button', { onclick: guard(async () => {
        const b = { estatus: $('#pe').value || a.estatus, analista_asignado: $('#pa').value }; if ($('#pc').value.trim()) b.comentario = $('#pc').value.trim();
        const u = await api('/alertas/' + a.id_alerta, { method: 'PATCH', body: b }); say(''); panel(u); alertas(); badge();
      }) }, 'Guardar cambios')) : h('div', { class: 'note' }, ico(...I.lock), 'Tu rol (auditor) puede consultar alertas pero no modificarlas.'));
  p.hidden = false; $('#scrim').hidden = false;
}

/* ---------- Contribuyente y red ---------- */
const RFC_RE = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
const CF = { q: '', estado: '', nivel: '', page: 1, lista: false };
const cfParams = () => { const p = {}; if (CF.q) p.q = CF.q; if (CF.estado) p.estado = CF.estado; if (CF.nivel) p.nivel = CF.nivel; return p; };
function contribUI() {
  const go = () => {
    const v = $('#rq').value.trim();
    if (RFC_RE.test(v.toUpperCase())) return guard(buscar)(v.toUpperCase());
    CF.q = v; CF.estado = $('#ce').value; CF.nivel = $('#cn').value; CF.page = 1; guard(listar)();
  };
  const estados = window.MX_MAP ? MX_MAP.estados.map((e) => e.n).sort((a, b) => a.localeCompare(b, 'es')) : [];
  $('#contrib').replaceChildren(
    h('div', { class: 'cbar' },
      h('div', { class: 'search' }, ico(...I.search), h('input', { id: 'rq', placeholder: 'RFC completo o parte de la razón social…', maxlength: 60, 'aria-label': 'Buscar contribuyente',
        onkeydown: (e) => { if (e.key === 'Enter') go(); } }), h('button', { onclick: go }, 'Buscar')),
      h('select', { id: 'ce', 'aria-label': 'Entidad', onchange: go }, h('option', { value: '' }, 'Todas las entidades'), ...estados.map((e) => h('option', { value: e }, e))),
      h('select', { id: 'cn', 'aria-label': 'Nivel', onchange: go }, h('option', { value: '' }, 'Alto y medio'), h('option', { value: 'alto' }, 'Solo alto'), h('option', { value: 'medio' }, 'Solo medio'))),
    h('div', { id: 'cres' }, h('div', { class: 'empty' }, h('div', {}, ico(...I.net), h('b', {}, 'Consulta un contribuyente'),
      h('span', {}, 'Escribe un RFC o parte de la razón social, filtra por entidad, o haz clic en un estado del mapa del Resumen.')))));
}
function verEstado(nombre) {
  view('contrib'); Object.assign(CF, { q: '', estado: nombre, nivel: '', page: 1 });
  $('#rq').value = ''; $('#ce').value = nombre; $('#cn').value = ''; guard(listar)();
}
async function listar() {
  say(''); CF.lista = true;
  const d = await api('/contribuyentes?' + new URLSearchParams({ ...cfParams(), page: CF.page, limit: 15 })), pages = Math.max(1, Math.ceil(d.total / d.limit));
  const filtros = [CF.q && `“${CF.q}”`, CF.estado, CF.nivel && `riesgo ${CF.nivel}`].filter(Boolean);
  $('#cres').replaceChildren(h('div', { class: 'tcard' },
    h('div', { class: 'thead' }, h('div', {}, h('h2', {}, `${num(d.total)} contribuyente${d.total === 1 ? '' : 's'} en riesgo`), h('p', { class: 'sub' }, filtros.length ? 'Filtros: ' + filtros.join(' · ') : 'Sin filtros: todos los de riesgo alto y medio.')),
      h('div', { class: 'tactions' }, filtros.length && h('button', { class: 'ghost', onclick: () => { Object.assign(CF, { q: '', estado: '', nivel: '', page: 1 }); $('#rq').value = ''; $('#ce').value = ''; $('#cn').value = ''; guard(listar)(); } }, 'Limpiar'),
        h('button', { class: 'ghost', onclick: guard(exportContrib) }, ico(...I.download), 'Exportar CSV'))),
    h('div', { class: 'tw' }, tabla(['RFC', 'Razón social', 'Entidad', 'Actividad', 'Puntaje', 'Nivel', 'Emitido'],
      d.items.map((c) => ({ r: c.rfc, cells: [h('span', { class: 'mono' }, c.rfc), c.razon_social, c.estado, c.actividad, score(c.puntaje_riesgo), pill(c.nivel_riesgo), money(c.monto_emitido)] })), [4, 6])),
    h('div', { class: 'pg' }, h('span', {}, `Página ${d.page} de ${pages}`),
      h('div', {}, h('button', { class: 'ghost', disabled: CF.page <= 1, onclick: () => { CF.page--; guard(listar)(); } }, '← Anterior'),
        h('button', { class: 'ghost', disabled: CF.page >= pages, onclick: () => { CF.page++; guard(listar)(); } }, 'Siguiente →')))));
}
async function buscar(rfc) {
  say(''); const c = await api('/contribuyentes/' + encodeURIComponent(rfc)), out = $('#cres');
  const m = (l, v) => h('div', {}, h('small', {}, l), h('b', {}, v));
  out.replaceChildren(
    h('div', { class: 'pact' }, CF.lista ? h('button', { class: 'ghost', onclick: guard(listar) }, '← Volver a los resultados') : h('span'),
      h('button', { class: 'ghost', onclick: () => window.print(), title: 'Imprime el perfil o guárdalo como PDF' }, ico(...I.print), 'Imprimir / PDF')),
    h('div', { class: 'prof' },
      h('div', { class: 'box' },
        h('div', { class: 'phead' }, ring(c.puntaje_riesgo), h('div', {}, h('p', { class: 'eyebrow mono' }, c.rfc), h('h2', {}, c.razon_social, pill(c.nivel_riesgo),
          c.en_lista_69b && h('span', { class: 'pill escalada' }, 'Lista 69-B')), h('p', { class: 'mut', style: 'margin:.2rem 0 0' }, `${c.actividad} · ${c.estado}`))),
        h('div', { class: 'meta' }, m('Monto emitido', money(c.monto_emitido)), m('Alta en el padrón', c.fecha_alta ? new Date(c.fecha_alta).toLocaleDateString('es-MX', { dateStyle: 'medium' }) : '—'),
          m('Red circular', c.id_red || 'Ninguna'), m('Alertas', num(c.alertas.length))),
        h('h3', { style: 'margin:1rem 0 .6rem' }, 'Por qué se marcó'),
        h('div', { class: 'facts' }, ...((c.factores_riesgo || []).length ? c.factores_riesgo : ['Sin factores destacados']).map((f) => h('span', { class: 'fchip' }, ico(...I.flag), f)))),
      h('div', { class: 'box' }, h('div', { class: 'bh' }, h('h2', {}, 'Alertas asociadas'), h('span', { class: 'chip' }, num(c.alertas.length))), h('p', { class: 'sub' }, 'Clic para abrir el caso.'),
        h('div', { class: 'alist' }, ...c.alertas.slice(0, 8).map((a) => h('div', { class: 'aitem', onclick: () => panel(a) }, tipo(a.tipo), h('div', {}, h('small', {}, fdate(a.fecha_creacion))), pill(a.estatus, ESTS[a.estatus]), score(a.puntaje))),
          !c.alertas.length && h('p', { class: 'mut' }, 'Sin alertas.')))),
    h('div', { class: 'box netbox' }, h('div', { class: 'bh' }, h('h2', {}, 'Red de facturación circular'),
      h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:' + C.coral }), 'Alto'), h('span', {}, h('i', { style: 'background:' + C.amber }), 'Medio'), h('span', {}, h('i', { style: 'background:' + C.blue3 }), 'Otro'))),
      h('div', { id: 'rinfo' }), h('div', { id: 'net' })));
  try {
    const r = await api('/red/' + encodeURIComponent(rfc)), col = { alto: C.coral, medio: C.amber };
    $('#rinfo').replaceChildren(h('p', { class: 'sub' }, `${r.numero_nodos} contribuyentes, ${r.numero_ciclos} ciclo(s), ${money(r.monto_total)} entre ellos. Las flechas van de quien emite a quien recibe.`));
    new vis.Network($('#net'), { nodes: new vis.DataSet(r.nodes.map((n) => ({ id: n.rfc, label: n.rfc + (n.puntaje_riesgo != null ? `\n${n.puntaje_riesgo} pts` : ''),
      color: { background: col[n.nivel_riesgo] || C.blue3, border: n.rfc === r.consultado ? C.ink : '#fff', highlight: { background: C.blue, border: C.ink } },
      borderWidth: n.rfc === r.consultado ? 3 : 2, font: { color: n.nivel_riesgo ? '#fff' : C.ink, size: 12, face: 'Inter Variable, Segoe UI, sans-serif', multi: false },
      shadow: { enabled: true, color: 'rgba(15,23,42,.18)', size: 10, y: 4 } }))),
      edges: new vis.DataSet(r.edges.map((e) => ({ from: e.from, to: e.to, arrows: { to: { enabled: true, scaleFactor: .7 } }, color: { color: '#94A3B8', highlight: C.blue }, width: 1.6, smooth: { type: 'curvedCW', roundness: .15 } }))) },
      { nodes: { shape: 'box', margin: 10, shapeProperties: { borderRadius: 10 } }, physics: { stabilization: { iterations: 150 }, barnesHut: { springLength: 160 } }, interaction: { hover: true } });
  } catch (e) { $('#rinfo').replaceChildren(h('p', { class: 'sub' }, e.message)); $('#net').remove(); }
}

/* ---------- Modelo y rendimiento ---------- */
const pc = (x, d = 1) => (x == null ? '—' : (x * 100).toFixed(d) + '%');
const card = (title, sub, body, cls, tag) => h('div', { class: 'box' + (cls ? ' ' + cls : '') }, h('div', { class: 'bh' }, h('h2', {}, title), tag && h('span', { class: 'chip' }, tag)), sub && h('p', { class: 'sub' }, sub), body);
const meter = (label, v, hint, col = C.blue) => h('div', { class: 'meter' }, h('div', {}, h('span', {}, label), h('b', {}, pc(v))), h('span', { class: 'track' }, h('i', { style: `width:${(v || 0) * 100}%;background:${col}` })), hint && h('small', {}, hint));
const JOBS = { '01': 'ETL a Parquet', '02': 'Features', '03': 'Clasificador', '04': 'K-Means', '05': 'Ciclos (grafo)', '06': 'Export. MongoDB' };
async function rend() {
  const [m, r] = await Promise.all([api('/modelo').catch((e) => ({ error: e.message })), api('/rendimiento').catch((e) => ({ error: e.message }))]);
  const root = $('#rend'), kp = (ic, c, l, v, s) => h('div', { class: 'kpi' }, h('span', { class: 'ic ' + c }, ico(...ic)), h('small', {}, l), h('b', {}, v), s && h('i', {}, s));
  const secH = (t, s, tag) => h('div', { class: 'sech' }, h('div', {}, h('h2', {}, t), h('p', { class: 'sub' }, s)), tag && h('span', { class: 'chip' }, tag));
  const parts = [];

  // ----- clasificador -----
  if (m.error) parts.push(secH('Desempeño del clasificador', 'Spark MLlib · Random Forest vs GBT'), h('div', { class: 'empty' }, h('div', {}, ico(...I.brain), h('b', {}, 'Sin métricas del modelo'), h('span', {}, m.error))));
  else {
    const t = m.test, vt = m.verdad_terreno, fecha = new Date(m.fecha).toLocaleDateString('es-MX', { dateStyle: 'medium' });
    parts.push(secH('Desempeño del clasificador', `Métricas en el conjunto de prueba (15 % de los contribuyentes, nunca visto en el entrenamiento).`, `${m.modelo} · corrida del ${fecha}`),
      h('div', { class: 'kpis k6' }, kp(I.target, 'blue', 'AUC-PR', t.auc_pr.toFixed(3), 'métrica principal (clases desbalanceadas)'), kp(I.gauge, 'violet', 'AUC-ROC', t.auc_roc.toFixed(3)),
        kp(I.check, 'teal', 'Recall', pc(t.recall), 'EFOS detectados'), kp(I.flag, 'amber', 'Precisión', pc(t.precision), 'alertas correctas'), kp(I.brain, 'blue', 'F1', t.f1.toFixed(3)),
        kp(I.alert, 'red', 'Umbral', m.umbral.toFixed(2), `recall ≥ ${pc(m.recall_objetivo, 0)} en validación`)),
      h('div', { class: 'grid' },
        card('Matriz de confusión', 'Prueba: predicción del modelo contra la lista 69-B.', h('div', { class: 'cm' },
          h('span'), h('small', {}, 'Predice EFOS'), h('small', {}, 'Predice normal'),
          h('small', { class: 'rl' }, 'Es EFOS'), h('div', { class: 'tp' }, h('b', {}, num(t.tp)), h('small', {}, 'Verdaderos positivos')), h('div', { class: 'fn' }, h('b', {}, num(t.fn)), h('small', {}, 'Falsos negativos')),
          h('small', { class: 'rl' }, 'Es normal'), h('div', { class: 'fp' }, h('b', {}, num(t.fp)), h('small', {}, 'Falsos positivos')), h('div', { class: 'tn' }, h('b', {}, num(t.tn)), h('small', {}, 'Verdaderos negativos')))),
        h('div', { class: 'box' }, h('div', { class: 'bh' }, h('h2', {}, 'Random Forest vs GBT')), h('p', { class: 'sub' }, `Validación cruzada de 3 folds; se elige el de mayor AUC-PR → ${m.modelo}.`), h('div', { class: 'cw' }, h('canvas', { id: 'r1' }))),
        vt ? card('Contra la verdad terreno', `${num(vt.efos)} EFOS sintéticos, ${num(vt.no_listados)} de ellos NO están en la 69-B.`, h('div', { class: 'meters' },
          meter('Recall global (nivel alto)', vt.recall_alto), meter('EFOS no listados detectados (alto)', vt.recall_no_listados_alto, 'Los que el SAT aún no publica', C.green),
          meter('No listados detectados (alto o medio)', vt.recall_no_listados_alto_medio, null, C.green), meter('Precisión real de “alto”', vt.precision_alto, null, C.violet),
          h('p', { class: 'fine' }, 'La verdad terreno solo se usa para evaluar; nunca entra al entrenamiento.')))
          : card('Contra la verdad terreno', null, h('p', { class: 'mut' }, 'No disponible en esta corrida.')),
        h('div', { class: 'box wide2' }, h('div', { class: 'bh' }, h('h2', {}, 'Importancia de variables'), h('span', { class: 'chip' }, `${m.importancia.length} variables`)),
          h('p', { class: 'sub' }, `Peso de cada variable en el ${m.modelo}. ` + (m.importancia[0].importancia >= 0.5
            ? `${m.importancia[0].variable} concentra el ${pc(m.importancia[0].importancia, 0)}: el modelo depende casi por completo de esa señal.`
            : 'La etiqueta (lista 69-B) nunca se usa como variable.')), h('div', { class: 'cw tall' }, h('canvas', { id: 'r2' }))),
        card('Cómo se entrenó', null, h('ul', { class: 'facts-l' },
          h('li', {}, h('span', {}, 'Entrenamiento'), h('b', {}, `${num(m.entrenamiento.positivos)} EFOS / ${num(m.entrenamiento.negativos)} normales`)),
          h('li', {}, h('span', {}, 'Peso de la clase EFOS'), h('b', {}, `× ${m.entrenamiento.peso_positivos}`)),
          h('li', {}, h('span', {}, 'Validación cruzada'), h('b', {}, m.validacion_cruzada ? '3 folds' : 'no')),
          h('li', {}, h('span', {}, 'Recall en validación'), h('b', {}, pc(m.validacion.recall))),
          h('li', {}, h('span', {}, 'Precisión en validación'), h('b', {}, pc(m.validacion.precision))),
          h('li', {}, h('span', {}, 'Candidatos nuevos (alto, fuera de 69-B)'), h('b', {}, num(m.candidatos_nuevos)))))));
  }

  // ----- plataforma -----
  if (r.error) parts.push(secH('Rendimiento de la plataforma', 'Spark, MapReduce y API'), h('div', { class: 'empty' }, h('div', {}, ico(...I.server), h('b', {}, 'Sin resultados de rendimiento'), h('span', {}, r.error))));
  else {
    const mr = r.spark_vs_mapreduce, runs = r.corridas_mr_spark || [], api_ = r.api;
    const last = {}; for (const x of r.pipeline || []) if (String(x.ok) === 'True') last[String(x.job).padStart(2, '0')] = x; // última corrida exitosa de cada job
    const jobs = Object.keys(last).sort(), totalPipe = jobs.reduce((a, k) => a + last[k].segundos, 0);
    const alertasApi = api_ && api_.resultados.find((x) => x.ruta.startsWith('/alertas?limit'));
    parts.push(secH('Rendimiento de la plataforma', 'Mediciones reales guardadas en data/resultados por los scripts de benchmark.'),
      h('div', { class: 'kpis' },
        kp(I.bolt, 'blue', 'Spark vs MapReduce', mr ? `${mr.aceleracion_spark}×` : '—', mr && `más rápido: ${mr.spark.segundos} s contra ${mr.mapreduce.segundos} s`),
        kp(I.server, 'violet', 'CFDI válidos procesados', mr ? num(mr.spark.cfdi_validos) : '—', mr && `${num(mr.spark.emisores)} emisores`),
        kp(I.check, 'teal', 'Resultados idénticos', mr && mr.verificacion.identicos ? 'Sí' : 'No', mr && `${mr.verificacion.rfc_con_diferencias} RFC con diferencias`),
        kp(I.history, 'amber', 'Pipeline batch completo', totalPipe ? `${(totalPipe / 60).toFixed(1)} min` : '—', `${jobs.length} jobs, última corrida exitosa`),
        kp(I.gauge, 'red', 'API · /alertas', alertasApi ? `${Math.round(alertasApi.carga_p50_ms)} ms` : '—', alertasApi && `p50 con ${alertasApi.carga_concurrencia} usuarios simultáneos`)),
      h('div', { class: 'grid' },
        h('div', { class: 'box wide2' }, h('div', { class: 'bh' }, h('h2', {}, 'Spark vs MapReduce por corrida'), h('span', { class: 'chip' }, 'Monto total por emisor')),
          h('p', { class: 'sub' }, 'Segundos del job (menos es mejor). Misma operación sobre los mismos CFDI en HDFS.'), h('div', { class: 'cw' }, h('canvas', { id: 'r3' }))),
        card('Verificación de resultados', 'Ambos motores deben producir exactamente lo mismo.', mr ? h('ul', { class: 'facts-l' },
          h('li', {}, h('span', {}, 'Emisores'), h('b', {}, `${num(mr.spark.emisores)} = ${num(mr.verificacion.emisores_mapreduce)}`)),
          h('li', {}, h('span', {}, 'CFDI'), h('b', {}, `${num(mr.spark.cfdi_validos)} = ${num(mr.verificacion.cfdi_mapreduce)}`)),
          h('li', {}, h('span', {}, 'Monto'), h('b', {}, `${money(mr.spark.monto)} = ${money(mr.verificacion.monto_mapreduce)}`)),
          h('li', {}, h('span', {}, 'RFC con diferencias'), h('b', {}, String(mr.verificacion.rfc_con_diferencias))),
          h('li', { class: 'ok' }, ico(...I.check), mr.verificacion.identicos ? 'Resultados idénticos' : 'Hay diferencias')) : h('p', { class: 'mut' }, 'Sin datos.')),
        h('div', { class: 'box wide2' }, h('div', { class: 'bh' }, h('h2', {}, 'Latencia de la API'), api_ && h('span', { class: 'chip' }, `${api_.n} peticiones por ruta`)),
          h('p', { class: 'sub' }, `Milisegundos con ${api_ ? api_.concurrencia : '—'} usuarios simultáneos: p50 (típico) y p95 (peor caso habitual).`), h('div', { class: 'cw' }, h('canvas', { id: 'r4' }))),
        h('div', { class: 'box' }, h('div', { class: 'bh' }, h('h2', {}, 'Tiempos del pipeline')), h('p', { class: 'sub' }, 'Segundos por job en su última corrida exitosa.'), h('div', { class: 'cw' }, h('canvas', { id: 'r5' })))));
    setTimeout(() => { // se dibujan después de insertar las secciones en la página
      chart('r3', { type: 'bar', data: { labels: runs.map((x) => new Date(x.fecha).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })),
        datasets: [{ label: 'MapReduce', data: runs.map((x) => x.mapreduce_job_s), backgroundColor: C.blue3, maxBarThickness: 34 },
          { label: 'Spark', data: runs.map((x) => x.spark_job_s), backgroundColor: C.blue, maxBarThickness: 34 }] },
        options: { plugins: { ...legendB, tooltip: { callbacks: { afterBody: (it) => `Spark ${runs[it[0].dataIndex].aceleracion_job}× más rápido` } } }, scales: { x: { grid: { display: false } }, y: { ticks: { callback: (v) => v + ' s' } } } } });
      if (api_) {
        const ep = api_.resultados;
        chart('r4', { type: 'bar', data: { labels: ep.map((x) => x.endpoint), datasets: [{ label: 'p50', data: ep.map((x) => x.carga_p50_ms), backgroundColor: C.blue, maxBarThickness: 12 },
          { label: 'p95', data: ep.map((x) => x.carga_p95_ms), backgroundColor: C.blue3, maxBarThickness: 12 }] },
          options: { indexAxis: 'y', plugins: legendB, scales: { x: { ticks: { callback: (v) => v + ' ms' } }, y: { grid: { display: false }, ticks: { color: C.ink } } } } });
      }
      chart('r5', { type: 'bar', data: { labels: jobs.map((k) => `${k} · ${JOBS[k] || last[k].nombre}`), datasets: [{ data: jobs.map((k) => last[k].segundos), backgroundColor: jobs.map((k) => (k === '03' ? C.violet : C.blue2)), maxBarThickness: 16 }] },
        options: { indexAxis: 'y', plugins: { ...noLegend, tooltip: { callbacks: { label: (c) => ` ${c.parsed.x} s (${(c.parsed.x / 60).toFixed(1)} min)` } } }, scales: { x: { ticks: { callback: (v) => v + ' s' } }, y: { grid: { display: false }, ticks: { color: C.ink } } } } });
    });
  }
  root.replaceChildren(...parts);
  if (!m.error) {
    chart('r1', { type: 'bar', data: { labels: m.comparacion.map((x) => x.modelo + (x.modelo === m.modelo ? ' ★' : '')),
      datasets: [{ label: 'AUC-PR', data: m.comparacion.map((x) => x.auc_pr_val), backgroundColor: C.blue, maxBarThickness: 30 }, { label: 'AUC-ROC', data: m.comparacion.map((x) => x.auc_roc_val), backgroundColor: C.blue3, maxBarThickness: 30 }] },
      options: { plugins: legendB, scales: { x: { grid: { display: false }, ticks: { color: C.ink, font: { weight: '600' } } }, y: { min: 0.5, max: 1 } } } });
    const top = m.importancia.slice(0, 10);
    chart('r2', { type: 'bar', data: { labels: top.map((x) => x.variable), datasets: [{ data: top.map((x) => x.importancia * 100), backgroundColor: top.map((_, i) => (i ? C.blue3 : C.blue)), maxBarThickness: 16 }] },
      options: { indexAxis: 'y', plugins: { ...noLegend, tooltip: { callbacks: { label: (c) => ` ${c.parsed.x.toFixed(2)} %` } } },
        scales: { x: { min: 0, ticks: { callback: (v) => v + '%' } }, y: { grid: { display: false }, ticks: { color: C.ink, font: { family: 'ui-monospace,Consolas,monospace', size: 11 } } } } } });
  }
}
if (S) start();
