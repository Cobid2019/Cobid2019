"use strict";
function computeDomainAndGlobalMetrics() {
  let totalDone = 0;
  let totalApplicable = 0;
  let sumCap = 0;
  let sumEff = 0;
  let breaches = 0;
  let countTotal = 0;
  let countParcial = 0;
  let countNoCumple = 0;
  let countNA = 0;

  const domStats = COBIT_DOMAINS.map((dom) => {
    let dDone = 0;
    let dApplicable = 0;
    let dCap = 0;
    let dEff = 0;

    dom.objectives.forEach((obj) => {
      const d = state.objectivesData[obj.id];
      if (d && d.completed) {
        totalDone++;
        dDone++;
        if (d.compliance === "No Aplica Justificado") {
          countNA++;
          return;
        }
        totalApplicable++;
        dApplicable++;
        sumCap += Number(d.capability || 0);
        sumEff += Number(d.effectiveness || 0);
        dCap += Number(d.capability || 0);
        dEff += Number(d.effectiveness || 0);

        if (d.compliance === "Cumple Totalmente") countTotal++;
        else if (d.compliance === "Cumple Parcialmente") countParcial++;
        else if (d.compliance === "No Cumple / Brecha Crítica") {
          countNoCumple++;
          breaches++;
        }
      }
    });

    return {
      code: dom.code,
      title: dom.title,
      total: dom.count,
      done: dDone,
      avgCap: dApplicable > 0 ? dCap / dApplicable : 0,
      avgEff: dApplicable > 0 ? Math.round(dEff / dApplicable) : 0,
    };
  });

  return {
    totalDone,
    totalApplicable,
    avgCap:
      totalApplicable > 0 ? (sumCap / totalApplicable).toFixed(2) : "0.00",
    avgEff: totalApplicable > 0 ? Math.round(sumEff / totalApplicable) : 0,
    breaches,
    countTotal,
    countParcial,
    countNoCumple,
    countNA,
    domStats,
  };
}

