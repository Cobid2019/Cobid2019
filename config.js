// Configuración PÚBLICA del frontend para tu proyecto de pruebas Supabase.
// Pega únicamente la Project URL y la clave sb_publishable_ de tu propio proyecto.
// No incluyas contraseñas, service_role, sb_secret_ ni cadenas de conexión de PostgreSQL.
window.COBIT_CONFIG = Object.freeze({
  supabaseUrl: "https://bldzyjgfrnnqlswdvkuo.supabase.co",
  supabasePublishableKey: "sb_publishable_Wfze8q_91uUIl5GbjzeGtA_j33UYBKH",
  registrarUsuarioFuncion: "bright-endpoint", // En el proyecto del equipo: registrar-usuario si esa es su ruta real.
  consultarCedulaFuncion: "consultar-cedula", // Edge Function; la clave de Invoka se guarda en Secrets.
  consultarRucFuncion: "consultar-ruc",
  feriadosAdicionales: [] // Fechas locales o extraordinarias: formato AAAA-MM-DD.
});
