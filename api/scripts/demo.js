'use strict';
// Modo DEMO: levanta la API + dashboard con una base de datos EN MEMORIA y datos sintéticos.
// No requiere MongoDB, Docker ni .env. Uso:  npm run demo   ->  http://localhost:3000
// Usuarios: admin / analista / auditor   (contraseña: "demo" para los tres)
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const fakeDb = require('../test/fake_db');
const { createApp } = require('../src/app');

// PRNG determinista para que la demo siempre muestre lo mismo
let seed = 42;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const between = (a, b) => a + rnd() * (b - a);

const ESTADOS = ['Ciudad de México', 'Jalisco', 'Nuevo León', 'México', 'Guanajuato', 'Puebla', 'Veracruz', 'Querétaro', 'Sonora',
  'Chihuahua', 'Coahuila', 'Tamaulipas', 'Baja California', 'Sinaloa', 'Michoacán', 'Yucatán', 'Quintana Roo', 'Oaxaca', 'Chiapas',
  'Tabasco', 'San Luis Potosí', 'Aguascalientes', 'Hidalgo', 'Morelos', 'Guerrero', 'Durango', 'Zacatecas', 'Nayarit', 'Colima',
  'Tlaxcala', 'Campeche', 'Baja California Sur'];
const PESO_ESTADO = (e) => ({ 'Ciudad de México': 6, 'Jalisco': 3, 'Nuevo León': 3.5, 'México': 3, 'Guanajuato': 2, 'Puebla': 1.6, 'Veracruz': 1.5 }[e] || 1);
const SECTORES = ['Comercio', 'Construcción', 'Servicios profesionales', 'Manufactura', 'Transporte', 'Consultoría', 'Outsourcing', 'Agropecuario', 'Tecnología'];
const RIESGO_SECTOR = { Outsourcing: 0.16, Consultoría: 0.12, Construcción: 0.09, 'Servicios profesionales': 0.07, Comercio: 0.04 };
const FACTORES = ['Montos redondos frecuentes', 'Factura conceptos ajenos a su sector', 'Contribuyente reciente',
  'Empezó a facturar poco después de su alta', 'Factura mucho a pocos clientes', 'Montos que se desvían de la Ley de Benford',
  'Opera con contrapartes en la lista 69-B (3)', 'Participa en facturación circular (red R-0001)', 'Pertenece a un grupo atípico (k-means)'];
const NOMBRES = ['Servicios', 'Comercializadora', 'Consultores', 'Grupo', 'Soluciones', 'Distribuidora', 'Constructora', 'Asesores', 'Corporativo'];
const APELL = ['del Bajío', 'Integrales', 'Norte', 'Global', 'Express', 'Pacífico', 'Celaya', 'Unidos', 'Delta', 'Omega', 'Alfa', 'Centro'];
const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', D = '0123456789';
const rfc = () => { let s = ''; for (let i = 0; i < 3; i++) s += pick(L);
  s += String(Math.floor(between(10, 24))).padStart(2, '0') + String(Math.ceil(between(0, 12))).padStart(2, '0') + String(Math.ceil(between(0, 28))).padStart(2, '0');
  for (let i = 0; i < 3; i++) s += pick(L + D); return s; };

// ---- contribuyentes en riesgo ----
const contribuyentes = [];
for (let i = 0; i < 600; i++) {
  const p = Math.round(Math.pow(rnd(), 0.6) * 70 + 30 * rnd() * 0.9 + 5);
  const puntaje = Math.min(99, p);
  const nivel = puntaje >= 62 ? 'alto' : 'medio';
  const nf = 1 + Math.floor(rnd() * (nivel === 'alto' ? 5 : 3));
  const factores = [...new Set(Array.from({ length: nf }, () => pick(FACTORES)))];
  const alta = new Date(Date.now() - between(0.2, 14) * 365.25 * 864e5 * (nivel === 'alto' ? 0.6 : 1));
  contribuyentes.push({ rfc: rfc(), razon_social: `${pick(NOMBRES)} ${pick(APELL)} SA de CV`, estado: pick(ESTADOS.flatMap((e) => Array(Math.ceil(PESO_ESTADO(e))).fill(e))),
    actividad: pick(SECTORES), puntaje_riesgo: puntaje, nivel_riesgo: nivel, monto_emitido: Math.round(between(2e5, 9e7) * (nivel === 'alto' ? 1.6 : 1)),
    en_lista_69b: rnd() < (nivel === 'alto' ? 0.35 : 0.12), factores_riesgo: factores, fecha_alta: alta.toISOString().slice(0, 10) });
}

