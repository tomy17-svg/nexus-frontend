# Nexus Store 5.1 — Frontend premium (React + Vite)

Rediseño futurista y responsive de la SPA de **Nexus Store**, integrada con el backend Spring Boot por API REST – DSY1104 Desarrollo Fullstack II, Evaluación Final Transversal.

## 1. Requisitos
- Node.js 22 LTS (22.12+) y npm.
- Backend en ejecución (por defecto `http://localhost:8080`). Ver el repositorio `nexus-backend`.

## 2. Instalación y ejecución
```bash
npm install
cp .env.example .env      # ajusta VITE_API_URL si el backend usa otro puerto
npm run dev               # http://localhost:5173
```
Otros scripts: `npm run build`, `npm run preview`, `npm test` (Karma + Jasmine, genera cobertura en `coverage/`).

## 3. Cómo se conecta con el backend
| Capa | Archivo | Responsabilidad |
|---|---|---|
| Cliente HTTP | `src/services/http.js` | Adjunta `Authorization: Bearer`, renueva el token ante un 401 (una sola renovación compartida) y normaliza los errores (`ApiError`) |
| Servicios | `src/services/*.js` | `authService`, `juegoService`, `pedidoService`, `usuarioService` (un archivo por recurso de la API) |
| Sesión | `src/services/session.js`, `src/context/AuthContext.jsx` | Guarda y restaura la sesión; la valida con `GET /api/auth/me` al cargar la página |
| Acceso | `src/components/ProtectedRoute.jsx`, `SoloRol.jsx` | Restricción de rutas y de botones/acciones por rol |

## 4. Sesión y persistencia
- Los tokens se guardan en `sessionStorage` (sobreviven a F5, se borran al cerrar la pestaña) o en `localStorage` si el usuario marca *Mantener sesión iniciada*. **Nunca** se guarda la contraseña.
- Al recargar, `AuthProvider` restaura la sesión y la valida con el backend; si el access token venció, se renueva solo con el refresh token; si el servidor rechaza la sesión, se limpia.
- Al cerrar sesión se revoca el refresh token en el servidor.
- Nota de seguridad: guardar tokens en el navegador es vulnerable a XSS; en producción lo más robusto es una cookie `httpOnly` + `SameSite`. Se documenta como mejora futura.

## 5. Restricciones por rol
| Ruta / elemento | Invitado | CLIENTE | ADMIN |
|---|---|---|---|
| Catálogo, detalle, ofertas, carrito | ✔ | ✔ | ✔ |
| `/checkout`, `/pago-*`, `/boleta/:id`, `/mi-cuenta` | → login | ✔ | ✔ |
| `/admin` (CRUD de juegos, usuarios, pedidos) | → login | → acceso denegado | ✔ |
| Botón **Admin** y *Panel Admin* en la barra | oculto | oculto | visible |

> La protección del frontend es de experiencia de usuario. La seguridad real está en el backend: aunque alguien manipule el navegador, la API responde 401/403.

## 6. Estructura
```
src/
├── components/   Navbar, ProductCard, ProtectedRoute, SoloRol, Estado
├── context/      AuthContext (sesión), ToastContext (notificaciones)
├── hooks/        useApi
├── pages/        Home, Catálogo, Compra, Cuenta, Auth, AdminDashboard
├── services/     http, session, auth/juego/pedido/usuario/carrito
├── utils/        format (IVA, formatos)
└── test/         NexusApp.spec.jsx (27 pruebas)
```

## 7. Cuentas de prueba (creadas por el backend)
`admin.nexus@gmail.com` / `<ADMIN_PASSWORD>` (ADMIN) · CLIENTE: crear desde Registro

## 8. Diseño Nexus Store 2.0
La interfaz visual se rediseñó sobre la versión funcional original, sin cambiar los contratos de la API ni la lógica de compra o autenticación.
- Portada animada desde datos reales de Spring Boot; carrusel con controles accesibles y pausa de interacción.
- Fondos neón, tarjetas premium, búsqueda, filtros de categorías, paneles y formulario con tema visual coherente.
- Modo `prefers-reduced-motion` para personas que prefieren menos movimiento.
- Los roles **VENDEDOR, ADMIN y CLIENTE** conservan sus restricciones.

