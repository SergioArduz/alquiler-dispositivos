📋 Descripción general

El Sistema de Préstamo de Equipos es una aplicación web desarrollada con HTML, CSS y JavaScript puro que permite gestionar el préstamo, reserva y control de equipos tecnológicos dentro de un Centro de Cómputo.

El sistema funciona completamente en el navegador utilizando LocalStorage como base de datos local, lo que permite almacenar y persistir la información sin necesidad de un servidor backend.

🚀 Funcionalidades principales
🔹 Dashboard

Muestra indicadores clave (KPIs):

Equipos disponibles

Préstamos activos

Reservas del día

Préstamos vencidos

Gráficos dinámicos de equipos y demanda.

Panel de alertas rápidas.

🔹 Gestión de Equipos

Registro, edición y eliminación de equipos.

Campos: código, tipo, marca/modelo, estado físico, disponibilidad, accesorios, especificaciones y observaciones.

Filtros por tipo y disponibilidad.

🔹 Gestión de Usuarios

Registro, edición y eliminación de usuarios.

Campos: código, nombre completo, tipo (estudiante, docente, administrativo), carrera/departamento, email, teléfono y estado.

Filtros por tipo y estado.

🔹 Módulo de Préstamos

Registro de nuevos préstamos y devoluciones.

Validación automática de disponibilidad del equipo y existencia del usuario.

Control de estado de préstamo (Activo, Devuelto, Vencido).

Actualización automática de la disponibilidad del equipo.

🔹 Módulo de Reservas

Creación de reservas por tipo de equipo y usuario.

Conversión automática de una reserva en préstamo.

Cancelación manual de reservas.

Filtros por tipo y usuario.

🔹 Módulo de Sanciones

Registro de sanciones a usuarios (por retraso, daño o pérdida).

Control de días de bloqueo y multa.

Levantamiento de sanciones.

Actualización automática del estado del usuario (Sancionado / Activo).

🧩 Arquitectura del proyecto

El sistema sigue un enfoque modular dividido en archivos con responsabilidades específicas:

Archivo	Descripción
index.html	Contiene toda la estructura principal del sistema y los formularios de los distintos módulos.
css/style.css	Define el estilo visual y la disposición general del sistema.
js/app.js	Orquesta la lógica principal: listeners, navegación por pestañas, flujos de negocio y actualización de datos.
js/ui.js	Controla la renderización dinámica de tablas, KPIs, alertas y componentes visuales.
js/db.js	Implementa las operaciones CRUD sobre LocalStorage simulando una base de datos.
js/validators.js	Contiene validaciones de formularios y campos requeridos.
🗂️ Estructura de carpetas
/ (raíz del proyecto)
│
├── index.html
├── css/
│   └── style.css
└── js/
    ├── app.js
    ├── ui.js
    ├── db.js
    └── validators.js

⚙️ Tecnologías utilizadas

HTML5 → Estructura del sitio

CSS3 → Diseño y estilos visuales

JavaScript (ES6+) → Lógica, validaciones y persistencia de datos

LocalStorage API → Almacenamiento local en el navegador

Chart.js → (opcional) para gráficos del dashboard

💾 Persistencia de datos

Toda la información se almacena en el LocalStorage del navegador.
Esto permite que los datos de equipos, usuarios, préstamos, reservas y sanciones se mantengan incluso al recargar la página o cerrar el navegador.

No requiere servidor ni base de datos externa.

🧠 Lógica principal

El sistema utiliza el patrón repositorio (Repo) para manejar las colecciones de datos locales.

Las funciones Domain se encargan de mantener la coherencia entre módulos (por ejemplo, cambiar disponibilidad de un equipo al prestar o devolverlo).

El archivo app.js es el orquestador principal:

Gestiona los eventos de formularios

Sincroniza los datos entre vistas

Actualiza las métricas y tablas dinámicamente

🧰 Requisitos para ejecutar el proyecto

Un navegador moderno (Chrome, Edge, Firefox o Safari).

Descargar o clonar el repositorio:

git clone https://github.com/usuario/sistema-prestamo-equipos.git


Abrir el archivo index.html en el navegador.

¡Listo! El sistema funcionará localmente con persistencia de datos.

🧪 Modo de uso

Ir al módulo "Equipos" → Registrar al menos un equipo.

Ir al módulo "Usuarios" → Registrar usuarios del centro de cómputo.

Ir al módulo "Préstamos" → Realizar un préstamo seleccionando usuario y equipo.

Ver Dashboard → Observar KPIs y alertas.

Gestionar reservas y sanciones según los eventos del día.

🛠️ Mantenimiento y ampliación

El sistema está diseñado bajo una arquitectura modular, lo que permite:

Añadir nuevos módulos fácilmente (por ejemplo, mantenimiento o reportes).

Sustituir LocalStorage por una base de datos real (MySQL, PostgreSQL, etc.).

Incorporar autenticación de usuarios.

Integrar un backend con Node.js o Express.