"use strict";
window.generateActaCronogramaPdf = function () {
  try {
    if (!window.jspdf) {
      toast("Librería PDF cargando, intente en un segundo.", "warning");
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const e = state.entity;

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 34, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("ACTA DE APROBACIÓN Y CRONOGRAMA DE AUDITORÍA TI", 14, 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
      `Marco Normativo COBIT® 2019 | Entidad: ${e.nombre} (RUC: ${e.ruc})`,
      14,
      22,
    );
    doc.text(`Área Auditada: ${e.area} | Modalidad: ${e.modalidad}`, 14, 28);

    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("1. DATOS GENERALES Y EQUIPO AUDITOR", 14, 43);

    doc.autoTable({
      startY: 46,
      theme: "grid",
      styles: { fontSize: 8, cellPadding: 2.3 },
      body: [
        ["Razón Social:", e.nombre, "RUC:", e.ruc],
        ["Tipo Entidad:", e.tipo, "Área Auditada:", e.area],
        [
          "Encargado / Gerente:",
          `${e.gerente} (${e.cargo})`,
          "Correo:",
          e.email,
        ],
        [
          "Período Global:",
          `${state.schedule.globalStart} al ${state.schedule.globalEnd}`,
          "Días Hábiles:",
          `${state.schedule.workingDays} días laborables`,
        ],
        [
          "Auditor Líder Interno:",
          e.intLider || "N/A",
          "Auditor Líder Externo:",
          e.extLider || "N/A",
        ],
      ],
    });

    let y = doc.lastAutoTable.finalY + 9;
    doc.setFont("helvetica", "bold");
    doc.text("2. CRONOGRAMA DE FASES COBIT® 2019", 14, y);
    doc.autoTable({
      startY: y + 3,
      theme: "striped",
      styles: { fontSize: 8, cellPadding: 2.3 },
      headStyles: { fillColor: [79, 70, 229] },
      head: [
        ["Fase", "Descripción", "Fecha Inicio", "Fecha Fin", "Días Hábiles"],
      ],
      body: state.schedule.phases.map((p) => [
        p.code,
        p.name,
        p.start,
        p.end,
        getBusinessDaysList(p.start, p.end).length,
      ]),
    });

    y = doc.lastAutoTable.finalY + 14;
    if (y > 235) {
      doc.addPage();
      y = 25;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(
      "En señal de conformidad con el alcance y cronograma establecidos, suscriben las partes:",
      14,
      y,
    );

    const sigY = y + 26;
    doc.line(20, sigY, 92, sigY);
    doc.line(118, sigY, 190, sigY);
    doc.setFont("helvetica", "bold");
    doc.text(e.extLider || e.intLider || "Auditor Líder", 56, sigY + 5, {
      align: "center",
    });
    doc.text(e.gerente, 154, sigY + 5, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.text("AUDITOR LÍDER", 56, sigY + 10, { align: "center" });
    doc.text(`${e.cargo.toUpperCase()} - ÁREA AUDITADA`, 154, sigY + 10, {
      align: "center",
    });

    doc.save(`Acta_Cronograma_COBIT2019_${e.ruc}.pdf`);
    toast(
      "Acta y Cronograma PDF descargados. Súbalo firmado para habilitar EDM01.",
      "success",
    );
  } catch (err) {
    console.error(err);
    toast("No se pudo generar el PDF del acta.", "error");
  }
};

// -----------------------------------------------------------------------
// PDF CON DIAGRAMA DE GANTT VECTORIAL + TABLERO SCRUM DE FASES Y TAREAS
// -----------------------------------------------------------------------
window.generateActaCronogramaPdf = function () {
  try {
    if (!state.scheduleValidated) {
      toast("Primero presione el botón VALIDAR INFORMACIÓN.", "error");
      return;
    }
    if (!window.jspdf) {
      toast(
        "La librería PDF no está disponible. Compruebe su conexión e inténtelo de nuevo.",
        "warning",
      );
      return;
    }
    const { jsPDF } = window.jspdf,
      doc = new jsPDF(),
      e = state.entity,
      sch = state.schedule;
    if (typeof doc.autoTable !== "function") {
      toast("No se cargó la librería de tablas PDF.", "error");
      return;
    }
    const navy = [19, 38, 69],
      blue = [48, 72, 139],
      ink = [30, 41, 59],
      muted = [93, 109, 130],
      pale = [239, 244, 251],
      border = [220, 229, 240];
    const palette = [
      [79, 70, 229],
      [2, 132, 199],
      [5, 150, 105],
      [217, 119, 6],
      [147, 51, 234],
      [225, 29, 72],
    ];
    const pageW = doc.internal.pageSize.getWidth(),
      pageH = doc.internal.pageSize.getHeight(),
      margin = 14;
    const text = (v) => String(v == null ? "" : v),
      date = (v) =>
        /^\d{4}-\d{2}-\d{2}$/.test(v || "")
          ? v.split("-").reverse().join("/")
          : v || "—";
    function title(n, label, y) {
      doc.setFillColor(79, 70, 229);
      doc.roundedRect(margin, y - 4, 7, 7, 1.7, 1.7, "F");
      doc.setTextColor(255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text(String(n), margin + 3.5, y + 0.7, { align: "center" });
      doc.setTextColor(...navy);
      doc.setFontSize(10);
      doc.text(label, margin + 10, y + 0.5);
      return y + 5;
    }
    function pageBreak(y, needed) {
      if (y + needed > pageH - 19) {
        doc.addPage();
        return 21;
      }
      return y;
    }
    const base = {
      theme: "grid",
      margin: { left: margin, right: margin, top: 19, bottom: 19 },
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 2.5,
        textColor: ink,
        lineColor: border,
        lineWidth: 0.15,
        overflow: "linebreak",
        valign: "middle",
      },
      headStyles: {
        fillColor: navy,
        textColor: 255,
        fontStyle: "bold",
        fontSize: 7.6,
      },
      alternateRowStyles: { fillColor: [247, 249, 253] },
    };
    doc.setFillColor(...navy);
    doc.rect(0, 0, pageW, 36, "F");
    doc.setFillColor(99, 102, 241);
    doc.rect(0, 35, pageW, 1, "F");
    doc.setTextColor(194, 211, 247);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("COBIT 2019  /  AUDITORÍA DE TI", margin, 10);
    doc.setTextColor(255);
    doc.setFontSize(14);
    doc.text("Acta de aprobación del cronograma", margin, 19);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Fases, diagrama de Gantt y seguimiento Scrum", margin, 26);
    const intTeam = (e.intMembers || []).filter(Boolean).join(", ") || "N/A",
      extTeam = (e.extMembers || []).filter(Boolean).join(", ") || "N/A";
    let y = 45;
    y = title(1, "DATOS GENERALES Y EQUIPO AUDITOR", y);
    doc.autoTable({
      ...base,
      startY: y,
      body: [
        ["Razón social", text(e.nombre), "RUC", text(e.ruc)],
        ["Tipo de entidad", text(e.tipo), "Área auditada", text(e.area)],
        [
          "Encargado / gerente",
          `${e.gerente || ""} (${e.cargo || ""})`,
          "Correo",
          text(e.email),
        ],
        [
          "Período global",
          `${date(sch.globalStart)} al ${date(sch.globalEnd)}`,
          "Días hábiles",
          `${sch.workingDays} días laborables`,
        ],
        ["Líder interno", e.intLider || "N/A", "Integrantes internos", intTeam],
        ["Líder externo", e.extLider || "N/A", "Integrantes externos", extTeam],
        ["Marco", "COBIT 2019", "Modalidad", text(e.modalidad)],
      ],
      columnStyles: {
        0: { fontStyle: "bold", textColor: muted, cellWidth: 32 },
        1: { cellWidth: 59 },
        2: { fontStyle: "bold", textColor: muted, cellWidth: 34 },
        3: { cellWidth: 57 },
      },
    });
    y = pageBreak(doc.lastAutoTable.finalY + 12, 22);
    y = title(2, "FASES DEFINIDAS DE AUDITORÍA", y);
    doc.autoTable({
      ...base,
      startY: y,
      head: [["Fase", "Nombre de la fase", "Inicio", "Fin", "Días hábiles"]],
      body: sch.phases.map((p, i) => [
        `FASE ${i + 1}`,
        p.name,
        date(p.start),
        date(p.end),
        String(getBusinessDaysList(p.start, p.end).length),
      ]),
      columnStyles: {
        0: { cellWidth: 19, fontStyle: "bold" },
        1: { cellWidth: 85 },
        2: { cellWidth: 23 },
        3: { cellWidth: 23 },
        4: { cellWidth: 32, halign: "center" },
      },
    });
    y = pageBreak(doc.lastAutoTable.finalY + 13, 40);
    y = title(3, "DIAGRAMA DE GANTT · DÍAS HÁBILES Y SEMANAS", y);
    const days = getBusinessDaysList(sch.globalStart, sch.globalEnd),
      weekGroups = calendarWeeks(days),
      weeks = weekGroups.length,
      perPage = 8;
    const ganttRows = [];
    sch.phases.forEach((p, i) => {
      ganttRows.push({
        label: `FASE ${i + 1}: ${p.name}`,
        start: p.start,
        end: p.end,
        phase: i,
        isPhase: true,
      });
      sch.activities
        .filter((a) => Number(a.phaseIdx) === i)
        .forEach((a) =>
          ganttRows.push({
            label: `  ${a.name}`,
            start: a.start,
            end: a.end,
            phase: i,
            isPhase: false,
          }),
        );
    });
    for (let offset = 0; offset < weeks; offset += perPage) {
      let count = Math.min(perPage, weeks - offset);
      y = pageBreak(y, 28);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...muted);
      doc.setFontSize(8);
      doc.text(
        `Semanas ${offset + 1} a ${offset + count} · barras por día hábil`,
        margin,
        y + 2,
      );
      y += 5;
      const cols = [{ header: "Fase / actividad", dataKey: "label" }];
      for (let i = 0; i < count; i++)
        cols.push({
          header: `S${offset + i + 1}\n${weekGroups[offset + i].range}`,
          dataKey: `w${i}`,
        });
      const body = ganttRows.map((row) => {
        const obj = { label: row.label };
        for (let i = 0; i < count; i++) obj[`w${i}`] = "";
        return obj;
      });
      doc.autoTable({
        ...base,
        startY: y,
        columns: cols,
        body,
        styles: {
          ...base.styles,
          fontSize: 7.2,
          cellPadding: 2.2,
          minCellHeight: 7,
        },
        columnStyles: { label: { cellWidth: 70 } },
        didParseCell(data) {
          if (
            data.section === "body" &&
            data.column.dataKey === "label" &&
            ganttRows[data.row.index].isPhase
          ) {
            data.cell.styles.fontStyle = "bold";
            data.cell.styles.fillColor = pale;
          }
        },
        didDrawCell(data) {
          if (data.section !== "body" || data.column.dataKey === "label")
            return;
          const row = ganttRows[data.row.index],
            w = Number(String(data.column.dataKey).slice(1)) + offset,
            weekDays = weekGroups[w].days;
          if (!weekDays.length) return;
          const positions = weekDays
            .map((d, i) => (d >= row.start && d <= row.end ? i : -1))
            .filter((i) => i >= 0);
          if (!positions.length) return;
          const x =
              data.cell.x +
              0.8 +
              ((data.cell.width - 1.6) * positions[0]) / weekDays.length,
            width =
              ((data.cell.width - 1.6) *
                (positions[positions.length - 1] - positions[0] + 1)) /
              weekDays.length;
          doc.setFillColor(...palette[row.phase % palette.length]);
          doc.roundedRect(
            x,
            data.cell.y + data.cell.height / 2 - 1.25,
            Math.max(0.7, width),
            2.5,
            0.7,
            0.7,
            "F",
          );
        },
      });
      y = doc.lastAutoTable.finalY + 8;
    }
    y = pageBreak(y + 3, 30);
    y = title(4, "TABLERO SCRUM · ACTIVIDADES Y TAREAS", y);
    const scrum = [];
    sch.phases.forEach((p, i) => {
      const acts = sch.activities.filter((a) => Number(a.phaseIdx) === i);
      if (!acts.length)
        scrum.push([
          `FASE ${i + 1}: ${p.name}`,
          "Sin tareas",
          "-",
          "-",
          "-",
          "-",
        ]);
      else
        acts.forEach((a) =>
          scrum.push([
            `FASE ${i + 1}: ${p.name}`,
            a.name,
            a.status,
            a.priority,
            date(a.start),
            date(a.end),
          ]),
        );
    });
    doc.autoTable({
      ...base,
      startY: y,
      head: [
        [
          "Fase Scrum",
          "Actividad / tarea",
          "Estado",
          "Prioridad",
          "Inicio",
          "Fin",
        ],
      ],
      body: scrum,
      styles: { ...base.styles, fontSize: 7.2, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 48 },
        1: { cellWidth: 45 },
        2: { cellWidth: 25 },
        3: { cellWidth: 20 },
        4: { cellWidth: 22 },
        5: { cellWidth: 22 },
      },
    });
    y = pageBreak(doc.lastAutoTable.finalY + 15, 55);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...ink);
    doc.setFontSize(8.5);
    const consent = doc.splitTextToSize(
      "En señal de conformidad con el alcance, diagrama de Gantt y tablero Scrum establecidos, suscriben las partes:",
      182,
    );
    doc.text(consent, margin, y);
    y += consent.length * 4 + 22;
    doc.setDrawColor(...muted);
    doc.setLineWidth(0.25);
    doc.line(20, y, 92, y);
    doc.line(118, y, 190, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(
      doc.splitTextToSize(e.extLider || e.intLider || "Auditor Líder", 70),
      56,
      y + 5,
      { align: "center" },
    );
    doc.text(doc.splitTextToSize(e.gerente || "", 70), 154, y + 5, {
      align: "center",
    });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text("AUDITOR LÍDER", 56, y + 13, { align: "center" });
    doc.text(
      doc.splitTextToSize(`${text(e.cargo).toUpperCase()} - ÁREA AUDITADA`, 70),
      154,
      y + 13,
      { align: "center" },
    );
    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setDrawColor(...border);
      doc.line(margin, pageH - 13, pageW - margin, pageH - 13);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...muted);
      doc.text(
        "COBIT 2019 · Acta de cronograma de auditoría",
        margin,
        pageH - 8,
      );
      doc.text(`Página ${i} de ${total}`, pageW - margin, pageH - 8, {
        align: "right",
      });
    }
    doc.save(`Acta_Gantt_Scrum_COBIT2019_${e.ruc}.pdf`);
    state.actaPdfDownloaded = true;
    persistState(false);
    updateActaStatusUI();
    toast(
      "PDF con Gantt y Scrum descargado. Botón SUBIR PDF habilitado.",
      "success",
    );
  } catch (err) {
    console.error(err);
    toast("No se pudo generar el PDF del acta.", "error");
  }
};

