# COBIT® 2019 · Auditoría de TI

Plataforma para planificar auditorías, coordinar actividades, evaluar el alcance seleccionado y generar informes. Esta versión usa el esquema de Supabase actualizado hasta 05. La raíz del repositorio corresponde al contenido de la carpeta `web/` del paquete de entrega.

## Inicio rápido

1. Para uso local, conserva tu `config.js` junto a `index.html`. Si necesitas crearlo, copia `config.example.js` con el nombre `config.js`. En PowerShell puedes hacerlo con `Copy-Item config.example.js config.js` cuando aún no exista el archivo de destino.
2. Configura la URL del proyecto, su clave publicable y el nombre real de las funciones en Supabase. Las consultas, los archivos y el inicio de sesión requieren internet.
3. Abre `index.html` con doble clic o inicia un servidor en la raíz con `python -m http.server 8080`. Para el servidor local visita `http://localhost:8080/`.

## Roles y flujo de trabajo

| Perfil | Operaciones |
| --- | --- |
| Administrador | Gestiona perfiles y auditorías. Tiene la exclusividad para autorizar los cambios de estado. |
| Auditor | Prepara la ficha y el plan, coordina las actividades y la evaluación, y puede solicitar el cierre. |
| Ayudante | Consulta sus asignaciones, carga evidencias y solicita ampliaciones de sus actividades. |

1. Registra el nombre de la auditoría, el tipo de entidad y el sector. El borrador conserva la clasificación. En Datos Institucionales completa el RUC, el tamaño, las fechas, el lugar y la modalidad. La consulta de cédula vincula el perfil del responsable con el nombre confirmado de Invoka.
2. El administrador pasa el borrador a **Planificada**. Define las fases, actividades y responsables en el cronograma. Comprueba la cobertura semanal, genera el PDF y carga el acta firmada.
3. El administrador habilita **En progreso** tras verificar fechas y disponibilidad. El auditor puede planificar varios proyectos y ejecutar uno. Cada ayudante puede tener trabajo pendiente en dos auditorías activas, sin fechas cruzadas entre ellas.
4. Registra avances en el tablero Scrum y consulta el Gantt. Las ampliaciones se gestionan en **Plazos y cambios**. La evaluación incluye los objetivos seleccionados de los cinco dominios. Genera el informe consolidado al terminar.
5. Solo una auditoría **Finalizada** se puede archivar. **Suspendida** conserva las reservas. **Cancelada** libera al equipo, se muestra en su propio registro y es definitiva. El sistema conserva la justificación de cada cambio. Para cancelar un contrato externo registrado como firmado se exige respaldo documental.

## GitHub Pages

El archivo [pages.yml](.github/workflows/pages.yml) construye el sitio al actualizar `main` o al ejecutar el flujo manualmente. En **Settings → Pages → Source** selecciona **GitHub Actions**. En **Settings → Secrets and variables → Actions** conserva o configura los valores de tu proyecto.

| Tipo | Nombre | Valor |
| --- | --- | --- |
| Secret | `SUPABASE_URL` | Origen HTTPS del proyecto de Supabase |
| Secret | `SUPABASE_PUBLISHABLE_KEY` | Clave pública que comienza con `sb_publishable_` |
| Variable | `REGISTRAR_USUARIO_FUNCION` | Usa el valor de `registrarUsuarioFuncion` en tu configuración local. Si se omite, se usa `registrar-usuario`. Si la función se llama `bright-endpoint`, escribe ese nombre. |
| Variable | `CONSULTAR_CEDULA_FUNCION` | Por defecto, `consultar-cedula` |
| Variable | `CONSULTAR_RUC_FUNCION` | Por defecto, `consultar-ruc` |
| Variable | `FERIADOS_ADICIONALES` | Fechas AAAA-MM-DD separadas por comas o arreglo JSON de fechas |

El flujo copia los HTML de la raíz, `assets/` y `comun/` al directorio de publicación. Genera `config.js`, comprueba la sintaxis y verifica los archivos principales. Revisa el resultado en **Actions → Desplegar en GitHub Pages**. Evita colocar HTML de prueba o respaldos dentro de los recursos públicos.

## Estructura y mantenimiento

- `index.html` contiene la portada. `login.html` inicia la aplicación.
- `comun/estructura.html` contiene la navegación y la estructura de trabajo.
- `assets/js/rutas.js` reúne las vistas. Al abrir con doble clic, el navegador lee `assets/js/vistas-locales.js`. Tras editar un HTML, ejecuta `node herramientas/actualizar-local.cjs` desde la raíz del paquete completo de entrega y vuelve a copiar el archivo generado.
- `assets/js/planificacion.js` gestiona los plazos y la disponibilidad. `assets/js/estados.js` gestiona las decisiones y el historial. Los permisos también se comprueban en la base de datos.
- `assets/css/`, `assets/images/` y `assets/vendor/` contienen estilos, imágenes y dependencias locales. Conserva sus avisos de licencia.

## Supabase y tratamiento de datos