// ---- redes circulares ----
const redes = [];
for (let r = 0; r < 14; r++) {
  const n = 3 + Math.floor(rnd() * 5);
  const miembros = Array.from({ length: n }, () => pick(contribuyentes));
  const rfcs = [...new Set(miembros.map((m) => m.rfc))];
  const id = 'R-' + String(r + 1).padStart(4, '0');
  const ciclos = [rfcs];
  if (rfcs.length > 3) ciclos.push([rfcs[0], rfcs[2], rfcs[rfcs.length - 1]]);
  for (const m of miembros) { m.id_red = id; if (!m.factores_riesgo.some((f) => f.startsWith('Participa en'))) m.factores_riesgo.push(`Participa en facturación circular (red ${id})`); }
  redes.push({ id_red: id, rfcs_involucrados: rfcs, ciclos, numero_ciclos: ciclos.length, numero_nodos: rfcs.length, monto_total: Math.round(between(5e6, 2e8)) });
}

// ---- alertas ----
const TIPOS = ['clasificador', 'red_circular', 'anomalia', 'streaming'];
const DESC = { clasificador: 'Probabilidad alta de ser EFOS según el clasificador (GBT).', red_circular: 'Participa en un ciclo de facturación con montos equilibrados.',
  anomalia: 'Comportamiento atípico respecto a su grupo k-means.', streaming: 'CFDI recibido en tiempo real con emisor de alto riesgo.' };
const EST = ['nueva', 'nueva', 'nueva', 'en_revision', 'revisada', 'descartada', 'escalada'];
const alertas = [];
for (let i = 0; i < 420; i++) {
  const c = pick(contribuyentes); const tipo = c.id_red && rnd() < 0.4 ? 'red_circular' : pick(TIPOS.filter((t) => c.id_red || t !== 'red_circular'));
  const estatus = pick(EST);
  alertas.push({ id_alerta: 'A-' + String(i + 1).padStart(6, '0'), tipo, rfc: c.rfc, puntaje: Math.min(100, Math.round(c.puntaje_riesgo + between(-5, 5))),
    descripcion: DESC[tipo], estatus, fecha_creacion: new Date(Date.now() - between(0, 60) * 864e5),
    ...(estatus !== 'nueva' && { analista_asignado: 'analista',
      historial: [{ usuario: 'analista', fecha: new Date(Date.now() - between(0, 5) * 864e5), cambios: { estatus: { de: 'nueva', a: estatus }, analista_asignado: { de: null, a: 'analista' } } }] }),
    comentarios: [] });
}

// ---- métricas del clasificador: valores REALES de la corrida de 5M CFDI (log_v2_5m_03_train_classifier.py.txt) ----
const IMP = [['pct_montos_redondos', 0.9429], ['pct_clave_fuera_sector', 0.0155], ['antiguedad_dias', 0.012], ['monto_por_dia_antiguedad', 0.0088],
  ['monto_emitido', 0.005], ['num_cfdi_emitidos', 0.0031], ['num_cfdi_recibidos', 0.0025], ['meses_activos', 0.0021], ['pico_mensual', 0.0017],
  ['hhi_clientes', 0.0014], ['monto_recibido', 0.0014], ['num_proveedores', 0.0013], ['sin_actividad', 0.001], ['pct_cancelados', 0.0007],
  ['cv_mensual', 0.0003], ['num_clientes', 0.0002], ['benford_mad', 0.0001], ['num_contrapartes_69b', 0.0001], ['pct_monto_con_69b', 0]];