async function handleActaSignedUpload(file) {
  if (!file) return;
  if (!state.actaPdfDownloaded) {
    toast("Primero valida y descarga el cronograma.", "error");
    return;
  }
  if (
    !/\.(pdf|png|jpe?g)$/i.test(file.name) ||
    !(await isValidObjectiveEvidence(file))
  ) {
    toast("Selecciona un PDF, PNG o JPG válido de hasta 25 MB.", "error");
    return;
  }
  const aid = currentAudit?.id;
  try {
    if (!(await rbFlushSave()) || currentAudit?.id !== aid) return;
    const up = await CloudRepo.uploadFile(
      state.entity.ruc,
      "acta_firmada",
      file,
    );
    if (currentAudit?.id !== aid) return;
    state.actaFile = {
      storageKey: up.path,
      url: up.url,
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB",
      date: new Date().toLocaleString("es-EC"),
    };
    state.actaSigned = true;
    state.openDomains.EDM = true;
    persistState(false);
    if (!(await rbFlushSave())) {
      invalidateScheduleWorkflow();
      persistState(false);
      updateActaStatusUI();
      renderLeftSidebar();
      throw new Error(
        "El acta se cargó pero no se confirmó la aprobación. Valida y carga nuevamente.",
      );
    }
    if (!(await rbPlanApproved(aid))) {
      invalidateScheduleWorkflow();
      persistState(false);
      updateActaStatusUI();
      renderLeftSidebar();
      throw new Error("No se pudo confirmar la aprobación en Supabase.");
    }
    updateActaStatusUI();
    renderLeftSidebar();
    toast("Acta cargada en Supabase.", "success");
  } catch (e) {
    toast(e.message, "error");
  }
}

