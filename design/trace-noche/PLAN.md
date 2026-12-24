# TRACE Noche — plan de rediseño

Rama: `redesign/noche` (nunca `main`; sin push hasta que Erik lo diga).
Especificación: `design/trace-noche/PROMPT.md`. Referencia: `design/trace-noche/reference/`.
Capturas: `screens/reference/` (prototipo), `screens/before/` (app actual, datos sembrados), `screens/phase-N/`.

Herramientas de verificación (fuera del repo, no se commitean): `C:\Users\erikh\dev\trace-noche-tools\`
- `shoot-reference.mjs <refDir> <outDir>`: 6 pantallas del prototipo × 1440x900 / 390x844.
- `shoot-app.mjs <outDir> [empty|one|many] [rutas]`: app real con un usuario de prueba nuevo en un contexto Playwright aislado (nunca el perfil del usuario). Siembra con las acciones de los stores (`seed.mjs`), así que las formas de datos siempre son las correctas.

---

## Estado

| Fase | Estado |
|---|---|
| 0. Plan, auditoría, capturas "antes" | **Hecha** |
| 1. Tokens, fuentes, fondo, dock, motion, UI base, Dashboard | **Hecha** |
| 2. Daily Flow, Calendario, Trades, Diario, modal Añadir trade (+ detalle, filtros, fechas) | **Hecha**. Capturas en `screens/phase-2/` |
| 3. Prop Firms, Reportes, Notebook | **Hecha** |
| 4. Resto de pantallas + limpieza total | **Hecha**. Capturas en `screens/phase-4/` |

---

## 1. Rutas y dónde va cada una

Router: `src/App.tsx`. Shell autenticado: `src/layouts/AppLayout.tsx`.

| Ruta | Dock | Cómo se llega |
|---|---|---|
| `/dashboard` | Dashboard | icono del dock |
| `/daily-flow` | Daily Flow | icono del dock |
| `/calendar` | **Diario** | segmented "Calendario · Operaciones · Diario" bajo el título |
| `/trades` | **Diario** | ídem |
| `/journal` | **Diario** | ídem (Diario diario) |
| `/prop-firms` | Prop Firms | icono del dock |
| `/prop-firms/:id` | Prop Firms (activo) | desde la tarjeta de cuenta; el dock marca Prop Firms |
| `/reports` | **Reportes** | segmented "Reportes · Progress Tracker · Simulador" |
| `/progress` | **Reportes** | ídem |
| `/simulator` | **Reportes** | ídem |
| `/notebook` | Notebook | icono del dock |
| `/replay` | **Más** | popover |
| `/gallery` | **Más** ("PnL Cards") | popover |
| `/brokers` | **Más** | popover |
| `/settings` | **Más** | popover (y menú de usuario) |
| TRACE IA | **Más** | **no es una ruta**: hoy es el teaser del Dashboard + `AiWaitlistModal`. En "Más" abre ese modal (indigo #7861ff permitido aquí). |

**Rutas que el prompt no menciona** (Erik pidió que lo reporte):
- `/onboarding` (ProtectedRoute, fuera del shell): se reestiliza en Fase 4 con el mismo sistema, sin dock.
- `/login`, `/register`, `/reset-password` (`pages/Auth/AuthShell.tsx`): Fase 4, sobre la escena Noche, sin dock.
- Páginas públicas de marketing (`/`, `/funciones`, `/brokers-soportados`, `/precios`, `/faq`, `/privacidad`, `/terminos`, `/cookies`, `/aviso-legal`, `/changelog`, `/roadmap`) y `*` NotFound: **propuesta: no tocarlas en este rediseño** (tienen su propio sistema `Marketing/*` y no forman parte del producto). Solo NotFound recibe el fondo/tipo nuevos. → *Confirmar con Erik.*

**Controles globales del header actual y su sitio nuevo:**
| Hoy | Noche |
|---|---|
| Botón "+ Añadir operación" (sidebar) | "+ Trade" arriba a la derecha (pill azul) |
| Buscar / Cmd+K (CommandPalette) | Ctrl/Cmd+K sigue global; botón lupa en la barra superior (derecha, junto a "+ Trade") y entrada "Buscar" en "Más" |
| Filtros (cuentas) → FilterModal | Botón glass con contador en la barra superior (derecha); en móvil dentro de "Más" |
| Fechas → DateRangeModal | ídem |
| Menú de usuario (perfil, plan, datos, ajustes, upgrade, logout) | Avatar en la barra superior (derecha); en móvil en "Más" |
| Selector de idioma (solo en Ajustes hoy) | Se añade ES/EN en el menú de usuario (y sigue en Ajustes) |
| Banner upgrade / "Sincronizado hace…" / versión | Menú de usuario |
| Colapsar sidebar | Desaparece (no hay sidebar) — no es una función de datos |
| WeeklyRecap prompt, SupportWidget, UndoToast, ShortcutsHelp | Se mantienen, reestilizados |

En móvil: logo + "+ Trade" arriba; dock fijo abajo con `env(safe-area-inset-bottom)` con 7 items (6 + Más).

---

## 2. Capas opacas encontradas (entre `<html>` y las tarjetas)

Shell / global:
1. `src/index.css` `html { background-color: var(--bg) }` → **se queda** como fallback oscuro (`#05070d`, igual que la referencia).
2. `src/index.css` `body { background-color:#0d0d0f !important; background-image: radial-gradient(...) !important; background-attachment: fixed !important }` → **eliminar** (transparente; sin `background-attachment: fixed`).
3. `#root` → ya transparente.
4. `AppLayout` shell `.trace-app` → transparente (ok), pero `height:100vh; overflow:hidden` con `<main overflowY:auto>`: el scroll va dentro de `main`. Noche usa scroll del documento (barra superior sticky). Se cambia a scroll de documento.
5. `AppLayout <aside>` `var(--bg2)` → desaparece (sidebar → dock).
6. `AppLayout <header>` `var(--bg2)` → barra transparente.
7. `BackgroundNoise` (fixed, z1, overlay 4%) → se sustituye por la escena Noche.
8. `App.tsx LoadingScreen` `#0a0a0c` fixed → transparente sobre la escena (o `#05070d` si la escena aún no está montada: es fuera del shell).
9. `ErrorBoundary`, `NotFound` `#0a0a0c` minHeight 100vh → transparente / escena.

Páginas (raíces o paneles grandes):
10. `pages/Notebook/index.tsx:744,752` modos focus/fullscreen `position:fixed; background:C.bg` → superficie `rgba(11,17,34,.78)` sobre la escena (es un overlay deliberado; no opaco).
11. `pages/Settings/index.tsx:158` nav lateral `#0d0d0f` → glass.
12. `pages/Replay/index.tsx:144` panel lateral `var(--bg2)` → glass.
13. `pages/Auth/AuthShell.tsx` `#0a0a0a` / `#111113`, `pages/OnboardingPage.tsx` `C.bg` → Fase 4.
14. Tarjetas sólidas `#111113` / `var(--card)` en decenas de componentes (DailyFlowWidget, StreaksPanel, modales, etc.) → se vuelven `Card` glass. `--card`/`--bg2` se remapean a valores glass para que lo no tocado mejore automáticamente.
15. Inputs `#0d0d0f` (`inp` en PropFirms/Simulator/AccountModals…) → `--glass-inner`.

Prueba requerida en Fase 1: captura con la escena visible a través de toda la pila + medición por `elementFromPoint` de que ningún ancestro de las tarjetas pinta fondo opaco.

---

## 3. Componentes

**Nuevos** (`src/components/noche/` o `src/ui/` — se decide al crear; todos tipados, sin innerHTML):
- `NocheScene` — capa fija única en `AppLayout` (no remonta), `<img>`/div con `noche.webp` precargado (`<link rel=preload>` en `index.html`), cámara por sección (`CAM` de app.js: dash `0%,13%`, flow `2.5%,2%`, day `-2%,0%`, prop `1%,-3%`, rep `-3%,2%`, note `3%,-1%`; `--pz` 1.04 en dashboard, 1.13 resto), overlay degradado en Dashboard / `rgba(3,6,16,.46)` resto, transición 1.8s `--ease`. Secciones sin cámara propia (Más) usan `note`/`rep` alternos.
- `TopBar` + `Dock` (pill medido, 600ms; tooltip + aria-label; aria-current) + `MorePopover`.
- `SectionTabs` (segmented bajo el título para Diario y Reportes; navega entre rutas existentes).
- `PageTransition` (AnimatePresence + `<Routes location key=sección>`; salida 200ms fade+up 8px, scroll top; última pestaña gana).
- `Reveal` (index, 850ms, 60ms stagger, cap 12; solo en navegación).
- `CountUp` (rAF → ref, 1.5s expo out, delay = stagger de su tarjeta, 0 en primera vista, old→new en cambio, termina en el valor formateado exacto; reduced-motion = final inmediato). Sustituye a `UI/AnimatedNumber` progresivamente.
- `Ring`, `LineDraw` (wrapper para Recharts o SVG propio), `GrowBar`, `CheckDraw`.
- `Segmented`, `PageHeader`, `EmptyState`.

**Reutilizar y reestilizar** (mismas props para no romper llamadas): `UI/Card`, `UI/Button`, `UI/Modal` (portal, rise 40px + scale, backdrop blur), `UI/Input`, `UI/Select`, `UI/Toggle`, `UI/Tabs`, `UI/Badge` (quitar alias `green`), `UI/ConfirmDialog`, `UI/ProgressBar`, `UI/ProgressCircle`, `UI/StatCard`.
**No tocar**: `UI/LogoMark` (logo), diseños de las 6 PnL cards exportables (`components/PnLCard/*`).
**Código muerto a borrar en Fase 4**: `components/Layout/Layout.tsx`, `components/Layout/Sidebar.tsx`, `src/App.css`, `UI/BackgroundNoise` (tras sustituirlo).

Motion: añadir `motion` (única dependencia permitida). Hoy **no** está instalado.

---

## 4. Riesgos

1. **i18n (regla 5)** — react-i18next está montado (`src/i18n/i18n.ts`) pero **solo la chrome** (sidebar/topbar/menús) usa `t()`. **22 páginas y la mayoría de componentes tienen español hardcodeado.** Cumplir "todo string visible por i18n en ES y EN" en toda la app es un trabajo grande. Plan: cada pantalla que se rediseña en su fase pasa sus strings a `i18n` con ES+EN en ese mismo commit. Las páginas de marketing quedan fuera (ver §1). La Fase 1 lo hace para chrome nueva + Dashboard.
2. **Volumen de estilos inline** — ~2.970 objetos `style={{…}}` en 129 `.tsx`, 226 referencias a Syne/Space Grotesk, 25 a verde/`green`. Estrategia: tokens + remapeo de variables viejas (efecto global inmediato), luego pantalla a pantalla, y barrido con grep en Fase 4.
3. **Scroll y stacking** — pasar de `main overflow:auto` a scroll de documento afecta a: modales de página (ya se rompió una vez el stacking), `ScrollToTop`, Notebook (scroll largo y dnd), Replay. Regla: ningún wrapper con opacity/transform/filter; modales en portal; Reveal en las tarjetas, fuera de sortables de @dnd-kit.
4. **backdrop-filter** — límite ~12 elementos con blur en pantalla. Filas, tiles y celdas del calendario nunca llevan blur propio (usan `--glass-inner`).
5. **Recharts** — animaciones "line draw 1.7s, luego área" no son nativas; se implementan con `strokeDasharray` sobre el path de Recharts o SVG propio para la curva acumulada. Puede llevar ajuste fino.
6. **Moneda** — la app usa EUR por defecto (`settings.currencySymbol`, `utils/format*.ts`); la referencia muestra `$`. Se respeta el formateador existente (regla 7).
7. **Móvil** — la app actual no es responsive (el sidebar de 210px ocupa la pantalla a 390px: ver `screens/before/phone-*.png`). Fase 1 lo resuelve en el shell; cada pantalla debe quedar sin scroll horizontal a 390.
8. **Contraste sobre nieve** — la nieve brillante está abajo (picos). Overlay degradado del Dashboard + oscurecimiento local sin caja; medir 4.5:1 en Fase 1.
9. **No hay tests** en el repo (ni runner). "Correr tests" = type check + build + Playwright propio. No se añade runner sin preguntar.
10. **Persistencia** — ningún cambio a stores, `name`, `version` ni migraciones. Si algo lo requiriera: parar y preguntar.
11. **Prod deep links** — Vercel no tiene rewrite SPA (`/dashboard` da 404 en recarga). Preexistente; fuera de alcance salvo que Erik quiera arreglarlo (afecta a la prueba "recargar y ver persistencia" solo en prod, no en dev).

---

## 5. Próximo paso

Revisar la vista previa de `redesign/noche` y decidir cuándo pasa a `main` (producción).

## Fase 1 — hecha, aprobada (2026-12-23)

Capturas en `screens/phase-1/` (`compare-*.png` junto a la referencia).

- Shell: escena, barra superior, dock, "Más", transiciones y Dashboard completo en ES/EN. `motion` no se ha usado: se desinstaló.
- Decisiones: "Todo" añadido a Hoy/Semana/Mes; en móvil, búsqueda, filtros, fechas, cuenta y ayuda viven en "Más"; los KPI conservan sus subtítulos.
- Comprobado con datos de prueba: añadir/editar/borrar + recarga, 0/1/101 trades, 1440 y 390, reduced motion, sin errores de consola, máx. 9 blurs en pantalla, contraste AA.
- Las demás pantallas solo han heredado escena, tipografía y cabecera; su contenido se rehace en las fases 2–4. Los modales siguen con el diseño antiguo y en español.

### Bug anterior al rediseño: fechas en UTC
`toISOString().slice(0,10)` sobre medianoche local devuelve el día anterior en zonas UTC+.
- `dateRangeStore.ts` (`iso`): "Mes" y "Semana" incluyen un día de más (prueba: +€7,438 frente a +€6,761 del calendario).
- `pages/Calendar/index.tsx` (`iso`): cada trade se pinta un día más tarde.
- Mismo patrón en `calendarStore`, `AddTradeModal`, `Journal`, `recap`, `streaks`, `milestones`, `calculations`: por revisar.
Sin tocar (regla 7): espera decisión.

## Fase 2: notas

- **Radar de Daily Flow**: cinco ejes con datos que ya se guardan (ánimo, checklist, reglas, ejecución, energía). Los del prototipo (sueño, calma, foco, paciencia, energía) necesitan un campo nuevo en el store: pendiente de permiso.
- **Eventos del calendario** creados antes del arreglo de fechas pueden estar guardados un día antes. No se tocan los datos; ahora se pueden editar.
- **Trades en móvil**: entrada, salida y R:R se ven en el detalle, no en la fila.
- **Editar un trade** ya no lo mueve a la fase actual de la cuenta, ni borra stop, TP y tipo de salida.
- **Con aspecto antiguo todavía**: PnL Card, TRACE Score y avisos (toasts). Fase 4.

## Fase 3: Prop Firms, Reportes y Notebook (2026-12-24)

- **Prop Firms**: cuatro totales sobre la escena, tarjetas con fases, objetivo y margen de drawdown (rojo por debajo del 30 %).
- **Reportes**: cinco pestañas; tocar una barra o un punto actualiza el panel lateral. PDF en claro.
- **Notebook**: lista, colecciones y metas a la izquierda; nota a la derecha. Propiedades, metas y adjuntos van al pie de la nota ("Detalles").
- **Guardado de notas arreglado**: editar título y texto seguidos, o cambiar de nota antes de 0,9 s, perdía el primer cambio. Ahora se juntan y se guardan también al salir.
- **Enter** al final de un párrafo crea un bloque nuevo (en medio, o con Mayús, salto de línea): así "/" abre el menú de bloques.
- **Portadas verdes, moradas y naranjas** ya guardadas se muestran en azul; el dato guardado no cambia.
- **Imagen de una nota**: ahora incluye portada, fotos y la tipografía, sin botones.
- Los textos que la app guarda en español (colecciones, plantillas, metas de ejemplo) se traducen solo al mostrarlos.

## Fase 4: todo lo demás y limpieza (2026-12-24)

- **Pantallas**: Progress Tracker, Simulador, Trade Replay, PnL Cards, Brokers, Ajustes, acceso, registro, onboarding y 404. Las seis cards exportables no se tocan.
- **Ventanas**: PnL Card, TRACE Score, planes, lista de TRACE IA, atajos, recap semanal, buscador, visor de imágenes, avisos, deshacer, cookies, bloqueo Pro y pantalla de error.
- **Importar CSV en Ajustes** solo contaba filas; ahora importa, con confirmación previa.
- **Ajustes que no hacían nada**: "Diseño por defecto" ofrecía cards retiradas (ahora las seis actuales) y "Números destacados" no cambiaba nada (ahora agranda las cifras principales).
- **Datos inventados retirados**: cifras de comunidad del onboarding y el registro, y la tarjeta Visa de ejemplo. El límite del plan gratuito se lee del plan (60, no 30).
- **Trade Replay**: las velas son ilustrativas y ahora lo dice.
- **Borrado**: 38 archivos del prototipo de julio que nada importaba, y su CSS.
- Fuera de alcance: páginas de marketing y legales (sin cambios salvo el aviso de cookies).
- Sin decidir: las cinco valoraciones del prototipo (sueño, calma, foco, paciencia, energía) no se han añadido.

### Repaso posterior: visor, deshacer y pantalla de error

- Deshacer el borrado de una operación recupera también sus notas vinculadas (antes se perdían).
- Borrar una operación o una cuenta muestra un solo aviso, el de deshacer.
- Visor de capturas: botones visibles sobre imágenes claras, icono de descarga propio y Tab recorre los botones.