function renderSection4() {
  try {
    const m = computeDomainAndGlobalMetrics();
    document.getElementById("kpi-obj-done").textContent =
      `${m.totalDone} / ${FLAT_40_OBJECTIVES.length}`;
    document.getElementById("kpi-avg-cap").textContent = m.totalApplicable
      ? m.avgCap
      : "N/D";
    document.getElementById("kpi-avg-eff").textContent = m.totalApplicable
      ? `${m.avgEff}%`
      : "N/D";
    document.getElementById("kpi-breaches").textContent = m.breaches;

    const radOpinion = document.querySelector(
      `input[name="dictamen-opinion"][value="${state.dictamen.opinion}"]`,
    );
    if (radOpinion) radOpinion.checked = true;
    const conclEl = document.getElementById("dictamen-conclusion");
    if (conclEl) conclEl.value = state.dictamen.conclusion || "";

    const isAdmin =
      authSession.role === "admin" && currentAudit?.estado !== "Finalizada";
    document
      .querySelectorAll("#dictamen-field-wrapper input,#dictamen-conclusion")
      .forEach((el) => (el.disabled = !isAdmin));
    const noteEl = document.getElementById("dictamen-role-note");
    const wrapEl = document.getElementById("dictamen-field-wrapper");
    if (noteEl) {
      noteEl.textContent = isAdmin
        ? "Modo Administrador: Edición de dictamen habilitada"
        : "Solo lectura: El dictamen oficial es emitido por el Administrador";
    }
    if (wrapEl) {
      wrapEl.classList.toggle("opacity-75", !isAdmin);
      wrapEl.classList.toggle("pointer-events-none", !isAdmin);
    }

    const tbody = document.getElementById("summary-objectives-tbody");
    if (tbody) {
      tbody.innerHTML = FLAT_40_OBJECTIVES.map((obj) => {
        const d = state.objectivesData[obj.id];
        if (!d || !d.completed) {
          return `
                  <tr class="text-slate-400">
                    <td class="px-3 py-2 font-mono font-bold">${obj.id}</td>
                    <td class="px-3 py-2">${obj.domainCode}</td>
                    <td class="px-3 py-2">${obj.name}</td>
                    <td class="px-3 py-2">—</td>
                    <td class="px-3 py-2">Pendiente</td>
                    <td class="px-3 py-2">—</td>
                    <td class="px-3 py-2">—</td>
                  </tr>
                `;
        }
        const badgeCls =
          d.compliance === "Cumple Totalmente"
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
            : d.compliance === "Cumple Parcialmente"
              ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
              : d.compliance === "No Cumple / Brecha Crítica"
                ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

        const linksCount = Array.isArray(d.evidenceLinks)
          ? d.evidenceLinks.length
          : 0;
        return `
                <tr>
                  <td class="px-3 py-2 font-mono font-bold text-indigo-600 dark:text-indigo-400">${objectiveEscape(obj.id)}</td>
                  <td class="px-3 py-2 font-mono">${objectiveEscape(obj.domainCode)}</td>
                  <td class="px-3 py-2 font-medium">${objectiveEscape(obj.name)}</td>
                  <td class="px-3 py-2 font-mono">${d.compliance === "No Aplica Justificado" ? "No aplica" : `Nivel ${objectiveEscape(d.capability)}`}</td>
                  <td class="px-3 py-2"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeCls}">${objectiveEscape(objectiveStatusLabel(d.compliance))}</span></td>
                  <td class="px-3 py-2 font-mono font-bold">${d.compliance === "No Aplica Justificado" ? "—" : `${objectiveEscape(d.effectiveness)}%`}</td>
                  <td class="px-3 py-2 max-w-xs truncate" title="${objectiveEscape(d.evidence)}">
                    ${objectiveEscape(d.evidence)}
                    ${d.fileName ? ` <span class="text-[10px] font-bold text-indigo-600">[Archivo]</span>` : ""}
                    ${linksCount > 0 ? ` <span class="text-[10px] font-bold text-sky-600">[${linksCount} Enlace(s)]</span>` : ""}
                  </td>
                </tr>
              `;
      }).join("");
    }

    if (window.Chart) {
      const isDark = state.theme === "dark";
      const gridColor = isDark
        ? "rgba(148, 163, 184, 0.15)"
        : "rgba(100, 116, 139, 0.15)";
      const textColor = isDark ? "#cbd5e1" : "#334155";

      const radarCtx = document.getElementById("chart-domains-radar");
      if (radarCtx) {
        if (radarChartInstance) radarChartInstance.destroy();
        radarChartInstance = new Chart(radarCtx, {
          type: "radar",
          data: {
            labels: m.domStats.map((d) => d.code),
            datasets: [
              {
                label: "Capacidad estimada (0 - 5)",
                data: m.domStats.map((d) => Number(d.avgCap.toFixed(2))),
                backgroundColor: "rgba(79, 70, 229, 0.22)",
                borderColor: "#4f46e5",
                pointBackgroundColor: "#4f46e5",
                borderWidth: 2,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              r: {
                min: 0,
                max: 5,
                ticks: {
                  stepSize: 1,
                  color: textColor,
                  backdropColor: "transparent",
                },
                grid: { color: gridColor },
                pointLabels: {
                  color: textColor,
                  font: { weight: "bold", size: 11 },
                },
              },
            },
            plugins: {
              legend: { labels: { color: textColor, font: { size: 11 } } },
            },
          },
        });
      }

      const barCtx = document.getElementById("chart-compliance-bar");
      if (barCtx) {
        if (complianceChartInstance) complianceChartInstance.destroy();
        complianceChartInstance = new Chart(barCtx, {
          type: "bar",
          data: {
            labels: ["Cumple Total", "Parcial", "No Cumple", "No Aplica"],
            datasets: [
              {
                label: "Objetivos",
                data: [
                  m.countTotal,
                  m.countParcial,
                  m.countNoCumple,
                  m.countNA,
                ],
                backgroundColor: ["#10b981", "#f59e0b", "#ef4444", "#64748b"],
                borderRadius: 8,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: {
                beginAtZero: true,
                ticks: { stepSize: 1, color: textColor },
                grid: { color: gridColor },
              },
              x: { ticks: { color: textColor }, grid: { display: false } },
            },
            plugins: { legend: { display: false } },
          },
        });
      }
    }
  } catch (err) {
    console.error(err);
  }
}

function syncDictamenFields() {
  const checked = document.querySelector(
    'input[name="dictamen-opinion"]:checked',
  );
  if (checked) state.dictamen.opinion = checked.value;
  state.dictamen.conclusion = document
    .getElementById("dictamen-conclusion")
    .value.trim();
  persistState(false);
}

function objectiveEvidenceReport(obj, d) {
  const lines = [],
    points = objectivePractices(obj, d);
  if (d.evidence) lines.push("Evidencia: " + d.evidence);
  if (Array.isArray(d.evidenceFiles) && d.evidenceFiles.length)
    d.evidenceFiles.forEach((file) => lines.push("Archivo: " + file.name));
  else if (d.fileName) lines.push("Archivo: " + d.fileName);
  (d.evidenceLinks || []).forEach((link) =>
    lines.push("Enlace: " + link.label + " · " + link.url),
  );
  if (d.interviewName || d.interviewRole)
    lines.push(
      "Entrevista: " +
        (d.interviewName || "") +
        " · " +
        (d.interviewRole || ""),
    );
  if (d.finding) lines.push("Hallazgo: " + d.finding);
  if (d.recommendation) lines.push("Recomendación: " + d.recommendation);
  points.forEach((point, i) => {
    const rating = (d.criteriaChecks || [])[i];
    if (rating) {
      let line =
        (i >= obj.practices.length ? "Punto adicional · " : "") +
        point +
        ": " +
        (rating === "N/A" ? "No aplica" : rating);
      if (rating === "N/A")
        line +=
          " · " +
          ((d.criteriaReasons || [])[i] || "Sin justificación registrada");
      lines.push(line);
    }
  });
  if (d.compliance === "No Aplica Justificado" && d.globalReason)
    lines.push("Objetivo no aplica: " + d.globalReason);
  return lines.join("\n") || "Sin referencia registrada";
}
function objectiveActionReport(d) {
  const lines = [];
  if (d.actionPlan) lines.push("Acción: " + d.actionPlan);
  if (d.priority) lines.push("Prioridad: " + d.priority);
  if (d.rootCause) lines.push("Causa raíz: " + d.rootCause);
  if (d.actionOwner || d.actionRole)
    lines.push(
      "Responsable: " + (d.actionOwner || "") + " · " + (d.actionRole || ""),
    );
  if (d.targetDate) lines.push("Fecha objetivo: " + d.targetDate);
  return lines.join("\n") || "Sin acción registrada";
}
// Los dos informes se generan por separado a partir del estado de la auditoría.
function reportValue(value) {
  return value === null || value === undefined || String(value).trim() === ""
    ? "No registrado"
    : String(value).trim();
}
function reportDate(value) {
  if (!value) return "No registrada";
  const parts = String(value).split("-");
  return parts.length === 3
    ? `${parts[2]}/${parts[1]}/${parts[0]}`
    : String(value);
}
function reportDocument(title, subtitle) {
  if (!window.jspdf || typeof window.jspdf.jsPDF !== "function")
    throw new Error("No se cargó la biblioteca de PDF.");
  const doc = new window.jspdf.jsPDF();
  if (typeof doc.autoTable !== "function")
    throw new Error("No se cargó la biblioteca de tablas PDF.");
  doc.setFillColor(22, 34, 72);
  doc.rect(0, 0, 210, 38, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(title, 14, 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(subtitle, 14, 25);
  doc.setTextColor(25, 38, 62);
  return { doc, y: 45 };
}
function reportSection(report, title, head, body, columnStyles) {
  const doc = report.doc;
  if (report.y > 230) {
    doc.addPage();
    report.y = 20;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(35, 48, 94);
  doc.text(title, 14, report.y);
  const config = {
    startY: report.y + 4,
    margin: { top: 18, right: 14, bottom: 19, left: 14 },
    theme: "striped",
    headStyles: { fillColor: [70, 63, 170], textColor: 255, fontStyle: "bold" },
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2.5,
      overflow: "linebreak",
      textColor: [31, 42, 61],
    },
    alternateRowStyles: { fillColor: [245, 247, 252] },
    body: body.length ? body : [["Sin información registrada"]],
    rowPageBreak: "auto",
  };
  if (head) config.head = [head];
  if (columnStyles) config.columnStyles = columnStyles;
  doc.autoTable(config);
  report.y = doc.lastAutoTable.finalY + 10;
}
function reportSigners() {
  const e = state.entity,
    list = [],
    seen = new Map();
  const add = (name, role) => {
    const trimmed = String(name || "").trim();
    if (!trimmed) return;
    const key = trimmed.toLocaleLowerCase();
    if (seen.has(key)) {
      const previous = list[seen.get(key)];
      if (!previous.role.includes(role)) previous.role += " / " + role;
      return;
    }
    seen.set(key, list.length);
    list.push({ name: trimmed, role });
  };
  const internal = e.modalidad === "Auditoría Interna";
  const external = e.modalidad === "Auditoría Externa";
  if (internal) add(e.intLider, "Auditor líder interno");
  if (external) add(e.extLider, "Auditor líder externo");
  if (!list.length) add("Auditor responsable", "Auditoría");
  add(
    e.gerente || "Representante de la entidad",
    e.cargo || "Representante de la entidad auditada",
  );
  if (internal)
    (e.intMembers || []).forEach((name) =>
      add(name, "Integrante del equipo auditor interno"),
    );
  if (external)
    (e.extMembers || []).forEach((name) =>
      add(name, "Integrante del equipo auditor externo"),
    );
  return list;
}
function reportFinish(report, filename) {
  const doc = report.doc,
    signers = reportSigners();
  doc.addPage();
  let y = 22;
  const heading = (continuation) => {
    doc.setTextColor(35, 48, 94);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(
      continuation ? "Firmas (continuación)" : "Firmas de la auditoría",
      14,
      y,
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(85, 97, 116);
    doc.text(
      "Espacios para la firma de las personas registradas en los datos iniciales.",
      14,
      y + 7,
    );
    y += 18;
  };
  heading(false);
  for (let i = 0; i < signers.length; i += 2) {
    const row = signers.slice(i, i + 2).map((person) => ({
      ...person,
      nameLines: doc.splitTextToSize(person.name, 80),
      roleLines: doc.splitTextToSize(person.role, 80),
    }));
    const rowHeight = Math.max(
      48,
      ...row.map(
        (person) =>
          29 + 4 * (person.nameLines.length + person.roleLines.length),
      ),
    );
    if (y + rowHeight > 275) {
      doc.addPage();
      y = 22;
      heading(true);
    }
    row.forEach((person, col) => {
      const x = col ? 112 : 15;
      doc.setDrawColor(121, 135, 157);
      doc.line(x, y + 18, x + 80, y + 18);
      doc.setTextColor(27, 39, 62);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(person.nameLines, x, y + 23);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(85, 97, 116);
      doc.text(person.roleLines, x, y + 23 + person.nameLines.length * 4);
    });
    y += rowHeight;
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(220, 226, 236);
    doc.line(14, 283, 196, 283);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(105, 117, 135);
    doc.text("COBIT 2019 · Auditoría de TI", 14, 289);
    doc.text(`Página ${i} de ${pages}`, 196, 289, { align: "right" });
  }
  doc.save(filename);
}
function reportSafeFilename(value) {
  return String(value || "auditoria")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 40);
}
function reportDomainRows(metrics) {
  return metrics.domStats.map((d) => {
    const domain = COBIT_DOMAINS.find((item) => item.code === d.code);
    const applicable =
      domain &&
      domain.objectives.some((obj) => {
        const entry = state.objectivesData[obj.id];
        return (
          entry &&
          entry.completed &&
          entry.compliance !== "No Aplica Justificado"
        );
      });
    return [
      d.title,
      `${d.done} / ${d.total}`,
      applicable ? `${d.avgCap.toFixed(2)} / 5` : "No disponible",
      applicable ? `${d.avgEff}%` : "No disponible",
    ];
  });
}
function reportSimulationNotice(report) {}
function reportGeneralIdentification(report, entity, schedule) {
  reportSection(
    report,
    "1. Datos principales",
    null,
    [
      [
        "Entidad",
        reportValue(entity.nombre),
        "Identificación",
        reportValue(entity.ruc),
      ],
      [
        "Área auditada",
        reportValue(entity.area),
        "Modalidad",
        reportValue(entity.modalidad),
      ],
      [
        "Tamaño",
        reportValue(entity.tamano),
        "Objetivos en alcance",
        String(FLAT_40_OBJECTIVES.length),
      ],
      [
        "Período",
        `${reportDate(schedule.globalStart)} al ${reportDate(schedule.globalEnd)}`,
        "Responsable",
        reportValue(entity.gerente),
      ],
      [
        "Alcance",
        reportValue(entity.alcance),
        "Cargo",
        reportValue(entity.cargo),
      ],
    ],
    {
      0: { cellWidth: 31, fontStyle: "bold" },
      1: { cellWidth: 60 },
      2: { cellWidth: 31, fontStyle: "bold" },
      3: { cellWidth: 60 },
    },
  );
}
function reportSummaryMetrics(report, metrics, sectionNumber) {
  reportSection(
    report,
    `${sectionNumber}. Resultados principales`,
    ["Indicador", "Resultado"],
    [
      [
        "Objetivos completados",
        `${metrics.totalDone} de ${FLAT_40_OBJECTIVES.length}`,
      ],
      [
        "Cumple / Parcial / No cumple / No aplica / Pendiente",
        `${metrics.countTotal} / ${metrics.countParcial} / ${metrics.countNoCumple} / ${metrics.countNA} / ${FLAT_40_OBJECTIVES.length - metrics.totalDone}`,
      ],
      [
        "Capacidad promedio de objetivos aplicables",
        metrics.totalApplicable ? `${metrics.avgCap} / 5` : "No disponible",
      ],
      [
        "Efectividad promedio de objetivos aplicables",
        metrics.totalApplicable ? `${metrics.avgEff}%` : "No disponible",
      ],
      [
        "Criterio de cálculo",
        "Los promedios incluyen únicamente objetivos completados y aplicables; se excluyen pendientes y no aplica.",
      ],
    ],
    { 0: { cellWidth: 82, fontStyle: "bold" } },
  );
}
function reportDictamen(report, number) {
  reportSection(
    report,
    `${number}. Dictamen y conclusión`,
    null,
    [
      ["Dictamen", reportValue(state.dictamen.opinion)],
      ["Conclusión", reportValue(state.dictamen.conclusion)],
    ],
    { 0: { cellWidth: 35, fontStyle: "bold" } },
  );
}
window.exportPdfGeneral = function () {
  try {
    syncDictamenFields();
    const e = state.entity,
      sch = state.schedule,
      m = computeDomainAndGlobalMetrics();
    const report = reportDocument(
      "INFORME GENERAL DE AUDITORÍA",
      "COBIT 2019 · Resumen ejecutivo",
    );
    reportSimulationNotice(report);
    reportGeneralIdentification(report, e, sch);
    const phaseSummary = (sch.phases || []).map((phase, index) => {
      const activities = (sch.activities || []).filter(
        (a) => Number(a.phaseIdx) === index,
      );
      const done = activities.filter((a) => a.status === "Completado").length;
      return [
        `${reportValue(phase.code)} · ${reportValue(phase.name)}`,
        `${reportDate(phase.start)} - ${reportDate(phase.end)}`,
        `${done} de ${activities.length} completadas`,
      ];
    });
    reportSection(
      report,
      "2. Resumen de las etapas",
      ["Etapa", "Período", "Actividades"],
      phaseSummary,
      { 0: { cellWidth: 78 }, 1: { cellWidth: 53 }, 2: { cellWidth: 51 } },
    );
    reportSummaryMetrics(report, m, "3");
    reportSection(
      report,
      "4. Resultados por dominio",
      ["Dominio", "Completados", "Capacidad media", "Efectividad media"],
      reportDomainRows(m),
    );
    reportDictamen(report, "5");
    reportFinish(
      report,
      `Informe_general_COBIT2019_${reportSafeFilename(e.ruc)}.pdf`,
    );
    toast("Informe general descargado.", "success");
  } catch (err) {
    console.error(err);
    toast(err.message || "No se pudo generar el informe general.", "error");
  }
};
function reportFullEntity(report, e, sch) {
  const valueRows = [
    ["Entidad", reportValue(e.nombre)],
    ["Identificación / RUC", reportValue(e.ruc)],
    ["Tipo de entidad", reportValue(e.tipo)],
    ["Sector", reportValue(e.sector)],
    ["Lugar de auditoría", reportValue(e.lugar)],
    ["Tamaño de la organización", reportValue(e.tamano)],
    ["Objetivos en alcance", String(FLAT_40_OBJECTIVES.length)],
    ["Área auditada", reportValue(e.area)],
    ["Otra área especificada", reportValue(e.otraArea)],
    ["Encargado de la entidad", reportValue(e.gerente)],
    ["Cargo del encargado", reportValue(e.cargo)],
    ["Correo corporativo", reportValue(e.email)],
    ["Inicio de auditoría", reportDate(sch.globalStart)],
    [
      "Revisión de protección de datos",
      e.privacyReviewed ? "Marcada por el auditor" : "No marcada",
    ],
    ["Fin de auditoría", reportDate(sch.globalEnd)],
    [
      "Días hábiles",
      sch.workingDays == null ? "No registrado" : String(sch.workingDays),
    ],
    ["Alcance de auditoría", reportValue(e.alcance)],
    ["Modalidad", reportValue(e.modalidad)],
  ];
  if (e.registroRuc?.ruc === e.ruc) {
    for (const [label, key] of [
      ["Tipo de contribuyente", "tipo_contribuyente"],
      ["Estado tributario", "estado_contribuyente"],
      ["Régimen tributario", "regimen"],
      ["Nombre comercial", "nombre_comercial"],
      ["Dirección registrada de matriz", "direccion_matriz"],
    ]) {
      if (e.registroRuc[key])
        valueRows.push([label, reportValue(e.registroRuc[key])]);
    }
  }
  reportSection(report, "1. Datos institucionales completos", null, valueRows, {
    0: { cellWidth: 61, fontStyle: "bold" },
    1: { cellWidth: 121 },
  });
  const internal = e.modalidad === "Auditoría Interna";
  const external = e.modalidad === "Auditoría Externa";
  const people = [];
  if (internal) {
    people.push(
      ["Unidad de auditoría interna", reportValue(e.intUnidad)],
      ["Auditor líder interno", reportValue(e.intLider)],
      ["Credencial interna", reportValue(e.intCodigo)],
    );
    people.push([
      "Integrantes internos",
      (e.intMembers || []).filter(Boolean).join("\n") ||
        "Sin integrantes registrados",
    ]);
  }
  if (external) {
    people.push(
      ["Firma auditora externa", reportValue(e.extFirma)],
      ["RUC de la firma", reportValue(e.extRuc)],
      ["Auditor líder externo", reportValue(e.extLider)],
      ["Registro profesional", reportValue(e.extRegistro)],
      ["Contrato u orden", reportValue(e.extContrato)],
      ...(e.condiciones
        ? [["Condiciones del contrato", gestionDescripcion(e.condiciones)]]
        : []),
    );
    people.push([
      "Integrantes externos",
      (e.extMembers || []).filter(Boolean).join("\n") ||
        "Sin integrantes registrados",
    ]);
  }
  people.push([
    "Representante de la entidad",
    `${reportValue(e.gerente)} · ${reportValue(e.cargo)}`,
  ]);
  reportSection(report, "2. Equipo auditor y representante", null, people, {
    0: { cellWidth: 61, fontStyle: "bold" },
    1: { cellWidth: 121 },
  });
  const docs = INITIAL_DOC_DEFS.map((def) => {
    const d = (state.docs || {})[def.key] || {};
    const labels = {
      pending: "Pendiente",
      local: "Referencia local",
      cloud: "En la nube",
      error: "Error",
    };
    const name =
      reportValue(d.name) +
      (/^https?:\/\//i.test(d.url || "") ? `\nEnlace: ${d.url}` : "");
    return [
      def.title,
      labels[d.status] || reportValue(d.status),
      name,
      `${reportValue(d.size)}\n${reportValue(d.date)}`,
    ];
  });
  const acta = state.actaFile || {};
  const actaName =
    reportValue(acta.name) +
    (/^https?:\/\//i.test(acta.url || "") ? `\nEnlace: ${acta.url}` : "");
  docs.push([
    "Acta del cronograma",
    state.actaSigned ? "Archivo subido" : "Pendiente de carga",
    actaName,
    `${reportValue(acta.size)}\n${reportValue(acta.date)}`,
  ]);
  reportSection(
    report,
    "3. Documentos iniciales y acta",
    ["Documento", "Estado", "Archivo registrado", "Tamaño / registro"],
    docs,
    {
      0: { cellWidth: 47 },
      1: { cellWidth: 31 },
      2: { cellWidth: 68 },
      3: { cellWidth: 36 },
    },
  );
  reportSection(report, "Nota sobre los archivos", null, [
    [
      "Este PDF enumera los documentos, archivos adjuntos y enlaces registrados. No incorpora dentro del PDF el contenido de los archivos originales. La carga del acta no verifica por sí sola la autenticidad de las firmas.",
    ],
  ]);
}
function reportFullSchedule(report, sch) {
  const rows = [];
  (sch.phases || []).forEach((phase, index) => {
    const activities = (sch.activities || []).filter(
      (a) => Number(a.phaseIdx) === index,
    );
    const title = `${reportValue(phase.code)} · ${reportValue(phase.name)}`;
    const period = `${reportDate(phase.start)} - ${reportDate(phase.end)}`;
    if (!activities.length)
      rows.push([
        title,
        period,
        "Sin actividades registradas",
        "No registrado",
      ]);
    activities.forEach((act, i) => {
      const details = [
        `${reportValue(act.name)}`,
        `Inicio: ${reportDate(act.start)} · Fin: ${reportDate(act.end)}`,
        `Prioridad: ${reportValue(act.priority)}`,
      ];
      if (act.description || act.descripcion)
        details.push(`Descripción: ${act.description || act.descripcion}`);
      if (act.responsible || act.responsable)
        details.push(`Responsable: ${act.responsible || act.responsable}`);
      rows.push([
        i ? "" : title,
        i ? "" : period,
        details.join("\n"),
        reportValue(act.status),
      ]);
    });
  });
  (sch.activities || [])
    .filter(
      (act) =>
        !Number.isInteger(Number(act.phaseIdx)) ||
        !sch.phases[Number(act.phaseIdx)],
    )
    .forEach((act) => {
      rows.push([
        "Sin fase válida",
        "No registrado",
        `${reportValue(act.name)}\nInicio: ${reportDate(act.start)} · Fin: ${reportDate(act.end)}\nPrioridad: ${reportValue(act.priority)}`,
        reportValue(act.status),
      ]);
    });
  reportSection(
    report,
    "4. Cronograma detallado",
    ["Fase", "Período de fase", "Actividad y datos registrados", "Estado"],
    rows,
    {
      0: { cellWidth: 43 },
      1: { cellWidth: 31 },
      2: { cellWidth: 82 },
      3: { cellWidth: 26 },
    },
  );
}
function reportObjectiveDetail(report, meta, index) {
  const d = state.objectivesData[meta.id];
  const hasData = !!d;
  const data = d || {};
  const na = data.compliance === "No Aplica Justificado";
  const mode =
    data.statusMode === "auto"
      ? "Automática · sugerencia de la ficha"
      : data.statusMode === "manual"
        ? "Manual · criterio del auditor"
        : "No registrado";
  const result =
    hasData && data.compliance
      ? objectiveStatusLabel(data.compliance)
      : "Pendiente de valoración";
  const capability =
    data.capability === "" || data.capability == null
      ? na
        ? "No aplica"
        : "No registrado"
      : `Nivel ${data.capability} / 5${na ? " (dato conservado; no aplica)" : ""}`;
  const effectiveness =
    data.effectiveness === "" || data.effectiveness == null
      ? na
        ? "No aplica"
        : "No registrado"
      : `${data.effectiveness}%${na ? " (dato conservado; no aplica)" : ""}`;
  const metadata = [
    ["Objetivo", `${meta.id} · ${meta.name}`],
    ["Dominio", reportValue(meta.domainTitle)],
    [
      "Cédula / plantilla",
      `${reportValue(meta.templateCode)} · ${reportValue(meta.templateTitle)}`,
    ],
    ["Principio", reportValue(meta.principle)],
    ["Propósito", reportValue(meta.purpose)],
    ["Documentos sugeridos", reportValue(meta.expectedArtifacts)],
    [
      "Situación de la ficha",
      !hasData
        ? "Sin iniciar"
        : data.completed
          ? "Completada"
          : "En borrador / pendiente",
    ],
    ["Forma de asignación", mode],
    ["Resultado global", result],
    ["Justificación global de no aplica", reportValue(data.globalReason)],
    ["Capacidad", capability],
    ["Efectividad", effectiveness],
    ["Indicador", reportValue(meta.metricLabel)],
    ["Valor del indicador", reportValue(data.metricValue)],
    ["Persona entrevistada", reportValue(data.interviewName)],
    ["Cargo de la persona entrevistada", reportValue(data.interviewRole)],
  ];
  reportSection(report, `7.${index + 1} Ficha ${meta.id}`, null, metadata, {
    0: { cellWidth: 58, fontStyle: "bold" },
    1: { cellWidth: 124 },
  });
  const points = objectivePractices(meta, data).map((point, i) => {
    const rating = (data.criteriaChecks || [])[i];
    const reason = (data.criteriaReasons || [])[i];
    const description = `${i >= meta.practices.length ? "Punto adicional · " : ""}${point}`;
    const status = rating === "N/A" ? "No aplica" : rating || "Pendiente";
    return [
      description,
      reason ? `${status}\nJustificación: ${reason}` : status,
    ];
  });
  reportSection(
    report,
    `${meta.id} · Puntos de verificación`,
    ["Punto", "Valoración y justificación"],
    points,
    { 0: { cellWidth: 105 }, 1: { cellWidth: 77 } },
  );
  const attachments = (data.evidenceFiles || []).map((file, i) => {
    const parts = [`${i + 1}. ${reportValue(file.name)}`];
    if (file.size != null && file.size !== "")
      parts.push(`Tamaño: ${file.size} bytes`);
    if (file.local) parts.push("Registrado en el navegador");
    if (/^https?:\/\//i.test(file.url || "")) parts.push(`Enlace: ${file.url}`);
    if (!file.local && !/^https?:\/\//i.test(file.url || ""))
      parts.push("Sin copia accesible registrada");
    return parts.join(" · ");
  });
  if (!attachments.length && data.fileName)
    attachments.push(
      `Referencia anterior: ${data.fileName}${/^https?:\/\//i.test(data.fileUrl || "") ? ` · Enlace: ${data.fileUrl}` : ""}`,
    );
  const links = (data.evidenceLinks || []).map(
    (link, i) =>
      `${i + 1}. ${reportValue(link.label)}: ${reportValue(link.url)}`,
  );
  const detailRows = [
    ["Evidencia revisada / referencia", reportValue(data.evidence)],
    [
      "Archivos adjuntos registrados",
      attachments.length ? attachments.join("\n") : "Sin archivos registrados",
    ],
    [
      "Enlaces de evidencia",
      links.length ? links.join("\n") : "Sin enlaces registrados",
    ],
    ["Hallazgo o comentario", reportValue(data.finding)],
    ["Recomendación", reportValue(data.recommendation)],
    ["Prioridad", reportValue(data.priority)],
    ["Causa raíz", reportValue(data.rootCause)],
    ["Acción correctiva o de mejora", reportValue(data.actionPlan)],
    ["Responsable de la acción", reportValue(data.actionOwner)],
    ["Cargo del responsable", reportValue(data.actionRole)],
    ["Fecha objetivo", reportDate(data.targetDate)],
  ];
  reportSection(
    report,
    `${meta.id} · Evidencias y plan de acción`,
    null,
    detailRows,
    { 0: { cellWidth: 58, fontStyle: "bold" }, 1: { cellWidth: 124 } },
  );
}
function reportHistory(report) {
  const entries = Array.isArray(state.auditHistory) ? state.auditHistory : [];
  const display = (value) =>
    value === null || value === undefined || value === ""
      ? "(vacío)"
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
  const rows = entries.map((entry) => {
    const date = new Date(entry.date);
    const readable = Number.isNaN(date.getTime())
      ? reportValue(entry.date)
      : date.toLocaleString("es-EC");
    return [
      `${readable}\n${reportValue(entry.actor)}`,
      auditFieldLabel(entry.field || "Cambio"),
      `Antes: ${display(entry.before)}\nDespués: ${display(entry.after)}${entry.reason ? `\nMotivo: ${entry.reason}` : ""}`,
    ];
  });
  reportSection(
    report,
    "9. Historial de cambios guardados",
    ["Fecha / usuario", "Campo", "Valores y motivo"],
    rows,
    { 0: { cellWidth: 38 }, 1: { cellWidth: 48 }, 2: { cellWidth: 96 } },
  );
  const legacy = Array.isArray(state.schedule.changelog)
    ? state.schedule.changelog
    : [];
  if (legacy.length)
    reportSection(
      report,
      "10. Registros anteriores del cronograma",
      ["Fecha", "Elemento", "Detalle"],
      legacy.map((entry) => [
        reportValue(entry.date),
        reportValue(entry.item),
        reportValue(entry.detail),
      ]),
      { 0: { cellWidth: 38 }, 1: { cellWidth: 48 }, 2: { cellWidth: 96 } },
    );
}
window.exportPdfConsolidated = async function () {
  try {
    syncDictamenFields();
    const e = state.entity,
      sch = state.schedule,
      m = computeDomainAndGlobalMetrics();
    const report = reportDocument(
      "INFORME CONSOLIDADO DE AUDITORÍA",
      "COBIT 2019 · Datos completos y desglosados",
    );
    reportSimulationNotice(report);
    reportFullEntity(report, e, sch);
    reportFullSchedule(report, sch);
    reportSummaryMetrics(report, m, "5");
    reportSection(
      report,
      "6. Resultados por dominio",
      ["Dominio", "Completados", "Capacidad media", "Efectividad media"],
      reportDomainRows(m),
    );
    FLAT_40_OBJECTIVES.forEach((meta, index) =>
      reportObjectiveDetail(report, meta, index),
    );
    reportDictamen(report, "8");
    reportHistory(report);
    reportFinish(
      report,
      `Informe_consolidado_COBIT2019_${reportSafeFilename(e.ruc)}.pdf`,
    );
    if (currentAudit?.estado === "En progreso") {
      if (!(await rbFlushSave())) return;
      try {
        await planRPC("plan_informe", { p_auditoria: currentAudit.id });
      } catch (e) {
        toast("PDF preliminar. " + e.message, "warning");
        return;
      }
    }
    toast("Informe consolidado descargado.", "success");
  } catch (err) {
    console.error(err);
    toast(err.message || "No se pudo generar el informe consolidado.", "error");
  }
};

// -----------------------------------------------------------------------
// TEMA, CONEXIÓN SUPABASE, MODALES, TOUR Y UTILIDADES GLOBALES
// -----------------------------------------------------------------------