La aplicación requiere una base existente con las migraciones hasta `05-estados.sql`. Los SQL, las funciones y las pruebas forman parte del paquete de entrega. Las instrucciones de actualización se encuentran en `LEEME.txt` fuera de la carpeta pública.

### Tablas
- `perfiles` (`id`, `nombre`, `rol`, `activo`)
- `auditorias_cobit` (`id`, `auditor_id`, `modalidad_auditoria`, `nombre_auditoria`, `nombre_entidad`, `ruc_entidad`, `tipo_entidad`, `sector`, `tamano`, `area_auditada`, `lugar`, `fecha_inicio`, `fecha_fin`, `estado`, `actualizado_en`)
- `auditoria_detalles` (`auditoria_id`, `estado_auditoria`, `actualizado_en`)
- `equipo_auditoria` (`auditoria_id`, `ayudante_id`)
- `actividades` (`id`, `auditoria_id`, `ayudante_id`, `nombre`, `descripcion`, `lugar`, `fase_indice`, `fecha_inicio`, `fecha_fin`, `prioridad`, `estado`, `observaciones_ayudante`, `actualizado_en`)
- `evidencias` (`id`, `auditoria_id`, `actividad_id`, `subido_por`, `nombre_archivo`, `ruta_archivo`, `categoria`, `objetivo_codigo`, `descripcion`, `tamano_bytes`)
- `historial` (`fecha`, `usuario_id`, `auditoria_id`, `tabla_afectada`, `accion`, `estado_anterior`, `estado_nuevo`)

### Storage
- Bucket **privado** llamado `evidencias-cobit` (nunca público).

### Funciones RPC (PostgreSQL)
- `cronograma_habilitado(p_auditoria_id)`
- `asignar_auditor_institucional(p_auditoria_id, p_auditor_id)`
- `registrar_avance_actividad(p_actividad_id, p_estado, p_observacion)`
- `administrar_perfil(p_id, p_nombre, p_rol, p_activo)`
- Planificación e identidad mediante `plan_identidad`, `plan_disponibilidad`, `plan_solicitar`, `plan_resolver`, `plan_informe` y `plan_bitacora`.
- Cambios de estado mediante `gestion_ficha`, `gestion_pendientes` y `gestion_estado`.

### Edge Functions
- Registro de usuarios (nombre configurable en `registrarUsuarioFuncion`).
- Consulta de cédula (nombre configurable en `consultarCedulaFuncion`).
- Consulta de RUC (nombre configurable en `consultarRucFuncion`).

Los secretos privados de terceros (por ejemplo, la API key de Invoka o `SUPABASE_SERVICE_ROLE_KEY`) deben guardarse **exclusivamente en Supabase Secrets**, nunca en el repositorio.

### Controles de publicación

- La configuración pública se descarga en el navegador. Usa únicamente la URL, la clave publicable, los nombres de las funciones y los feriados. Guarda la clave de Invoka y las credenciales de servicio en Supabase.
- Mantén activas las políticas de acceso por fila y los controles de Storage. La cédula del usuario se vincula al perfil en `privado.identidades`. Comprueba la autorización antes de consultar datos personales.
- Los nueve módulos actualizados tratan como texto los valores dinámicos de tablas, botones, Scrum, Gantt e informes. Los documentos y evidencias comprueban enlaces HTTP y HTTPS. El repositorio de archivos valida rutas e identificadores.
- `.gitignore` excluye la configuración local y respaldos sensibles. Para verificar si una copia anterior de la configuración sigue bajo seguimiento, usa `git ls-files -- config.js`. Si aparece, revisa la copia y usa `git rm --cached -- config.js` para conservarla localmente y retirarla del siguiente commit. Si se publicaron contraseñas o claves privadas, cámbialas y coordina la limpieza del historial con el equipo.

## Tecnologías y librerías incluidas

Todas las dependencias de frontend están empaquetadas localmente en `assets/vendor/` (sin depender de CDNs externos):

- **Supabase JS** (`LICENSE-supabase-js.txt`)
- **Bootstrap 5** & **Bootstrap Icons**
- **Font Awesome Free** (`LICENSE-fontawesome-free.txt`)
- **Chart.js** (`LICENSE-chart.js.txt`)
- **FullCalendar**
- **jsPDF** + **AutoTable**
- **SweetAlert2**
- **DM Sans** (`LICENSE-dm-sans.txt`)
- Utilidades CSS basadas en Tailwind (`LICENSE-tailwindcss.txt`)

## Solución de problemas

| Síntoma | Comprobación |
| --- | --- |
| Falta configuración al abrir con doble clic | Verifica que `config.js` esté junto a `index.html` y tenga los valores locales. |
| El registro de usuarios falla después de publicar | Compara `REGISTRAR_USUARIO_FUNCION` con el nombre de la función desplegada y vuelve a ejecutar Actions. |
| El panel no puede consultar solicitudes | Comprueba la conexión y que se haya instalado la actualización SQL 05. |
| Al abrir con doble clic faltan páginas | Regenera las vistas locales y copia el archivo actualizado. |
| No se publica en Pages | Revisa el origen de Pages, los dos secretos obligatorios y que `.github/workflows/pages.yml` esté en la raíz del repositorio. |
