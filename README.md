# COBIT® 2019 — Plataforma de Auditoría de TI

Aplicación web estática (HTML, CSS y JavaScript puro) para la **planificación, evaluación, seguimiento e informes de auditorías de Tecnologías de la Información** basadas en el marco **COBIT® 2019**, conectada a **Supabase** como backend (autenticación, base de datos PostgreSQL, almacenamiento de evidencias y Edge Functions).

> **Importante:** Este repositorio contiene únicamente el **frontend**. No incluye el código SQL de la base de datos ni el código fuente de las Edge Functions de Supabase, ni un paso de compilación (`package.json` / bundler).

---

## Tabla de contenidos

1. [Características principales](#características-principales)
2. [Roles y permisos](#roles-y-permisos)
3. [Flujo de trabajo de una auditoría](#flujo-de-trabajo-de-una-auditoría)
4. [Estructura del proyecto](#estructura-del-proyecto)
5. [Tecnologías y librerías incluidas](#tecnologías-y-librerías-incluidas)
6. [Instalación y configuración local](#instalación-y-configuración-local)
7. [Requisitos del backend en Supabase](#requisitos-del-backend-en-supabase)
8. [Seguridad, credenciales y protección de la base de datos](#seguridad-credenciales-y-protección-de-la-base-de-datos)
   - [Credenciales y archivo `config.js`](#1-credenciales-y-archivo-configjs)
   - [Realidad técnica de las claves públicas en el navegador](#2-realidad-técnica-de-las-claves-públicas-en-el-navegador)
   - [Alerta crítica sobre el historial de Git](#3-alerta-crítica-sobre-el-historial-de-git)
   - [Prevención de Inyección SQL y protección de la base de datos](#4-prevención-de-inyección-sql-y-protección-de-la-base-de-datos)
   - [Endurecimiento aplicado en el frontend](#5-endurecimiento-aplicado-en-el-frontend)
   - [Cabeceras HTTP recomendadas en producción](#6-cabeceras-http-recomendadas-en-producción)
   - [Lista de verificación antes de publicar cambios](#7-lista-de-verificación-antes-de-publicar-cambios)
9. [Solución de problemas frecuentes](#solución-de-problemas-frecuentes)

---

## Características principales

- **Portada informativa (`index.html`):** Presenta la metodología de auditoría, los 5 dominios de COBIT® 2019 (40 objetivos) y las responsabilidades por rol.
- **Autenticación y control de acceso por roles:** Inicio de sesión con Supabase Auth, verificación de perfil activo y almacenamiento de sesión en `sessionStorage` (no en `localStorage`).
- **Gestión de auditorías:** Creación, listado, búsqueda, filtrado por estado (`Borrador`, `En progreso`, `Finalizada`), archivado y reactivación.
- **Datos institucionales y alcance orientativo:**
  - Registro de entidad (tipo, sector, tamaño, lugar, modalidad interna/externa).
  - Consulta opcional de **RUC** y **cédula** mediante Edge Functions de Supabase (las cédulas no se persisten en la base de datos).
  - Carga de documentación inicial de respaldo (`Carta de Encargo` y `Estatutos Institucionales`).
  - Recomendación automática del alcance sobre los 40 objetivos según el perfil institucional.
- **Cronograma, Gantt y tablero Scrum:**
  - Cálculo de días hábiles considerando feriados nacionales de Ecuador (2026–2028) y `feriadosAdicionales` configurables.
  - Fases personalizables, validación de cobertura semanal (mínimo 1 actividad por semana), vista calendario (FullCalendar) y diagrama de Gantt dinámico.
  - Generación de acta en PDF y flujo de firma para desbloquear la etapa de seguimiento y evaluación.
- **Evaluación secuencial de los 40 objetivos COBIT® 2019:**
  - Dominios: **EDM** (5), **APO** (14), **BAI** (11), **DSS** (6) y **MEA** (4).
  - Puntos de verificación, estado de cumplimiento, nivel de capacidad (0–5), efectividad del control, hallazgos, recomendaciones, plan de acción, evidencias adjuntas y enlaces externos.
  - Exportación de resultados, métricas con gráficos (Chart.js) e informes PDF (jsPDF + AutoTable).
- **Historial y trazabilidad:** Consulta de los últimos 200 registros de auditoría (`historial`) generados en Supabase.
- **Modo local y servidor web:** Funciona tanto servido por HTTP(S) como abriendo los archivos con `file://` (respaldo de plantillas en `assets/js/vistas-locales.js`).

---

## Roles y permisos

| Rol | Identificador en BD | Capacidades principales |
| --- | --- | --- |
| **Administrador** | `admin` | Registra y administra usuarios/roles, asigna auditor responsable, emite dictamen oficial, consulta historial y todas las auditorías. |
| **Auditor** | `auditor` | Crea auditorías, define alcance, asigna ayudantes, gestiona cronograma y actividades, evalúa los 40 objetivos y genera informes PDF. |
| **Ayudante de auditoría** | `ayudante` | Visualiza las auditorías y actividades asignadas, registra avances/observaciones y adjunta evidencias cuando el cronograma está aprobado. |

> **Nota:** Los controles de interfaz en JavaScript mejoran la experiencia de usuario, pero **la autorización real debe cumplirse siempre en Supabase mediante Row Level Security (RLS), funciones RPC verificadas y Edge Functions**.

---

## Flujo de trabajo de una auditoría

1. **Crear auditoría (`nueva-auditoria.html`):** Se define el nombre, tipo de entidad y sector.
2. **Etapa 1 — Datos institucionales (`datos-institucionales.html`):** Completar ficha, asignar auditor (si eres administrador), confirmar alcance y cargar documentos iniciales.
3. **Etapa 2 — Cronograma y Gantt (`cronograma.html`):** Configurar período, fases y actividades; validar cobertura semanal; descargar PDF del acta y subir el acta firmada.
4. **Etapa 3 — Seguimiento (`seguimiento.html`):** Tablero Scrum por fases (`Por Hacer`, `En Progreso`, `En Revisión`, `Completado`), actualización de avances y evidencias.
5. **Etapa 4 — Objetivos (`objetivos.html`):** Evaluación secuencial de los objetivos de los 5 dominios (`EDM` → `APO` → `BAI` → `DSS` → `MEA`).
6. **Etapa 5 — Resultados (`resultados.html`):** Resumen consolidado, gráficos de cumplimiento/capacidad, dictamen final e informes en PDF.

---

## Estructura del proyecto

```text
Cobid2019/
├── .gitignore                   # Excluye config.js, secretos, volcados SQL y temporales
├── config.example.js            # Plantilla pública sin credenciales reales
├── config.js                    # (Local, ignorado por Git) Configuración del entorno
├── README.md                    # Documentación técnica y guía de seguridad
│
├── index.html                   # Portada pública (landing page)
├── login.html                   # Inicio de sesión
├── dashboard.html               # Panel principal con resumen e indicadores
├── auditorias.html              # Listado y filtro de auditorías activas
├── archivadas.html              # Auditorías archivadas y reactivación
├── nueva-auditoria.html         # Alta de nueva auditoría
├── equipo.html                  # Asignación de ayudantes a la auditoría
├── actividades.html             # Seguimiento de actividades y evidencias
├── nueva-actividad.html         # Alta de actividad desde el panel
├── usuarios.html                # Administración de perfiles y roles (admin)
├── registrar-usuario.html       # Alta de usuarios vía Edge Function (admin)
├── cuenta.html                  # Perfil propio y cambio de contraseña
├── historial.html               # Bitácora de acciones en Supabase
├── datos-institucionales.html   # Etapa 1: ficha de entidad y documentos
├── cronograma.html              # Etapa 2: fases, Gantt y acta firmada
├── seguimiento.html             # Etapa 3: tablero Scrum y avance
├── objetivos.html               # Etapa 4: evaluación de los 40 objetivos
├── resultados.html              # Etapa 5: métricas, dictamen e informes PDF
│
├── comun/
│   └── estructura.html          # Shell común del panel y barra superior
│
└── assets/
    ├── css/                     # Bootstrap, Font Awesome, Bootstrap Icons y estilos propios
    │   ├── auditoria.css
    │   ├── interfaz.css
    │   ├── portada.css
    │   ├── roles.css
    │   └── utilidades.css
    ├── fonts/                   # DM Sans y Bootstrap Icons (woff/woff2)
    ├── webfonts/                # Font Awesome (woff2)
    ├── images/                  # marca.svg y arquitectura.webp
    ├── vendor/                  # Librerías empaquetadas localmente + licencias
    │   ├── supabase.js
    │   ├── bootstrap.bundle.min.js
    │   ├── chart.umd.js
    │   ├── fullcalendar.js
    │   ├── jspdf.js
    │   ├── autotable.js
    │   └── sweetalert2.js
    └── js/
        ├── acta.js              # Generación y flujo de acta firmada
        ├── actividades.js       # Vistas y validación de actividades/plan aprobado
        ├── alcance.js           # Recomendación y filtrado de los 40 objetivos
        ├── asignacion.js        # Asignación de auditor y sincronización del equipo
        ├── auditorias.js        # Resumen, tarjetas, filtros y alta de auditorías
        ├── borradores.js        # Borradores en sessionStorage por usuario/proyecto
        ├── consultas.js         # Validación y consultas RUC/cédula vía Edge Functions
        ├── cronograma.js        # Fases, fechas hábiles y validación semanal
        ├── dominios.js          # Barra lateral, desbloqueo secuencial y helpers de escape
        ├── evaluacion.js        # Ficha por objetivo, evidencias y paquetes ZIP/PDF
        ├── eventos.js           # Delegación de eventos del panel y llamadas RPC
        ├── fechas.js            # Utilidades de fechas y días laborables
        ├── informes.js          # Resultados, gráficos y generación de PDF
        ├── institucion.js       # Ficha institucional y documentos de respaldo
        ├── interfaz.js          # Modales, toasts, tema oscuro y changelog
        ├── modelo.js            # Feriados, documentos iniciales y catálogo COBIT 2019
        ├── navegacion.js        # Cambio entre vistas de las etapas de auditoría
        ├── panel.js             # Navegación lateral y carga de datos del panel
        ├── portada.js           # Comportamiento de la landing page
        ├── repositorio.js       # Sincronización con Supabase DB y Storage seguro
        ├── rutas.js             # Enrutamiento dinámico de plantillas HTML
        ├── seguimiento.js       # Tablero Scrum, Gantt y modal de actividades
        ├── sesion.js            # Cliente Supabase, login, logout y validación de config
        ├── usuarios.js          # Gestión de usuarios, cambio de clave e historial
        └── vistas-locales.js    # Plantillas embebidas para soporte con protocolo file://
```

---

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

---

## Instalación y configuración local

### 1. Clonar el repositorio

```bash
git clone https://github.com/IamStiv122/Cobid2019.git
cd Cobid2019
```

### 2. Crear el archivo de configuración local

Copia `config.example.js` como `config.js` (este archivo está ignorado por `.gitignore` para que no se suba por error):

```bash
# Windows (PowerShell)
Copy-Item config.example.js config.js

# macOS / Linux
cp config.example.js config.js
```

Edita `config.js` con los datos públicos de **tu propio** proyecto de Supabase:

```js
window.COBIT_CONFIG = Object.freeze({
  supabaseUrl: "https://TU-PROYECTO.supabase.co",
  supabasePublishableKey: "sb_publishable_TU_CLAVE",
  registrarUsuarioFuncion: "registrar-usuario",
  consultarCedulaFuncion: "consultar-cedula",
  consultarRucFuncion: "consultar-ruc",
  feriadosAdicionales: [] // Ej.: ["2026-11-11"]
});
```

> El frontend valida estrictamente en `assets/js/sesion.js` que la URL use HTTPS y termine en `.supabase.co`, y que la clave empiece por `sb_publishable_`. **Nunca** pegues una clave `sb_secret_` ni `service_role`.

### 3. Ejecutar la aplicación

Se recomienda usar un servidor HTTP estático local en lugar de `file://` para evitar restricciones del navegador:

```bash
# Opción A: Python
python -m http.server 8080

# Opción B: Node.js
npx serve .
```

Luego abre `http://localhost:8080/index.html` (o `login.html`).

---

## Despliegue automático en GitHub Pages (GitHub Actions)

Como `config.js` está excluido de Git por `.gitignore`, el repositorio incluye el workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml), que genera `config.js` automáticamente durante el despliegue usando **GitHub Secrets y Variables** y publica únicamente los archivos públicos (`*.html`, `assets/`, `comun/` y el `config.js` generado).

### Pasos para activarlo en GitHub

1. Ve a tu repositorio en GitHub → **Settings → Pages**.
   - En **Build and deployment → Source**, selecciona **GitHub Actions**.
2. Ve a **Settings → Secrets and variables → Actions**:
   - Pestaña **Secrets** (*Repository secrets*), crea estos dos secretos obligatorios:
     - `SUPABASE_URL`: tu origen HTTPS de Supabase (ejemplo: `https://tu-proyecto.supabase.co`, sin `/` ni rutas extra).
     - `SUPABASE_PUBLISHABLE_KEY`: tu clave pública que inicia por `sb_publishable_` (**nunca** `service_role` ni `sb_secret_`).
   - Pestaña **Variables** (*Repository variables*, opcionales):
     - `REGISTRAR_USUARIO_FUNCION`: nombre real de la Edge Function de registro (si no se define, usa `registrar-usuario`).
     - `CONSULTAR_CEDULA_FUNCION`: por defecto `consultar-cedula`.
     - `CONSULTAR_RUC_FUNCION`: por defecto `consultar-ruc`.
     - `FERIADOS_ADICIONALES`: opcional, fechas en formato `AAAA-MM-DD` separadas por coma o como arreglo JSON (ejemplo: `2026-11-11,2026-12-06`).
3. Ve a la pestaña **Actions → Desplegar en GitHub Pages → Run workflow** (o haz `push` a `main`).

> **Nota de seguridad:** El workflow valida estrictamente que la URL sea HTTPS de `.supabase.co`, que la clave sea `sb_publishable_` y usa `JSON.stringify()` para evitar inyecciones al generar `config.js`. Aun así, recuerda que en una app estática el navegador de cualquier visitante descargará `config.js`; la seguridad real de los datos recae en **RLS, Auth y Edge Functions** en Supabase.

---

## Requisitos del backend en Supabase

Según las llamadas detectadas en el código del frontend, tu proyecto Supabase debe contar con:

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

### Edge Functions
- Registro de usuarios (nombre configurable en `registrarUsuarioFuncion`).
- Consulta de cédula (nombre configurable en `consultarCedulaFuncion`).
- Consulta de RUC (nombre configurable en `consultarRucFuncion`).

Los secretos privados de terceros (por ejemplo, la API key de Invoka o `SUPABASE_SERVICE_ROLE_KEY`) deben guardarse **exclusivamente en Supabase Secrets**, nunca en el repositorio.

---

## Seguridad, credenciales y protección de la base de datos

### 1. Credenciales y archivo `config.js`

- `config.js` fue **retirado del índice de Git** (`git rm --cached config.js`) y añadido a `.gitignore`.
- En el repositorio se mantiene únicamente `config.example.js` con valores de ejemplo.
- `.gitignore` también bloquea `.env`, `.env.*`, claves privadas (`*.pem`, `*.key`, `*.p12`), carpetas `secrets/`, archivos con nombres como `credencial`, `contrase`, `contra*.txt` y volcados SQL (`*.dump`, `*.backup`).

### 2. Realidad técnica de las claves públicas en el navegador

En una aplicación **100 % estática sin servidor backend intermedio**:

- La clave `sb_publishable_` (o `anon`) de Supabase **siempre viajará al navegador** del usuario que abre la aplicación y podrá verse en las DevTools (Network/Sources).
- **Por diseño de Supabase**, esa clave no otorga permisos privilegiados: solo permite ejecutar las operaciones que tus políticas **RLS (Row Level Security)** autoricen para el rol `anon` o `authenticated`.
- Si deseas que ni siquiera la URL o la clave publicable estén presentes en los archivos del cliente, necesitarás colocar un **backend/proxy propio** (por ejemplo, una API en Node/Python/Cloudflare Workers) que gestione la sesión y reenvíe las peticiones.
- **Lo que nunca debe estar en el frontend:** `service_role`, `sb_secret_`, contraseñas de PostgreSQL, contraseñas de usuarios o API keys de terceros.

### 3. Alerta crítica sobre el historial de Git

En el historial de commits previo de este repositorio existieron archivos sensibles (incluyendo `config.js` y `contra termporales.txt` en el commit inicial `8710645`). **Borrar un archivo en un commit posterior NO lo elimina del historial de GitHub.**

Pasos obligatorios para remediarlo:

1. **Rotar inmediatamente:**
   - Cambia todas las contraseñas de usuarios/administradores que hayan aparecido en `contra termporales.txt`.
   - En el panel de Supabase (**Project Settings → API**), rota/regenera la clave `publishable` (y cualquier otra clave sospechosa) si deseas invalidar la versión antigua.
   - Revisa la tabla `auth.users`, `perfiles` y `historial` en busca de accesos o cambios no autorizados.
2. **Eliminar los archivos del historial de Git** (coordinando con todo el equipo antes de hacer *force push*):
   ```bash
   # Instalar git-filter-repo (recomendado sobre filter-branch)
   pip install git-filter-repo

   # Reescribir historial eliminando archivos sensibles
   git filter-repo --path config.js --path "contra termporales.txt" --invert-paths

   # Volver a subir (requiere coordinación con el equipo)
   git push --force --all
   git push --force --tags
   ```
   Después, cada integrante debe volver a clonar el repositorio limpio.
3. **Configurar GitHub Secret Scanning / Push Protection** en **Settings → Code security** del repositorio.

### 4. Prevención de Inyección SQL y protección de la base de datos

#### En el frontend (verificado)
- Este proyecto **no construye ni envía sentencias SQL crudas**. Todas las operaciones usan el cliente oficial `@supabase/supabase-js` (PostgREST), que utiliza **consultas parametrizadas** en el servidor (`.from()`, `.eq()`, `.insert()`, `.update()`, `.delete()`, `.rpc()`).
- Tampoco se utilizan `eval()`, `new Function()`, `document.write()` ni filtros dinámicos concatenados en `.or()` o `.filter()`.

#### En el backend (obligatorio en tu proyecto Supabase)
La integridad real de PostgreSQL **depende de la configuración de Supabase**. Asegúrate de aplicar lo siguiente en todas las tablas y funciones:

1. **Activar RLS en TODAS las tablas** (sin excepción):
   ```sql
   ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.auditorias_cobit ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.auditoria_detalles ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.equipo_auditoria ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.actividades ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.evidencias ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.historial ENABLE ROW LEVEL SECURITY;
   ```
   También activa **FORCE ROW LEVEL SECURITY** si no necesitas que el propietario de la tabla omita políticas.

2. **Políticas de mínimo privilegio:**
   - **Nunca** crees políticas con `USING (true)` o `WITH CHECK (true)` para `anon` o `authenticated` en tablas de auditoría, perfiles o evidencias.
   - Bloquea todo acceso anónimo (`anon`) a las tablas de negocio y al bucket `evidencias-cobit`.
   - Limita `perfiles` para que solo `admin` pueda modificar roles o el campo `activo` (evitar escalada de privilegios).
   - Limita `auditorias_cobit`, `auditoria_detalles`, `equipo_auditoria`, `actividades` y `evidencias` al `admin`, al `auditor_id` dueño o a los `ayudante_id` asignados en `equipo_auditoria`.
   - Haz la tabla `historial` de **solo lectura** para usuarios autorizados y alimentada únicamente por *triggers* de base de datos (`INSERT`/`UPDATE`/`DELETE` denegados directamente desde el cliente).

3. **Funciones RPC seguras contra inyección SQL:**
   - Usa parámetros tipados (`uuid`, `text`, `boolean`) y consultas SQL estáticas.
   - **No uses `EXECUTE` dinámico** concatenando entradas del usuario; si fuera indispensable, usa `format('%I', ...)` para identificadores y `USING` para valores.
   - En toda función `SECURITY DEFINER`, fija explícitamente el `search_path`:
     ```sql
     SET search_path = public, pg_temp
     ```
   - Verifica `auth.uid()` y el rol activo dentro de cada RPC (`administrar_perfil`, `asignar_auditor_institucional`, `registrar_avance_actividad`, `cronograma_habilitado`).
   - Revoca la ejecución a `PUBLIC` y `anon`:
     ```sql
     REVOKE EXECUTE ON FUNCTION public.administrar_perfil(uuid, text, text, boolean) FROM PUBLIC, anon;
     GRANT EXECUTE ON FUNCTION public.administrar_perfil(uuid, text, text, boolean) TO authenticated;
     ```

4. **Storage privado y validado (`evidencias-cobit`):**
   - Mantén el bucket en modo **privado**.
   - Define políticas en `storage.objects` que validen pertenencia a la auditoría por el primer segmento de la ruta (`(storage.foldername(name))[1]`).
   - Configura límites de tamaño (25 MB) y tipos MIME permitidos en el bucket.

5. **Edge Functions seguras:**
   - Exige y valida el JWT de sesión en cada Edge Function.
   - Verifica el rol (`admin` para registrar usuarios; `admin`/`auditor` activo para consultas RUC/cédula).
   - Valida formato, longitud y esquema de los datos recibidos (por ejemplo, Zod) y aplica *rate limiting*.
   - Almacena `SUPABASE_SERVICE_ROLE_KEY` y API keys externas en **Supabase Secrets**.
   - Configura **CORS** restrictivo permitiendo únicamente el dominio real del frontend (no `*`).

6. **Auth y respaldos:**
   - Habilita contraseñas robustas (mínimo 12 caracteres) y desactiva el autorregistro público en Supabase Auth si solo el administrador crea cuentas.
   - Activa MFA (2FA) para las cuentas de administrador y para la consola de Supabase.
   - Programa **copias de seguridad automáticas** (y prueba su restauración periódicamente).

### 5. Endurecimiento aplicado en el frontend

Durante la auditoría de seguridad se aplicaron las siguientes mejoras:

- **Mitigación de XSS almacenado y en el DOM:**
  - `assets/js/informes.js`: escapado con `objectiveEscape()` en tabla de resumen de objetivos (`evidence` en celda y atributo `title`, `id`, `domainCode`, `name`, `capability`, `effectiveness`, estado).
  - `assets/js/cronograma.js`: escapado de mensajes de error de validación que incluyen nombres de fases/actividades.
  - `assets/js/seguimiento.js`: escapado en tablero Scrum (`id`, `priority`, `start`, `end`, opciones), Gantt (`status`), selector de fases (`name`, `start`, `end`) y modal de cambios (`date`).
  - `assets/js/actividades.js`, `assets/js/auditorias.js`, `assets/js/usuarios.js`: escapado con `rbEscape()` en atributos HTML (`id`, `data-id`, `value`, `data-status-id`, `data-assignee-id`).
- **Validación estricta de URLs externas:**
  - `assets/js/evaluacion.js` y `assets/js/institucion.js`: reemplazo de validación por regex simple por `objectiveSafeUrl()` (permite únicamente `http:` y `https:` válidos vía `new URL()`).
- **Protección contra Path Traversal en Supabase Storage:**
  - `assets/js/repositorio.js`: validación con `rbSafeStoragePath()` y `rbSafePathSegment()` antes de subir, descargar o eliminar objetos en `evidencias-cobit`.
- **Controles ya existentes preservados:**
  - Sesión almacenada en `sessionStorage` con `detectSessionInUrl: false`.
  - Validación de extensión y firma mágica de archivos antes de subir evidencias (límite de 25 MB).
  - Validación de `supabaseUrl` (HTTPS + `.supabase.co`) y prohibición de claves `service_role`/`sb_secret_` en `sesion.js`.
  - Limpieza automática de borradores al cerrar sesión.

### 6. Cabeceras HTTP recomendadas en producción

Al desplegar el sitio estático (Netlify, Vercel, Nginx, Apache, Cloudflare Pages), configura estas cabeceras HTTP:

```http
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; connect-src 'self' https://*.supabase.co; img-src 'self' data: blob: https://*.supabase.co; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';
```

> *Nota:* La CSP anterior mantiene `'unsafe-inline'` en `script-src` porque las plantillas actuales usan manejadores inline (`onclick=`, `onchange=`). Como mejora futura se recomienda migrar todos los manejadores a `addEventListener` para poder eliminar `'unsafe-inline'`.

### 7. Lista de verificación antes de publicar cambios

- [ ] `config.js` NO aparece en `git status` ni en el diff a subir (`git diff --cached`).
- [ ] Ningún archivo contiene `service_role`, `sb_secret_`, contraseñas, tokens JWT (`eyJ...`) ni cadenas `postgresql://`.
- [ ] No se suben archivos temporales (`contra*.txt`, `.env`, respaldos `.sql`).
- [ ] RLS está activo y probado con los tres roles (`admin`, `auditor`, `ayudante`) y sin sesión (`anon`).
- [ ] El bucket `evidencias-cobit` es privado.
- [ ] El repositorio tiene activado **Secret Scanning** y **Push Protection**.

---

## Solución de problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| *"Completa la URL y la clave publicable en config.js"* | Falta crear `config.js` a partir de `config.example.js` o conserva valores de ejemplo. | Copia `config.example.js` a `config.js` y completa la URL y clave `sb_publishable_`. |
| *"Usa la Project URL HTTPS de tu proyecto Supabase..."* | URL mal formada, sin `https://` o con ruta adicional. | Usa únicamente el origen, por ejemplo `https://abcd1234.supabase.co`. |
| *"Introduce únicamente una clave sb_publishable_..."* | Se usó una clave heredada o secreta. | Usa exclusivamente la clave `sb_publishable_` de tu proyecto. |
| Error al consultar `cronograma_habilitado` o crear auditorías | Faltan tablas, columnas o funciones RPC en Supabase. | Ejecuta las migraciones SQL correspondientes en el editor SQL de Supabase. |
| Error al registrar usuarios o consultar cédula/RUC | Nombre incorrecto de Edge Function en `config.js` o función no desplegada. | Verifica `registrarUsuarioFuncion`, `consultarCedulaFuncion`, `consultarRucFuncion` y los Secrets en Supabase. |
| No se cargan las vistas al abrir con doble clic | Restricción local del navegador. | Ejecuta un servidor HTTP local (`python -m http.server 8080`) o verifica `assets/js/vistas-locales.js`. |