Lee `REDISENO_NEXUS_STORE_2_0.md`. **Tras el rediseño se deben volver a ejecutar `npm test` y `npm run build` y actualizar las capturas de la documentación.**


## 9. Ficha de producto y reputación real — v4.0

Cada juego enlaza a `/producto/:id`. La ficha contiene descripciones, precios, descuentos, stock, favoritos, recomendaciones, reseñas, media de estrellas, distribución, orden y filtro por compra verificada.

Las opiniones se guardan **en Oracle mediante la API REST**, no en `localStorage`. CLIENTE y ADMIN pueden publicar/editar/borrar solo su opinión. VENDEDOR únicamente puede consultar (el backend aplica 403). La marca «Compra verificada» se calcula en el servidor a partir de pedidos completados. No hay opiniones falsas ni calificaciones precargadas.

`src/pages/DetalleProducto.jsx`, `src/services/resenaService.js`, `src/components/Estrellas.jsx`, `src/hooks/useValoracionesResumen.js`.

**Pruebas:** ejecuta nuevamente `npm test` y `npm run build` con la nueva versión. Las cifras antiguas corresponden a otra revisión.

## 9. Experiencia de lujo · Nexus Store 5.0
Capa visual añadida **sin tocar** rutas, roles, servicios ni la API (las 27 pruebas de Karma + Jasmine siguen siendo las mismas).
| Archivo | Qué aporta |
|---|---|
| `src/luxury.css` | Paleta obsidiana + violeta + cian + dorado champán, cabecera de cristal con línea de luz, portada con estrellas y parallax, franja en movimiento, borde de luz giratorio y brillo en tarjetas, precios con degradado, avisos con temporizador, scrollbar y foco accesible |
| `src/utils/luxuryEffects.js` | Barra de progreso de lectura, resplandor del cursor, inclinación 3D de tarjetas, parallax de portada y revelado escalonado al hacer scroll |
| `src/components/LuxuryEffects.jsx` | Activa y limpia los efectos (se monta una sola vez en `App.jsx`) |
| `src/pages/Home.jsx` | Franja decorativa `aria-hidden` bajo la portada |

Accesibilidad y rendimiento: con `prefers-reduced-motion` se desactivan los efectos y el sitio queda estático y completo; en pantallas táctiles no se carga el resplandor del cursor; si el navegador no soporta `IntersectionObserver` el contenido se muestra sin animación.


## Entrega EFT 5.1
Se añadieron campos de perfil, RUN módulo 11, dominios de correo, regiones/comunas del Anexo 2, CRUD administrativo, código de producto y stock crítico, contacto persistido, detalles de blog y video local. Compras y licencias son simulación académica.

### Configuración obligatoria backend
Copia `application-local.properties.example` a `application-local.properties` en el backend y configura Oracle, secreto JWT Base64 de 32 bytes y un administrador con correo permitido y clave de 4 a 10 caracteres (recomendado 10). Generación en PowerShell: `$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`; en Linux/macOS `openssl rand -base64 32`. No subas el archivo local a GitHub. Si migras desde 4.0, crea una cuenta admin con dominio permitido mediante configuración inicial; los usuarios de dominio antiguo requieren cambio de correo antes del nuevo login. Haz respaldo de Oracle antes de aplicar ddl-auto=update.

### Validación de entrega
Frontend: `npm install`, `npm run build`, `npm test`. Backend: `mvn clean test`, `mvn spring-boot:run` (JDK 21). Verificar Swagger en http://localhost:8080/swagger-ui.html. No se han ejecutado las suites completas en el entorno de edición.


## Revisión 5.2 EFT
- Stock crítico configurable, validación completa de perfil al editar, código de producto sin máximo de aplicación, precisión monetaria ampliada a Oracle NUMBER(38,2).
- Se incluyen workflows GitHub Actions para ejecutar build, pruebas y publicar resultados; no han sido ejecutados desde este entorno.
- Para la base Oracle existente, respaldar primero; verificar las columnas monetarias y la nueva columna CODIGO_COMPLETO (CLOB).
- Los perfiles antiguos deben completarse desde Editar antes de cambiar rol/estado. El usuario inicial conserva los datos disponibles y no se crea una identidad ficticia.
- No hay usuario cliente de demostración con contraseña predeterminada.
