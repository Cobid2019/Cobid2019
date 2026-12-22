"use strict";
async function rbRenderUsers() {
  const seq = rbPageSeq;
  const linked = await planRPC("plan_identidad", {
    p_id: null,
    p_ci: null,
    p_auditoria: null,
  });
  if (seq !== rbPageSeq) return;
  rbEl("rb-content").innerHTML = rbView("users", {
    indicadores: rbStats([
      ["Administradores", rbPeople.filter((p) => p.rol === "admin").length],
      ["Auditores", rbPeople.filter((p) => p.rol === "auditor").length],
      ["Ayudantes", rbPeople.filter((p) => p.rol === "ayudante").length],
    ]),
    perfiles: rbPeople
      .map(
        (p) =>
          '<form class="rb-card" data-form="profile" data-id="' +
          rbEscape(p.id) +
          '"><div class="rb-grid"><label class="rb-label">Nombre<input name="nombre" required value="' +
          rbEscape(p.nombre) +
          '"></label><label class="rb-label">Rol<select name="rol">' +
          ["admin", "auditor", "ayudante"]
            .map(
              (r) =>
                '<option value="' +
                r +
                '" ' +
                (p.rol === r ? "selected" : "") +
                ">" +
                rbRoleName(r) +
                "</option>",
            )
            .join("") +
          '</select></label><label class="rb-label">Estado<select name="activo"><option value="true" ' +
          (p.activo ? "selected" : "") +
          '>Activo</option><option value="false" ' +
          (!p.activo ? "selected" : "") +
          '>Inactivo</option></select></label><button class="rb-btn" type="submit">Guardar perfil</button></div></form>' +
          planLinkForm(p, linked[p.id]),
      )
      .join(""),
  });
}
function rbRenderRegister() {
  rbEl("rb-content").innerHTML = rbView("newuser", {});
  rbEl("alta-ci").innerHTML = planFields(true);
}
function rbRenderAccount() {
  rbEl("rb-content").innerHTML = rbView("account", {
    nombre: rbEscape(authSession.displayName),
    rol: rbEscape(rbRoleName(authSession.role)),
    correo: rbEscape(authSession.user),
  });
}
function rbCheckPassword(form) {
  const password = form.elements.password.value;
  if (password !== form.elements.confirmation.value)
    throw new Error("Las contraseñas no coinciden.");
  if (password.length < 12 || new TextEncoder().encode(password).length > 72)
    throw new Error("Usa al menos 12 caracteres y máximo 72 bytes UTF-8.");
  return password;
}
async function rbRegisterUser(form) {
  if (authSession.role !== "admin")
    throw new Error("Solo un administrador activo puede registrar usuarios.");
  const nombre = form.elements.nombre.value.trim(),
    email = form.elements.email.value.trim(),
    rol = form.elements.rol.value,
    password = rbCheckPassword(form);
  if (!["auditor", "ayudante"].includes(rol))
    throw new Error("Selecciona Auditor o Ayudante.");
  const { data, error } = await rbClient.functions.invoke(
    window.COBIT_CONFIG?.registrarUsuarioFuncion || "bright-endpoint",
    { body: { nombre, email, rol, password, ...planCI(form) } },
  );
  if (error) {
    let msg = "";
    try {
      msg = (await error.context.json())?.error || "";
    } catch {}
    throw new Error(
      msg ||
        "No fue posible confirmar el registro. Comprueba que la ruta de la función configurada en config.js esté desplegada y revisa los usuarios antes de volver a intentar.",
    );
  }
  if (!data?.usuario?.id)
    throw new Error(
      "No se pudo confirmar la creación. Revisa Gestión de usuarios antes de reintentar.",
    );
  form.reset();
  await rbShowDashboard("users");
  toast("Usuario registrado correctamente.", "success");
}
async function rbChangePassword(form) {
  const password = rbCheckPassword(form),
    current = form.elements.current.value;
  if (password === current)
    throw new Error("La nueva contraseña debe ser distinta de la actual.");
  // Verificar la contraseña actual y obtener una sesión reciente.
  const { data, error } = await rbClient.auth.signInWithPassword({
    email: authSession.user,
    password: current,
  });
  if (error || data?.user?.id !== authSession.userId)
    throw new Error("No se pudo verificar la contraseña actual.");
  await rbQuery(rbClient.auth.updateUser({ password }));
  form.reset();
  toast("Contraseña actualizada correctamente.", "success");
}
async function rbRenderHistory() {
  const entries = await rbQuery(
    rbClient
      .from("historial")
      .select("*")
      .order("fecha", { ascending: false })
      .limit(200),
  );
  rbEl("rb-content").innerHTML = rbView("history", {
    registros: entries
      .map(
        (e) =>
          "<tr><td>" +
          rbEscape(new Date(e.fecha).toLocaleString("es-EC")) +
          "</td><td>" +
          rbEscape(rbNames(e.usuario_id)) +
          "</td><td>" +
          rbEscape(rbAuditName(e.auditoria_id) || e.auditoria_id) +
          "</td><td>" +
          rbEscape(e.tabla_afectada) +
          "</td><td>" +
          rbEscape(
            {
              INSERT: "Creación",
              UPDATE: "Actualización",
              DELETE: "Eliminación",
            }[e.accion] || e.accion,
          ) +
          "</td><td>" +
          rbEscape(
            [e.estado_anterior, e.estado_nuevo].filter(Boolean).join(" → "),
          ) +
          "</td></tr>",
      )
      .join(""),
    vacio: entries.length
      ? ""
      : '<p class="rb-empty">Sin registros todavía.</p>',
  });
}
