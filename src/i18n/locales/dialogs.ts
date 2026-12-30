/* Global dialogs: PnL card, TRACE Score, plans, waitlist, shortcuts, weekly recap, search, cookies, crash screen. */
type Dict = Record<string, string>;
export const dialogsEs = {
  undoMsg: {} as Dict,
  pc: {
    kind: 'Qué quieres crear', image: 'Imagen', video: 'Vídeo', curve: 'Mostrar mi curva real', curveHint: 'Tu PnL real del mes hasta este trade, sin cifras.', curveNo: 'Necesita {{n}} operaciones hasta este trade.', curveHintLast: 'El mes acaba de empezar: es el PnL real de tus últimas {{n}} operaciones, sin cifras.', curveLast: 'Últimos {{n}} trades', curveLabel: 'PnL del mes',
    vMake: 'Crear vídeo', vBusy: 'Creando vídeo…', vAgain: 'Ver otra vez', vInfo: '{{s}} segundos, sin sonido', vPreview: 'Vista previa del vídeo: {{v}}', vOk: 'Vídeo descargado', vSave: 'Guardar', vErr: 'No se pudo crear el vídeo. Puedes descargar la imagen.', vHidden: 'El vídeo se paró al cambiar de pestaña. Inténtalo otra vez y espera aquí.', vNo: 'Este navegador no puede crear vídeos MP4 que sirvan para Instagram o TikTok. Prueba con la última versión de Chrome, Edge o Safari, o descarga la imagen.',
    title: 'Generar PnL Card', preview: 'Se descarga en alta resolución', format: 'Formato', square: 'Cuadrado 1:1', vertical: 'Vertical 9:16', design: 'Diseño', show: 'Qué mostrar',
    pct: 'PnL en %', setup: 'Setup o estrategia', rr: 'R:R real', session: 'Sesión', score: 'TRACE Score del día', streak: 'Racha activa', account: 'Cuenta o prop firm', date: 'Fecha exacta', qr: 'Código QR (traceetx.com)', handle: 'Mostrar {{h}}',
    note: 'Nota corta (opcional)', notePh: 'Mi mejor entrada del mes', dl: 'Descargar imagen', busy: 'Generando imagen…', copy: 'Copiar', share: 'Compartir', shareT: 'Mi trade en TRACE', ok: 'PnL Card descargada', copied: 'Imagen copiada', saved: 'Imagen descargada', err: 'Error al generar la imagen. Inténtalo de nuevo.',
  },
  ts: {
    title: 'Cómo se calcula tu TRACE Score', sub: '6 dimensiones que miden tu evolución como trader.', now: 'Valor actual', tip: 'Cómo mejorar', total: 'Total',
    bestDay: '{{n}} en tu mejor día', habit: '{{a}} rutina, racha de {{b}} días',
    d: {
      winRate: ['Win rate', 'Tu porcentaje de operaciones ganadoras dividido entre 60%, por 25 puntos. Alcanzas el máximo con un win rate del 60% o superior.', 'Prioriza tu setup de mayor probabilidad y evita entradas exploratorias que bajan tu media.'],
      pf: ['Profit factor', 'Ganancia bruta entre pérdida bruta, dividido entre 2.0, por 20 puntos. Máximo con un profit factor de 2.0 o más.', 'Corta las pérdidas antes y deja correr los ganadores.'],
      discipline: ['Disciplina', 'Promedio de: operaciones con stop respetado, operaciones según tu plan y días dentro de tu límite de pérdida diaria.', 'Respeta siempre el stop inicial y cierra la sesión al tocar tu límite de pérdida diaria.'],
      consistency: ['Consistencia', 'Penaliza si un solo día concentra más del 30% de tus ganancias. Cuanto más repartidas, mayor la puntuación.', 'Busca beneficios repartidos entre sesiones en vez de depender de un único día extraordinario.'],
      rr: ['R:R', 'Tu R:R medio realizado dividido entre 2R, por 15 puntos. Máximo con una media de 2R o más.', 'Sube el objetivo de tus mejores entradas: con 2R de media el sistema tolera un win rate menor.'],
      habit: ['Hábito', 'Combina tu constancia con la rutina diaria (60%) y tu racha de días rentables (40%).', 'Completa tu rutina cada día operado: la constancia es lo que compone resultados a largo plazo.'],
    } as Record<string, string[]>,
  },
  up: {
    title: 'Elige tu plan', cycle: 'Facturación', monthly: 'Mensual', annual: 'Anual', save: 'Ahorra hasta un {{n}} %', mo: '/mes', billed: 'Facturado €{{n}} al año', free: 'Sin permanencia', popular: 'Más popular', choose: 'Elegir {{p}}', welcome: 'Bienvenido al plan {{p}}', founder: '¿Te interesa la oferta Fundador?', more: 'Ver más',
    pro: ['Operaciones ilimitadas', 'Analíticas avanzadas completas', 'Trade Replay y brokers', 'Notebook y multicuenta', 'Todos los PnL Cards', 'Niebla, Cristal y rotación'], ai: ['Todo lo de Pro', 'TRACE IA, incluida cuando salga', 'Simulador Monte Carlo', 'Perfil público'],
  },
  wl: { title: 'Lista de espera de TRACE IA', text: 'Te avisaremos por email en cuanto el coach virtual esté disponible. Sin spam.', go: 'Avísame', ok: 'Te avisaremos en cuanto TRACE IA esté disponible' },
  sc: { title: 'Atajos de teclado', add: 'Añadir operación', find: 'Buscar', dash: 'Ir al Dashboard', journal: 'Ir al Diario', trades: 'Ir a Operaciones', note: 'Ir al Notebook', set: 'Abrir Ajustes', quick: 'Registro rápido', day: 'Abrir o cerrar el panel del día', hide: 'Ocultar o mostrar el dinero', esc: 'Cerrar cualquier ventana', help: 'Abrir esta ventana' },
  wr: {
    title: 'Tu semana', range: 'Del {{a}} al {{b}}', days: '{{count}} días operados', days_one: '1 día operado', net: 'PnL neto de la semana', vs: '{{p}} frente a la semana anterior', noPrev: 'Sin datos de la semana anterior', best: 'Tu mejor trade', worst: 'Tu peor trade', bestDay: 'Día más productivo', worstDay: 'Día más difícil', none: 'Sin operaciones', noSetup: 'Sin setup', see: 'Ver detalles',
    wr: 'Win rate', pf: 'Profit factor', wl: 'Media G/P', n: 'Trades', beh: 'Comportamiento', routine: 'Rutina de la semana', img: 'Copiar como imagen', pdf: 'Descargar PDF', share: 'Compartir', shareT: 'Mi semana en TRACE', printing: 'Abriendo vista de impresión…', shared: 'Compartido', err: 'No se pudo generar la imagen',
    i: { session: 'Operaste sobre todo en la sesión de {{v}} ({{n}} de {{m}} operaciones)', setup: 'Tu mejor setup esta semana: {{v}}, con {{p}} en {{n}} trades', tag: 'Error más frecuente: {{v}}, en {{n}} trades', routine: 'Cumpliste tu checklist {{n}} de 7 días esta semana' },
    c: { head: 'Tu semana en TRACE', best: 'Mejor trade', worst: 'Peor trade', foot: 'Tu journal de trading' },
  },
  cp: {
    ph: 'Buscar acciones, páginas, trades…', none: 'Sin resultados para “{{q}}”', label: 'Buscador', res: 'Resultados', accent: 'Color principal', noTitle: 'Sin título',
    g: { recent: 'Recientes', actions: 'Acciones', theme: 'Apariencia', trades: 'Trades', notes: 'Notas', accounts: 'Cuentas' },
    a: { add: 'Añadir operación', note: 'Nueva nota', payout: 'Registrar payout', recap: 'Generar recap semanal', dash: 'Ir al Dashboard', flow: 'Ir a Daily Flow', cal: 'Ir al calendario', journal: 'Ir al diario', trades: 'Ir a operaciones', book: 'Ir al Notebook', rep: 'Ir a reportes', prog: 'Ir a Progress Tracker', prop: 'Ir a Prop Firms', sim: 'Ir al simulador', replay: 'Ir a Trade Replay', gal: 'Ir a PnL Cards', brk: 'Ir a brokers', last: 'Generar PnL Card del último trade', card: 'Generar PnL Card personalizada', set: 'Ajustes', accent: 'Cambiar color principal', compactOn: 'Activar modo compacto', compactOff: 'Desactivar modo compacto', soundOn: 'Activar sonidos', soundOff: 'Silenciar sonidos' },
  },
};

