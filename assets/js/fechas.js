"use strict";
let radarChartInstance = null;
let complianceChartInstance = null;
let tourIndex = 0;
let draggedActivityId = null;

const TOUR_STEPS = [
  {
    target: "tour-step-header",
    title: "1. Barra Ejecutiva COBIT® 2019",
    desc: "Supervisa el avance de los objetivos seleccionados, verifica el estado de conexión con Supabase y accede al Manual o al Modo Oscuro.",
  },
  {
    target: "form-sec-1",
    title: "2. Bloque A: Datos Institucionales",
    desc: "Completa el RUC (13 dígitos), área auditada, fechas hábiles, integrantes del equipo auditor y los documentos iniciales.",
  },
  {
    target: "nav-btn-sec2",
    title: "3. Bloque A: Cronograma Scrum & Gantt",
    desc: "Define fases y actividades (mínimo 1 por semana), arrastra tarjetas en el tablero Scrum, valida, descarga el PDF con Gantt y Scrum, súbelo firmado e inicia la auditoría.",
  },
  {
    target: "cobit-domains-accordion",
    title: "4. Bloque B: Objetivos seleccionados",
    desc: "Consulta los objetivos incluidos en el alcance. Cada uno tiene su propia cédula y se desbloquea secuencialmente.",
  },
  {
    target: "nav-btn-sec4",
    title: "5. Bloque A: Resultados y 2 Reportes PDF",
    desc: "Analiza los gráficos Chart.js por dominio, emite el dictamen final y descarga los 2 reportes ejecutivos en PDF.",
  },
];

// -----------------------------------------------------------------------
// UTILIDADES DE FECHAS HÁBILES
// -----------------------------------------------------------------------
function todayLocalISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseLocalISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

function formatLocalISO(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function addCalDays(iso, days) {
  const d = parseLocalISO(iso);
  d.setDate(d.getDate() + days);
  return formatLocalISO(d);
}

function isBusinessDay(iso) {
  if (!iso) return false;
  const day = parseLocalISO(iso).getDay();
  if (day === 0 || day === 6) return false;
  if (FERIADOS_EC[iso] || extraHoliday(iso)) return false;
  return true;
}

function nextBusinessDay(iso) {
  let curr = iso;
  let guard = 0;
  while (!isBusinessDay(curr) && guard < 30) {
    curr = addCalDays(curr, 1);
    guard++;
  }
  return curr;
}

function addBusinessDays(startIso, count) {
  let curr = startIso;
  const step = count >= 0 ? 1 : -1;
  let rem = Math.abs(count);
  let guard = 0;
  while (rem > 0 && guard < 1000) {
    curr = addCalDays(curr, step);
    if (isBusinessDay(curr)) rem--;
    guard++;
  }
  return nextBusinessDay(curr);
}

function getBusinessDaysList(startIso, endIso) {
  if (!startIso || !endIso || endIso < startIso) return [];
  const res = [];
  let curr = parseLocalISO(startIso);
  const end = parseLocalISO(endIso);
  while (curr <= end) {
    const s = formatLocalISO(curr);
    if (isBusinessDay(s)) res.push(s);
    curr.setDate(curr.getDate() + 1);
  }
  return res;
}

// Agrupación por semana calendario (lunes a domingo), sin desplazar días
// cuando hay festivos o una semana parcial.
function calendarWeeks(days) {
  const groups = [];
  for (const d of days) {
    const weekday = parseLocalISO(d).getDay(),
      monday = addCalDays(d, -((weekday + 6) % 7));
    let w = groups[groups.length - 1];
    if (!w || w.monday !== monday) {
      w = { num: groups.length + 1, monday, days: [] };
      groups.push(w);
    }
    w.days.push(d);
  }
  return groups.map((w) => ({
    ...w,
    range: w.days[0].slice(5) + " al " + w.days[w.days.length - 1].slice(5),
  }));
}
// -----------------------------------------------------------------------
// PERSISTENCIA Y NOTIFICACIONES
// -----------------------------------------------------------------------
function toast(msg, type = "info") {
  try {
    const box = document.getElementById("toast-container");
    if (!box) return;
    const styles = {
      success: "bg-emerald-600 text-white",
      error: "bg-rose-600 text-white",
      warning: "bg-amber-500 text-slate-950",
      info: "bg-slate-800 text-white dark:bg-indigo-600",
    };
    const div = document.createElement("div");
    div.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg text-xs font-semibold transition-all ${styles[type] || styles.info}`;
    div.textContent = msg;
    box.appendChild(div);
    setTimeout(() => {
      div.style.opacity = "0";
      setTimeout(() => div.remove(), 250);
    }, 3600);
  } catch (e) {
    console.error(e);
  }
}
