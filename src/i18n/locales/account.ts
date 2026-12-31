/* Settings, sign in, onboarding, global dialogs. */
type Dict = Record<string, string>;
export const accountEs = {
  set: {
    nav: 'Secciones de ajustes', changelog: 'Últimos cambios', soon: 'Próximamente', unsaved: 'Tienes cambios sin guardar', discard: 'Descartar', saved: 'Cambios guardados',
    sub: { profile: 'Gestiona tu información personal.', appearance: 'Personaliza cómo se ve TRACE.', trading: 'Valores por defecto para tus operaciones.', plan: 'Gestiona tu suscripción.', notifications: 'Decide qué avisos quieres recibir.', language: 'Idioma, números y fechas.', security: 'Protege el acceso a tu cuenta.', data: 'Exporta o importa tus datos.', danger: 'Acciones irreversibles. Procede con cuidado.' },
    r: {
      photo: ['Foto de perfil', 'Se muestra en el menú y al exportar reportes.'], name: ['Nombre', 'Cómo apareces en TRACE.'], email: ['Email', 'Se usa para iniciar sesión.'], tz: ['Zona horaria', 'Afecta a fechas y horas mostradas.'],
      accent: ['Color principal', 'Se aplica a botones, gráficos y resaltados.'], compact: ['Modo compacto', 'Reduce el espacio en tablas y listas.'], density: ['Densidad', 'Espacio general de la interfaz.'], big: ['Números destacados', 'Muestra las cifras principales en grande.'], party: ['Celebraciones visuales', 'Confeti al alcanzar hitos: pasar una evaluación, rachas y más.'],
      cardV: ['Diseño por defecto', 'Se preselecciona al generar una PnL Card.'], cardF: ['Formato por defecto', 'Vertical para stories o cuadrado.'], handle: ['Tu @handle', 'Tu identificador público en la card.'], suggest: ['Sugerir cards en trades destacados', 'Propone compartir cuando registras un récord o un gran trade.'],
      size: ['Tamaño de cuenta', 'Para calcular el % de rendimiento y el drawdown.'], daily: ['Límite de pérdida diaria', 'Te avisa cuando llegues al límite.'], fee: ['Comisión por defecto', 'Se rellena sola al añadir una operación.'], mult: ['Multiplicador', 'Multiplicador estándar del contrato.'], cur: ['Moneda', 'Para todos los importes.'], mode: ['Modo de entrada', 'PnL directo (rápido) o cálculo automático (detallado).'],
      risk: ['Alertas de riesgo', 'Avisos cuando te acerques a tu pérdida diaria.'], streak: ['Notificaciones de racha', 'Celebra los hitos de tu Progress Tracker.'], weekly: ['Resumen semanal', 'Un resumen de tu semana cada domingo. El envío por email aún no está activo.'], market: ['Alertas de mercado', 'Notificaciones de eventos económicos.'], sound: ['Sonidos de la interfaz', 'Sonidos sutiles al ganar un trade, completar la rutina o pasar una evaluación.'], aff: ['Mostrar descuentos de afiliados', 'TRACE tiene acuerdos con prop firms. Si lo desactivas, no verás los códigos de descuento.'],
      lang: ['Idioma', 'Idioma de la interfaz.'], num: ['Formato de números', 'Cómo se muestran las cantidades.'], date: ['Formato de fecha', 'Cómo se muestran las fechas.'],
      pass: ['Cambiar contraseña', 'Actualiza tu contraseña regularmente.'], sess: ['Sesiones activas', 'Dispositivos con la sesión iniciada.'], twofa: ['Autenticación en dos pasos', 'Añade una capa extra de seguridad.'],
      csv: ['Exportar operaciones', 'Descarga todas tus operaciones en CSV.'], json: ['Exportar copia completa', 'Operaciones, notas y configuración en JSON.'], imp: ['Importar CSV', 'Añade operaciones desde un archivo CSV.'],
      wipe: ['Borrar todos los datos', 'Elimina tus operaciones, notas y páginas de estrategia. Tu cuenta sigue activa.'], del: ['Eliminar cuenta', 'Elimina tu cuenta y todos sus datos permanentemente.'],
    } as Record<string, string[]>,
    upload: 'Subir imagen', photoOk: 'Foto actualizada', photoGone: 'Foto eliminada', change: 'Cambiar', later: 'Disponible próximamente',
    tz: { 'Europe/Madrid': 'Europa/Madrid', 'Europe/London': 'Europa/Londres', 'America/New_York': 'América/Nueva York', 'America/Chicago': 'América/Chicago', 'Asia/Tokyo': 'Asia/Tokio' } as Dict,
    color: 'Color {{c}}', custom: 'Color personalizado', comfortable: 'Cómoda', standard: 'Estándar', compact: 'Compacta', cards: 'PnL Cards', vertical: 'Vertical', square: 'Cuadrado', handlePh: '@tu_handle',
    direct: 'PnL directo', calc: 'Cálculo', setups: 'Setups y estrategias', newSetup: 'Nueva estrategia', rmSetup: 'Quitar {{v}}',
    month: 'Operaciones este mes', unlock: 'Actualiza a Pro para desbloquear todo', perks: ['Operaciones ilimitadas', 'Brokers', 'Analíticas', 'Exportación'], manage: 'Gestionar suscripción', renews: 'Se renueva el {{d}}', annual: 'Facturación anual', monthly: 'Facturación mensual', cancelPlan: 'Cancelar plan', bills: 'Historial de facturación', noBills: 'Aún no tienes facturas', plans: 'Ver planes',
    cancelT: '¿Cancelar el plan Pro?', cancelD: 'Volverás al plan Gratis.', cancelled: 'Plan cancelado',
    snd: { positive: 'Positivo', alert: 'Alerta', success: 'Completado' }, play: 'Escuchar: {{v}}', dmy: 'DD/MM/AAAA', mdy: 'MM/DD/AAAA', ymd: 'AAAA-MM-DD', numEs: '1.234,56 (España)', numUs: '1,234.56 (EE. UU.)', only: 'Solo este dispositivo',
    dlCsv: 'Descargar CSV', dlJson: 'Descargar JSON', csvOk: 'CSV exportado', jsonOk: 'JSON exportado', pick: 'Elegir archivo', wipeGo: 'Borrar datos', wipeT: '¿Borrar todos los datos?', wipeD: 'Esta acción no se puede deshacer. Escribe «{{w}}» para confirmar.', wipeW: 'borrar todo', wiped: 'Datos eliminados', delT: '¿Eliminar la cuenta?', delD: 'Escribe tu email ({{e}}) para confirmar la eliminación permanente.', delSoon: 'La eliminación de cuenta estará disponible próximamente', confirmL: 'Texto de confirmación',
  },
  au: {
    back: 'Volver al inicio', login: 'Iniciar sesión', logging: 'Iniciando…', in: 'Sesión iniciada', welcome: 'Bienvenido de vuelta', loginSub: 'Inicia sesión para acceder a tu cuenta.', email: 'Email', pass: 'Contraseña', forgot: '¿Olvidaste tu contraseña?', noAcc: '¿No tienes cuenta?', free: 'Comenzar gratis',
    register: 'Crear cuenta', regT: 'Crear cuenta gratis', regSub: 'Crea tu cuenta y empieza a mejorar hoy.', name: 'Nombre completo', pass2: 'Confirmar contraseña', min: 'Mínimo 6 caracteres', rep: 'Repite tu contraseña', mail: 'tu@email.com', creating: 'Creando…', create: 'Crear mi cuenta', created: 'Cuenta creada', has: '¿Ya tienes cuenta?',
    e: { name: 'Introduce tu nombre', email: 'Email inválido', confirm: 'Las contraseñas no coinciden', unknown: 'Error desconocido' }, msg: {} as Dict,
    reset: 'Recuperar contraseña', resetText: 'Todavía no se puede recuperar una contraseña. Tu cuenta se guarda solo en este navegador, así que nosotros tampoco podemos verla ni cambiarla. Mira si tu navegador la tiene guardada.', toLogin: 'Volver a iniciar sesión',
  },
  ob: {
    title: 'Bienvenido', hi: 'Bienvenido a TRACE', hiSub: 'La herramienta que los traders serios necesitan para mejorar de verdad.', start: 'Comenzar', next: 'Continuar', skip: 'Saltar', back: 'Atrás', finish: 'Ir a mi dashboard', later: 'Prefiero decidirlo después', step: 'Paso {{n}} de {{m}}',
    q: { experience: '¿Cuánto tiempo llevas operando?', markets: '¿En qué mercados operas?', challenge: '¿Cuál es tu mayor reto como trader?', propFirms: '¿Operas con prop firms?', goal: '¿Cuál es tu objetivo principal?', ai: '¿Te interesa TRACE IA?' },
    s: { markets: 'Puedes seleccionar varios', propFirms: 'Opcional. Selecciona las que uses para activar el Prop Firm Hub.', ai: 'Estamos preparando un coach virtual que analizará tu journal para darte insights personalizados.' },
    o: {} as Dict, ai: { high: 'Sí, muy interesado', highD: 'Notifícame cuando salga', medium: 'Me interesa, pero sin prisa', mediumD: 'Cuéntame cuando esté lista', none: 'No me interesa por ahora' },
  },
};

