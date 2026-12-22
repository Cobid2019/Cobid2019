// Plantilla de configuración PÚBLICA del frontend para Supabase.
// 1. Copia este archivo como "config.js" en la raíz del proyecto.
// 2. Completa únicamente la Project URL y la clave sb_publishable_ de TU proyecto.
// 3. NO subas "config.js" a Git (está incluido en .gitignore).
// 4. NUNCA incluyas contraseñas, service_role, sb_secret_, claves de Invoka ni
//    cadenas de conexión de PostgreSQL en archivos del frontend.
window.COBIT_CONFIG = Object.freeze({
  supabaseUrl: "https://TU-PROYECTO.supabase.co",
  supabasePublishableKey: "sb_publishable_TU_CLAVE",
  registrarUsuarioFuncion: "registrar-usuario", // Nombre real de la Edge Function de registro.
  consultarCedulaFuncion: "consultar-cedula",   // Edge Function; la API key externa vive en Secrets.
  consultarRucFuncion: "consultar-ruc",         // Edge Function; la API key externa vive en Secrets.
  feriadosAdicionales: []                       // Fechas locales o extraordinarias: formato AAAA-MM-DD.
});