const modelo = { _id: 'actual', fecha: '2026-11-22T17:55:00', modelo: 'GBT', umbral: 0.95, recall_objetivo: 0.85, validacion_cruzada: true,
  entrenamiento: { positivos: 1133, negativos: 69070, peso_positivos: 61.0 },
  comparacion: [{ modelo: 'RandomForest', auc_pr_val: 0.7934, auc_roc_val: 0.998 }, { modelo: 'GBT', auc_pr_val: 0.8194, auc_roc_val: 0.9979 }],
  validacion: { recall: 0.942, precision: 0.787 },
  test: { recall: 0.927, precision: 0.751, f1: 0.83, tp: 202, fp: 67, fn: 16, tn: 14900 - 202 - 67 - 16, auc_pr: 0.7627, auc_roc: 0.9889 },
  importancia: IMP.map(([variable, importancia]) => ({ variable, importancia })),
  distribucion: [{ nivel: 'alto', en_69b: 0, n: 359 }, { nivel: 'alto', en_69b: 1, n: 1528 }, { nivel: 'bajo', en_69b: 0, n: 97767 },
    { nivel: 'bajo', en_69b: 1, n: 11 }, { nivel: 'medio', en_69b: 0, n: 283 }, { nivel: 'medio', en_69b: 1, n: 52 }],
  candidatos_nuevos: 359,
  verdad_terreno: { efos: 2000, listados: 1591, no_listados: 409, recall_alto: 0.944, recall_no_listados_alto: 0.878, recall_no_listados_alto_medio: 0.954, precision_alto: 1.0 } };

// ---- KPIs agregados por periodo/entidad/sector ----
const kpis = [];
for (let y = 2023; y <= 2025; y++) for (let m = 1; m <= 12; m++) {
  const periodo = `${y}-${String(m).padStart(2, '0')}`; const temp = 1 + 0.25 * Math.sin((m / 12) * 2 * Math.PI) + (y - 2023) * 0.08;
  for (const e of ESTADOS) for (const s of SECTORES) {
    const tf = Math.round(between(2e6, 1.2e7) * PESO_ESTADO(e) * temp);
    kpis.push({ periodo, entidad: e, sector: s, total_facturado: tf, total_en_riesgo: Math.round(tf * (RIESGO_SECTOR[s] || 0.02) * between(0.5, 1.5) * (1 + (y - 2023) * 0.15)) });
  }
}

(async () => {
  const hash = await bcrypt.hash('demo', 8);
  const usuarios = ['admin', 'analista', 'auditor'].map((u) => ({ usuario: u, password_hash: hash, rol: u, activo: true }));
  const db = fakeDb({ usuarios, contribuyentes, alertas, redes, kpis_agregados: kpis, modelo: [modelo] });
  const app = createApp({ db, jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'), maskRoles: ['auditor'],
    staticDir: path.join(__dirname, '..', '..', 'dashboard'), resultsDir: path.join(__dirname, '..', '..', 'data', 'resultados'), loginMax: 100 });

  // simula el consumidor de Kafka: cada 30-60 s llega una alerta de streaming (DEMO_STREAM=0 lo apaga)
  let nextId = alertas.length + 1;
  const emitir = () => {
    const c = pick(contribuyentes.filter((x) => x.nivel_riesgo === 'alto'));
    alertas.push({ id_alerta: 'A-' + String(nextId++).padStart(6, '0'), tipo: 'streaming', rfc: c.rfc, puntaje: Math.round(c.puntaje_riesgo),
      descripcion: DESC.streaming, estatus: 'nueva', fecha_creacion: new Date(), comentarios: [] });
    setTimeout(emitir, between(30, 60) * 1000);
  };
  if (process.env.DEMO_STREAM !== '0') setTimeout(emitir, 20000);
  const port = parseInt(process.env.PORT, 10) || 3000;
  app.listen(port, () => {
    console.log(`FiscalGuard DEMO (datos sintéticos en memoria) en http://localhost:${port}`);
    console.log('Usuarios: admin / analista / auditor  ·  contraseña: demo');
    console.log(`Ejemplo de RFC con red: ${redes[0].rfcs_involucrados[0]}`);
  });
})();