export const accountEn: typeof accountEs = {
  set: {
    nav: 'Settings sections', changelog: 'Latest changes', soon: 'Coming soon', unsaved: 'You have unsaved changes', discard: 'Discard', saved: 'Changes saved',
    sub: { profile: 'Manage your personal information.', appearance: 'Choose how TRACE looks.', trading: 'Default values for your trades.', plan: 'Manage your subscription.', notifications: 'Decide which alerts you want.', language: 'Language, numbers and dates.', security: 'Protect access to your account.', data: 'Export or import your data.', danger: 'These actions cannot be undone. Take care.' },
    r: {
      photo: ['Profile photo', 'Shown in the menu and on exported reports.'], name: ['Name', 'How you appear in TRACE.'], email: ['Email', 'Used to sign in.'], tz: ['Time zone', 'Affects the dates and times shown.'],
      accent: ['Main colour', 'Used on buttons, charts and highlights.'], compact: ['Compact mode', 'Less space in tables and lists.'], density: ['Density', 'Overall spacing of the interface.'], big: ['Large figures', 'Show the main numbers in a large size.'], party: ['Visual celebrations', 'Confetti for milestones: passing an evaluation, streaks and more.'],
      cardV: ['Default design', 'Preselected when you create a PnL card.'], cardF: ['Default format', 'Vertical for stories, or square.'], handle: ['Your @handle', 'Your public name on the card.'], suggest: ['Suggest cards on standout trades', 'Offers to share when you log a record or a great trade.'],
      size: ['Account size', 'Used for return % and drawdown.'], daily: ['Daily loss limit', 'Warns you when you reach the limit.'], fee: ['Default commission', 'Filled in when you add a trade.'], mult: ['Multiplier', 'Standard contract multiplier.'], cur: ['Currency', 'For every amount.'], mode: ['Entry mode', 'Direct PnL (fast) or automatic calculation (detailed).'],
      risk: ['Risk alerts', 'Warnings when you get close to your daily loss.'], streak: ['Streak notifications', 'Celebrate your Progress Tracker milestones.'], weekly: ['Weekly summary', 'A summary of your week every Sunday. Email delivery is not active yet.'], market: ['Market alerts', 'Economic event notifications.'], sound: ['Interface sounds', 'Subtle sounds when you win a trade, finish your routine or pass an evaluation.'], aff: ['Show affiliate discounts', 'TRACE has agreements with prop firms. Turn this off to hide discount codes.'],
      lang: ['Language', 'Interface language.'], num: ['Number format', 'How amounts are shown.'], date: ['Date format', 'How dates are shown.'],
      pass: ['Change password', 'Update your password regularly.'], sess: ['Active sessions', 'Devices signed in to your account.'], twofa: ['Two-step verification', 'Adds an extra layer of security.'],
      csv: ['Export trades', 'Download all your trades as CSV.'], json: ['Export full backup', 'Trades, notes and settings as JSON.'], imp: ['Import CSV', 'Add trades from a CSV file.'],
      wipe: ['Erase all data', 'Deletes your trades, notes and strategy pages. Your account stays active.'], del: ['Delete account', 'Permanently deletes your account and all its data.'],
    },
    upload: 'Upload image', photoOk: 'Photo updated', photoGone: 'Photo removed', change: 'Change', later: 'Available soon',
    tz: { 'Europe/Madrid': 'Europe/Madrid', 'Europe/London': 'Europe/London', 'America/New_York': 'America/New York', 'America/Chicago': 'America/Chicago', 'Asia/Tokyo': 'Asia/Tokyo' },
    color: 'Colour {{c}}', custom: 'Custom colour', comfortable: 'Roomy', standard: 'Standard', compact: 'Compact', cards: 'PnL Cards', vertical: 'Vertical', square: 'Square', handlePh: '@your_handle',
    direct: 'Direct PnL', calc: 'Calculated', setups: 'Setups and strategies', newSetup: 'New strategy', rmSetup: 'Remove {{v}}',
    month: 'Trades this month', unlock: 'Upgrade to Pro to unlock everything', perks: ['Unlimited trades', 'Brokers', 'Analytics', 'Export'], manage: 'Manage subscription', renews: 'Renews on {{d}}', annual: 'Billed yearly', monthly: 'Billed monthly', cancelPlan: 'Cancel plan', bills: 'Billing history', noBills: 'No invoices yet', plans: 'See plans',
    cancelT: 'Cancel the Pro plan?', cancelD: 'You will go back to the Free plan.', cancelled: 'Plan cancelled',
    snd: { positive: 'Positive', alert: 'Alert', success: 'Completed' }, play: 'Listen: {{v}}', dmy: 'DD/MM/YYYY', mdy: 'MM/DD/YYYY', ymd: 'YYYY-MM-DD', numEs: '1.234,56 (Spain)', numUs: '1,234.56 (US)', only: 'This device only',
    dlCsv: 'Download CSV', dlJson: 'Download JSON', csvOk: 'CSV exported', jsonOk: 'JSON exported', pick: 'Choose file', wipeGo: 'Erase data', wipeT: 'Erase all data?', wipeD: 'This cannot be undone. Type "{{w}}" to confirm.', wipeW: 'erase all', wiped: 'Data erased', delT: 'Delete your account?', delD: 'Type your email ({{e}}) to confirm permanent deletion.', delSoon: 'Account deletion will be available soon', confirmL: 'Confirmation text',
  },
  au: {
    back: 'Back to home', login: 'Sign in', logging: 'Signing in…', in: 'Signed in', welcome: 'Welcome back', loginSub: 'Sign in to open your account.', email: 'Email', pass: 'Password', forgot: 'Forgot your password?', noAcc: 'No account yet?', free: 'Start free',
    register: 'Create account', regT: 'Create your free account', regSub: 'Create your account and start improving today.', name: 'Full name', pass2: 'Confirm password', min: 'At least 6 characters', rep: 'Repeat your password', mail: 'you@email.com', creating: 'Creating…', create: 'Create my account', created: 'Account created', has: 'Already have an account?',
    e: { name: 'Enter your name', email: 'Invalid email', confirm: 'The passwords do not match', unknown: 'Unknown error' }, msg: { 'Ya existe una cuenta con ese email': 'An account with that email already exists', 'Email o contraseña incorrectos': 'Wrong email or password' },
    reset: 'Recover password', resetText: 'Passwords cannot be recovered yet. Your account is stored only in this browser, so we cannot see or change it either. Check whether your browser saved it.', toLogin: 'Back to sign in',
  },
  ob: {
    title: 'Welcome', hi: 'Welcome to TRACE', hiSub: 'The tool serious traders need to really improve.', start: 'Start', next: 'Continue', skip: 'Skip', back: 'Back', finish: 'Go to my dashboard', later: 'I will decide later', step: 'Step {{n}} of {{m}}',
    q: { experience: 'How long have you been trading?', markets: 'Which markets do you trade?', challenge: 'What is your biggest challenge as a trader?', propFirms: 'Do you trade with prop firms?', goal: 'What is your main goal?', ai: 'Interested in TRACE IA?' },
    s: { markets: 'You can pick several', propFirms: 'Optional. Pick the ones you use to turn on the Prop Firm Hub.', ai: 'We are preparing a virtual coach that will read your journal and give you personal insights.' },
    o: {
      'Menos de 1 año': 'Less than 1 year', 'Estoy empezando a entender los mercados': 'I am starting to understand the markets', '1 a 3 años': '1 to 3 years', 'Ya tengo estrategia, busco consistencia': 'I have a strategy and want consistency', '3 a 5 años': '3 to 5 years', 'Soy rentable pero quiero escalar': 'I am profitable and want to scale', 'Más de 5 años': 'More than 5 years', 'Trader avanzado o prop firm': 'Advanced or prop firm trader',
      Futuros: 'Futures', Acciones: 'Stocks', Opciones: 'Options', 'Índices CFD': 'CFD indices',
      'Psicología y disciplina': 'Psychology and discipline', 'FOMO, revenge trading, salir antes de tiempo': 'FOMO, revenge trading, exiting too early', 'Gestión del riesgo': 'Risk management', 'Tamaño de posición, stop loss, drawdown': 'Position size, stop loss, drawdown', 'Encontrar y ejecutar setups': 'Finding and executing setups', 'Identificar entradas de calidad con consistencia': 'Spotting quality entries consistently', 'Analizar mis resultados': 'Analysing my results', 'No sé qué está funcionando y qué no': 'I do not know what works and what does not',
      'Ser consistente mes a mes': 'Be consistent month after month', 'Resultados estables, sin grandes rachas negativas': 'Steady results, no big losing streaks', 'Pasar una evaluación Prop Firm': 'Pass a prop firm evaluation', 'Escalar mi cuenta': 'Scale my account', 'Tengo edge, quiero aumentar el tamaño': 'I have an edge and want more size', 'Vivir del trading': 'Trade for a living', 'Mi objetivo final es esto como profesión': 'My end goal is to do this as a job',
      Otra: 'Another one', 'No está en la lista': 'Not on the list',
    },
    ai: { high: 'Yes, very interested', highD: 'Tell me when it is out', medium: 'Interested, no rush', mediumD: 'Tell me when it is ready', none: 'Not interested for now' },
  },
};