function updateActaStatusUI() {
  const btnValidate = document.getElementById("btn-validate-schedule");
  const btnDownload = document.getElementById("btn-download-acta-pdf");
  const lblUpload = document.getElementById("lbl-upload-acta-pdf");
  const inpUpload = document.getElementById("input-acta-firmada");
  const btnGo = document.getElementById("btn-go-edm01");
  const box = document.getElementById("acta-status-icon-box");
  const title = document.getElementById("acta-status-title");
  const desc = document.getElementById("acta-status-desc");
  const btnTxt = document.getElementById("acta-upload-btn-text");

  // 1. Validar siempre activo
  if (btnValidate) btnValidate.disabled = false;

  // 2. Descargar PDF solo luego de validar
  if (btnDownload) btnDownload.disabled = !state.scheduleValidated;

  // 3. Subir PDF solo luego de descargar
  if (lblUpload && inpUpload) {
    if (state.actaPdfDownloaded) {
      lblUpload.classList.remove(
        "opacity-45",
        "pointer-events-none",
        "cursor-not-allowed",
      );
      lblUpload.classList.add("cursor-pointer");
      inpUpload.disabled = false;
    } else {
      lblUpload.classList.add(
        "opacity-45",
        "pointer-events-none",
        "cursor-not-allowed",
      );
      lblUpload.classList.remove("cursor-pointer");
      inpUpload.disabled = true;
    }
  }

  // 4. Iniciar Evaluación solo luego de subir el comprobante firmado
  planControls();
  if (btnGo) {
    const waiting = currentAudit?.estado === "Planificada";
    btnGo.style.display = waiting && authSession.role !== "admin" ? "none" : "";
    btnGo.disabled = waiting ? !state.actaSigned : !planExecution();
    btnGo.querySelector("span").textContent = waiting
      ? "4. INICIAR AUDITORÍA"
      : "4. ABRIR EVALUACIÓN";
    btnGo.onclick = () =>
      waiting ? rbEl("plan-stage")?.click() : window.startEvaluation();
  }

  if (state.actaSigned && state.actaFile) {
    if (box)
      box.className =
        "w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0";
    if (title)
      title.textContent = `Paso 4 Listo · Acta subida: ${state.actaFile.name}`;
    if (desc)
      desc.textContent = `Cargada el ${state.actaFile.date}. ${planExecution() ? "Ya puedes continuar con la evaluación." : "El administrador puede iniciar la auditoría para habilitar el seguimiento."}`;
    if (btnTxt) btnTxt.textContent = "3. REEMPLAZAR PDF";
  } else if (state.actaPdfDownloaded) {
    if (box)
      box.className =
        "w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0";
    if (title) title.textContent = "Paso 3: Suba el Acta y Cronograma Firmado";
    if (desc)
      desc.textContent =
        "El PDF fue descargado. Una vez firmado por el encargado, súbalo en el botón 3. SUBIR PDF.";
    if (btnTxt) btnTxt.textContent = "3. SUBIR PDF";
  } else if (state.scheduleValidated) {
    if (box)
      box.className =
        "w-11 h-11 rounded-2xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0";
    if (title)
      title.textContent =
        "Paso 2: Descargue el PDF del Cronograma (Gantt + Scrum)";
    if (desc)
      desc.textContent =
        "La planificación está validada. Presione 2. DESCARGAR PDF para generar el documento oficial.";
    if (btnTxt) btnTxt.textContent = "3. SUBIR PDF";
  } else {
    if (box)
      box.className =
        "w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0";
    if (title)
      title.textContent = "Paso 1: Valide la Información del Cronograma";
    if (desc)
      desc.textContent =
        "Presione 1. VALIDAR INFORMACIÓN para verificar fechas y cobertura semanal antes de descargar el PDF.";
    if (btnTxt) btnTxt.textContent = "3. SUBIR PDF";
  }
}

// -----------------------------------------------------------------------
// SECCIÓN 4: RESULTADOS, MÉTRICAS, GRÁFICOS CHART.JS Y 2 REPORTES PDF
// -----------------------------------------------------------------------