export const dialogsEn: typeof dialogsEs = {
  undoMsg: { 'Operación eliminada': 'Trade deleted', 'Evento eliminado': 'Event deleted', 'Meta eliminada': 'Goal deleted', 'Colección eliminada': 'Collection deleted', 'Nota eliminada': 'Note deleted', 'Cuenta eliminada': 'Account deleted' },
  pc: {
    kind: 'What to create', image: 'Image', video: 'Video', curve: 'Show my real curve', curveHint: 'Your real PnL this month up to this trade, with no amounts.', curveNo: 'Needs {{n}} trades up to this one.', curveHintLast: 'The month has just begun: this is the real PnL of your last {{n}} trades, with no amounts.', curveLast: 'Last {{n}} trades', curveLabel: 'Month PnL',
    vMake: 'Create video', vBusy: 'Creating video…', vAgain: 'Watch again', vInfo: '{{s}} seconds, no sound', vPreview: 'Video preview: {{v}}', vOk: 'Video downloaded', vSave: 'Save', vErr: 'The video could not be created. You can download the image.', vHidden: 'The video stopped when you changed tab. Try again and stay here.', vNo: 'This browser cannot create MP4 videos that work on Instagram or TikTok. Try the latest Chrome, Edge or Safari, or download the image.',
    title: 'Create PnL card', preview: 'Downloads in high resolution', format: 'Format', square: 'Square 1:1', vertical: 'Vertical 9:16', design: 'Design', show: 'What to show',
    pct: 'PnL in %', setup: 'Setup or strategy', rr: 'Real R:R', session: 'Session', score: "Day's TRACE Score", streak: 'Active streak', account: 'Account or prop firm', date: 'Exact date', qr: 'QR code (traceetx.com)', handle: 'Show {{h}}',
    note: 'Short note (optional)', notePh: 'My best entry this month', dl: 'Download image', busy: 'Creating image…', copy: 'Copy', share: 'Share', shareT: 'My trade on TRACE', ok: 'PnL card downloaded', copied: 'Image copied', saved: 'Image downloaded', err: 'Could not create the image. Try again.',
  },
  ts: {
    title: 'How your TRACE Score works', sub: '6 dimensions that measure your progress as a trader.', now: 'Current value', tip: 'How to improve', total: 'Total',
    bestDay: '{{n}} on your best day', habit: '{{a}} routine, {{b}}-day streak',
    d: {
      winRate: ['Win rate', 'Your share of winning trades divided by 60%, times 25 points. You reach the maximum at a 60% win rate or higher.', 'Put your most reliable setup first and skip exploratory entries that lower your average.'],
      pf: ['Profit factor', 'Gross profit over gross loss, divided by 2.0, times 20 points. Maximum at a profit factor of 2.0 or more.', 'Cut losses sooner and let winners run.'],
      discipline: ['Discipline', 'Average of: trades with the stop respected, trades by your plan, and days within your daily loss limit.', 'Always respect the first stop and end the session when you hit your daily loss limit.'],
      consistency: ['Consistency', 'Loses points when a single day holds more than 30% of your profits. The more spread out, the higher the score.', 'Aim for profits spread across sessions instead of relying on one extraordinary day.'],
      rr: ['R:R', 'Your average realised R:R divided by 2R, times 15 points. Maximum at an average of 2R or more.', 'Raise the target of your best entries: at 2R on average, a lower win rate is enough.'],
      habit: ['Habit', 'Combines how steadily you follow your daily routine (60%) and your streak of profitable days (40%).', 'Finish your routine every day you trade: steadiness is what compounds over time.'],
    },
  },
  up: {
    title: 'Choose your plan', cycle: 'Billing', monthly: 'Monthly', annual: 'Yearly', save: 'Save up to {{n}}%', mo: '/month', billed: 'Billed €{{n}} a year', free: 'No commitment', popular: 'Most popular', choose: 'Choose {{p}}', welcome: 'Welcome to the {{p}} plan', founder: 'Interested in the Founder offer?', more: 'See more',
    pro: ['Unlimited trades', 'Full advanced analytics', 'Trade Replay and brokers', 'Notebook and multi-account', 'Every PnL card', 'Niebla, Cristal and rotation'], ai: ['Everything in Pro', 'TRACE IA, included at launch', 'Monte Carlo simulator', 'Public profile'],
  },
  wl: { title: 'TRACE IA waitlist', text: 'We will email you as soon as the virtual coach is available. No spam.', go: 'Notify me', ok: 'We will let you know as soon as TRACE IA is available' },
  sc: { title: 'Keyboard shortcuts', add: 'Add trade', find: 'Search', dash: 'Go to Dashboard', journal: 'Go to Journal', trades: 'Go to Trades', note: 'Go to Notebook', set: 'Open Settings', quick: 'Quick log', day: 'Open or close the day panel', hide: 'Hide or show money', esc: 'Close any window', help: 'Open this window' },
  wr: {
    title: 'Your week', range: '{{a}} to {{b}}', days: '{{count}} trading days', days_one: '1 trading day', net: 'Net PnL this week', vs: '{{p}} against the previous week', noPrev: 'No data for the previous week', best: 'Your best trade', worst: 'Your worst trade', bestDay: 'Most productive day', worstDay: 'Hardest day', none: 'No trades', noSetup: 'No setup', see: 'See details',
    wr: 'Win rate', pf: 'Profit factor', wl: 'Avg W/L', n: 'Trades', beh: 'Behaviour', routine: "This week's routine", img: 'Copy as image', pdf: 'Download PDF', share: 'Share', shareT: 'My week on TRACE', printing: 'Opening print view…', shared: 'Shared', err: 'Could not create the image',
    i: { session: 'You mostly traded the {{v}} session ({{n}} of {{m}} trades)', setup: 'Your best setup this week: {{v}}, with {{p}} over {{n}} trades', tag: 'Most common mistake: {{v}}, in {{n}} trades', routine: 'You finished your checklist {{n}} of 7 days this week' },
    c: { head: 'Your week on TRACE', best: 'Best trade', worst: 'Worst trade', foot: 'Your trading journal' },
  },
  cp: {
    ph: 'Search actions, pages, trades…', none: 'No results for “{{q}}”', label: 'Search', res: 'Results', accent: 'Main colour', noTitle: 'Untitled',
    g: { recent: 'Recent', actions: 'Actions', theme: 'Appearance', trades: 'Trades', notes: 'Notes', accounts: 'Accounts' },
    a: { add: 'Add trade', note: 'New note', payout: 'Log payout', recap: 'Create weekly recap', dash: 'Go to Dashboard', flow: 'Go to Daily Flow', cal: 'Go to calendar', journal: 'Go to journal', trades: 'Go to trades', book: 'Go to Notebook', rep: 'Go to reports', prog: 'Go to Progress Tracker', prop: 'Go to Prop Firms', sim: 'Go to simulator', replay: 'Go to Trade Replay', gal: 'Go to PnL Cards', brk: 'Go to brokers', last: 'Create PnL card for the last trade', card: 'Create custom PnL card', set: 'Settings', accent: 'Change main colour', compactOn: 'Turn on compact mode', compactOff: 'Turn off compact mode', soundOn: 'Turn on sounds', soundOff: 'Mute sounds' },
  },
};
