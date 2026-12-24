/** Public pages other than the landing: prices, questions, features, brokers, roadmap, news, legal. */
export const publicEs = {
  pub: {
    legal: { updated: 'Última actualización: {{d}}', onlyEs: 'Este texto solo está disponible en español.' },
    price: {
      title: 'Precios', sub: 'Empieza gratis y cambia de plan cuando lo necesites. Sin permanencia.', compare: 'Qué incluye cada plan', feature: 'Función', qa: 'Preguntas sobre los precios', no: 'No incluido',
      free: ['{{trades}} operaciones al mes', 'Dashboard, calendario y diario', 'Daily Flow y rachas', 'Notebook con {{folders}} colecciones', 'Registro de operaciones'],
      freeOff: ['Seguimiento de cuentas de fondeo', 'Analíticas avanzadas', 'Importación CSV', 'Trade Replay', 'Color personalizable', 'Simulador'],
      pro: ['Operaciones ilimitadas', 'Seguimiento de cuentas de fondeo', 'Notebook ilimitado', 'Analíticas avanzadas completas', 'Progress Tracker completo', 'Trade Replay', 'Una operación en varias cuentas', 'Todas las PnL Cards', 'Color personalizable', 'Importación CSV, exportación CSV y JSON', 'Soporte prioritario', 'Conexión con brokers, cuando esté lista'],
      proOff: ['TRACE IA', 'Simulador Monte Carlo', 'Mapa de mejores horas'],
      ai: ['Todo lo de Pro', 'TRACE IA a principios de 2027, sin coste extra', 'Simulador Monte Carlo', 'Mapa de tus mejores horas', 'Análisis entre firmas', 'Acceso anticipado a lo nuevo', 'Perfil público, más adelante'],
      looksFree: 'Aspecto Noche', looksPro: 'Niebla, Cristal y rotación',
      table: [
        ['Operaciones', '{{trades}} al mes', 'Ilimitadas', 'Ilimitadas'], ['Notebook', '{{folders}} colecciones', 'Ilimitado', 'Ilimitado'], ['Analíticas', 'Básicas', 'Completas', 'Completas'], ['Progress Tracker', 'Básico', 'Completo', 'Completo'],
        ['Seguimiento de cuentas de fondeo', '-', '+', '+'], ['Importación CSV', '-', '+', '+'], ['Trade Replay', '-', '+', '+'], ['Una operación en varias cuentas', '-', '+', '+'], ['Color personalizable', '-', '+', '+'], ['Exportación', '-', 'CSV y JSON', 'CSV y JSON'], ['Todas las PnL Cards', '-', '+', '+'], ['Conexión con brokers', '-', 'En camino', 'En camino'], ['Soporte', 'Estándar', 'Prioritario', 'Prioritario'],
        ['TRACE IA', '-', '-', 'Principios de 2027'], ['Simulador Monte Carlo', '-', '-', '+'], ['Mapa de mejores horas', '-', '-', '+'], ['Análisis entre firmas', '-', '-', '+'], ['Perfil público', '-', '-', 'Más adelante'],
      ],
      founder: ['Acceso Pro AI de por vida, con un solo pago', 'Insignia de Fundador', 'Canal privado en Discord con ETX', 'Voto en el roadmap'],
      list: [
        ['¿Por qué dos planes Pro?', 'Pro te da todas las herramientas de journal y análisis del día a día. Pro AI añade el simulador Monte Carlo, el análisis entre firmas y TRACE IA cuando salga.'],
        ['¿Cuándo estará disponible TRACE IA?', 'Está prevista para principios de 2027. Irá incluida en Pro AI sin coste extra.'],
        ['¿Qué es la oferta Founder?', 'Un pago único de {{v}} que te da Pro AI para siempre. Solo hay {{n}} plazas.'],
        ['¿Puedo cambiar de Pro a Pro AI más tarde?', 'Sí, desde Ajustes, en Plan y facturación.'],
        ['¿Qué pasa si cancelo?', 'Mantienes el acceso hasta el final del periodo pagado y luego vuelves al plan Gratis. Tus datos no se pierden.'],
        ['¿Hay reembolso?', '14 días naturales de reembolso completo tras la primera compra, por el derecho de desistimiento de la UE. Founder también los incluye.'],
      ],
    },
    faq: {
      title: 'Preguntas frecuentes', sub: 'Todo lo que necesitas saber sobre TRACE.', search: 'Buscar una pregunta', cats: 'Temas', none: 'No hay resultados para «{{q}}».',
      list: [
        ['General', [
          ['¿Qué es TRACE?', 'Un journal de trading en español para cuentas de fondeo. Registras tus operaciones, analizas tus patrones y ves qué cambiar.'],
          ['¿Para quién es TRACE?', 'Para traders intradía de futuros, acciones, forex y cripto que quieren llevar un registro serio de sus operaciones.'],
          ['¿En qué se diferencia de otros journals?', 'Está hecho en español por un trader que opera con prop firms, y sigue tus cuentas desde la fase 1 hasta el payout. También tiene Daily Flow y TRACE Score.'],
          ['¿Qué es TRACE IA?', 'Un asistente que leerá tu historial para responder a tus preguntas, revisar tu día y encontrar patrones. Está prevista para principios de 2027 e irá incluida en Pro AI.'],
          ['¿TRACE IA me dará señales o predicciones?', 'No. Analiza tus operaciones y tus patrones. No predice el mercado ni da señales de compra o venta.'],
          ['¿Mis datos se compartirán con proveedores de IA?', 'Hoy no, porque TRACE IA todavía no existe. Cuando salga, solo se enviará lo necesario para cada consulta y te lo explicaremos antes de que la uses.'],
        ]],
        ['Funciones', [
          ['¿Cómo registro mi primera operación?', 'Pulsa el botón Trade, arriba a la derecha. Escribe el símbolo, la dirección y los precios, y TRACE calcula el resto.'],
          ['¿Qué es el TRACE Score?', 'Una puntuación de 0 a 100 que combina win rate, profit factor, disciplina, consistencia, R:R y hábito.'],
          ['¿Puedo importar operaciones antiguas?', 'Sí, con Pro. En Ajustes, en Datos y exportación, puedes importar un CSV con tu historial.'],
          ['¿Cómo funciona el Progress Tracker?', 'Marcas tus hábitos, mantienes la racha y defines objetivos. Un mapa del año te enseña tu constancia.'],
        ]],
        ['Pagos y planes', [
          ['¿Puedo cambiar de plan en cualquier momento?', 'Sí. Puedes subir de plan o cancelar desde Ajustes.'],
          ['¿Qué pasa si cancelo mi plan Pro?', 'Mantienes el acceso Pro hasta el final del periodo pagado. Después vuelves al plan Gratis y tus datos no se pierden.'],
          ['¿Hay periodo de prueba de Pro?', 'El plan Gratis no caduca y no pide tarjeta. Cuando necesites más, puedes pasar a Pro.'],
          ['¿Cómo se factura el plan anual?', 'Se cobra una vez al año: {{total}} en Pro, que equivale a {{month}} al mes, un {{save}} % menos que pagando mes a mes.'],
        ]],
        ['Datos y privacidad', [
          ['¿Dónde se guardan mis datos?', 'En tu navegador, en este dispositivo. Todavía no se sincronizan con otros. Con Pro puedes exportar una copia desde Ajustes.'],
          ['¿Pueden ver mis trades otros usuarios?', 'No. Tus datos son privados.'],
          ['¿Puedo borrar mis datos?', 'Sí. En Ajustes, en Zona de peligro, puedes borrar todos tus datos cuando quieras.'],
        ]],
        ['Soporte', [
          ['¿Cómo contacto con soporte?', 'Escríbenos a {{mail}}. Los planes Pro tienen prioridad.'],
          ['¿Hay app móvil?', 'TRACE funciona en el navegador, tanto en el móvil como en el ordenador.'],
        ]],
      ],
    },
    feat: {
      title: 'Todo lo que hace TRACE', sub: 'Cada herramienta está pensada para que mejores como trader, no para llenar la pantalla de gráficos.', prop: 'Para cuentas de fondeo', propP: 'Herramientas para quien opera evaluaciones y cuentas fondeadas.', soon: 'A principios de 2027', road: 'Ver el roadmap',
      cards: {
        diario: ['Un diario que calcula por ti', 'Añade la operación al cerrarla. TRACE calcula el PnL, el R:R y las comisiones.', ['Dos modos de registro', 'Cálculos automáticos', 'Capturas, notas y emociones por operación']],
        metricas: ['Tus números, claros', 'Win rate, profit factor, drawdown y racha, al día con cada operación.', ['Dashboard con tus métricas clave', 'Filtros por fecha, sesión y setup', 'Comparación entre periodos']],
        score: ['Un número que lo resume', 'El TRACE Score va de 0 a 100 y combina win rate, profit factor, disciplina, consistencia, R:R y hábito.', ['Seis dimensiones', 'Ves qué dimensión te frena', 'Se actualiza con tus operaciones']],
        progress: ['Constancia día a día', 'Hábitos, racha, objetivos y un mapa del año con tu progreso.', ['Checklist diario a tu medida', 'Racha actual y mejor racha', 'Objetivos con seguimiento']],
        notebook: ['Notas unidas a tus operaciones', 'Un notebook dentro de la app para tus estrategias, revisiones y reflexiones.', ['{{folders}} colecciones en Gratis, ilimitadas en Pro', 'Etiquetas y búsqueda', 'Imágenes y formato']],
        replay: ['Vuelve a ver cada operación', 'Tu entrada, salida, stop y objetivo en un gráfico, con los datos al lado.', ['Recorrido de la operación', 'Datos completos al lado', 'Paso entre operaciones']],
        firmas: ['Prop Firm Hub', 'Todas tus cuentas en un sitio: fase, costes, payouts y ROI real por firma.', ['Plantillas de TopStep, Apex, FTMO y más', 'Costes, resets y payouts', 'ROI y beneficio neto por firma']],
        simulador: ['Simulador Monte Carlo', 'Miles de escenarios con tus propias estadísticas para estimar si pasarías la evaluación.', ['Usa tus métricas reales', 'Probabilidad de pasar o de perder la cuenta', 'Curvas de equity']],
        horas: ['Tus mejores horas', 'Un mapa que cruza tu PnL por hora y día de la semana.', ['PnL por hora y día', 'Tus mejores ventanas', 'Las franjas que te cuestan dinero']],
      },
      ia: ['TRACE IA', 'Leerá tu historial para responder a tus preguntas, revisar tu día y encontrar patrones que se te escapan.', ['Preguntas sobre tu propio historial', 'Revisión diaria de tu sesión', 'Patrones y cambios concretos', 'Análisis después de cada operación', 'Resumen semanal', 'Aviso temprano de tilt']],
    },
    brk: {
      title: 'Trae tus operaciones de cualquier broker', sub: 'Hoy se importan con un archivo CSV. La conexión directa con brokers está en desarrollo.',
      statusT: 'Conexión automática en desarrollo', statusP: 'Cuando esté lista, tus operaciones entrarán solas. Mientras tanto, el CSV funciona con todos.',
      offT: 'Descuentos con TRACE', offP: 'Códigos para la comunidad. Úsalos al comprar tu evaluación.', copy: 'Copiar el código {{c}}', copied: 'Copiado', offGo: 'Ir a {{f}}', off: { topstep: ['10 % de descuento', 'Para cualquier tamaño de cuenta'], apex: ['15 % de descuento', ''] },
      listT: 'Brokers y plataformas', csv: 'Con CSV', soon: 'Conexión directa, próximamente', notify: 'Avisarme', joined: 'En la lista',
      csvT: 'Cómo importar tus operaciones', csvP: 'Sirve el historial de cualquier broker en formato CSV. La importación está incluida en Pro.', steps: ['Exporta tu historial desde tu broker', 'Descarga nuestra plantilla si la necesitas', 'Sube el archivo en Ajustes, en Datos y exportación', 'TRACE importa tus operaciones'], tpl: 'Descargar plantilla CSV', file: 'trace_plantilla.csv',
    },
    road: {
      title: 'Roadmap de TRACE', sub: 'Lo que ya funciona, lo que estamos preparando y lo que viene después.', now: 'Disponible ahora', doing: 'En desarrollo', later: 'Más adelante',
      nowL: ['Diario de operaciones con dos modos de registro', 'Dashboard y TRACE Score', 'Daily Flow con rachas', 'Reportes', 'Progress Tracker con plantillas y rutinas', 'Trade Replay', 'Notebook con colecciones', 'Prop Firm Hub para varias cuentas', 'Simulador Monte Carlo', 'Mapa de mejores horas', 'Una operación en varias cuentas a la vez', 'Exportación CSV y JSON', 'Español e inglés', 'Diseño para móvil'],
      doingL: ['Sincronización en la nube entre dispositivos', 'Pagos y suscripciones', 'Correos de la cuenta'],
      laterL: ['Conexión directa con brokers (Tradovate, Rithmic, NinjaTrader)', 'App móvil nativa para iOS y Android', 'Trade Replay con datos de mercado reales', 'Más idiomas', 'Copia manual asistida entre tus cuentas', 'Gastos, impuestos y negocio completo'],
      iaP: 'Un asistente que habrá leído cada operación que has hecho. Previsto para principios de 2027.', iaIn: 'Irá incluida en Pro AI sin coste extra.', wait: 'Unirme a la lista de espera',
      iaL: [
        ['Pregúntale a TRACE', '¿En qué sesión gano más? ¿Qué setup me está fallando? Respuestas con tus datos.'], ['Revisión diaria', 'Al cerrar el día, qué hiciste bien, qué se repitió y cómo se compara con días parecidos.'], ['Conclusiones propias', 'Mira todo tu contexto para encontrar lo que no se ve a simple vista.'],
        ['Después de cada operación', 'Si cumplió tus reglas, cómo se compara con otras parecidas y qué mejorar.'], ['Resumen semanal', 'Cada domingo, tu semana explicada con palabras además de números.'], ['Detección de tilt', 'Si aparecen operaciones de revancha, exceso de tamaño o entradas fuera de sesión, te avisa.'],
      ],
    },
    news: { title: 'Novedades de TRACE', sub: 'Aquí publicaremos las funciones nuevas, las mejoras y las correcciones de cada versión.', soonT: 'Pronto publicaremos los primeros cambios', soonP: 'Mientras tanto, el roadmap cuenta en qué estamos trabajando.', road: 'Ver el roadmap', mail: 'Tu correo', go: 'Avisarme', ok: 'Listo. Te avisaremos.' },
  },
};

export const publicEn: typeof publicEs = {
  pub: {
    legal: { updated: 'Last updated: {{d}}', onlyEs: 'This text is only available in Spanish.' },
    price: {
      title: 'Pricing', sub: 'Start free and change plan when you need to. No commitment.', compare: 'What each plan includes', feature: 'Feature', qa: 'Questions about pricing', no: 'Not included',
      free: ['{{trades}} trades a month', 'Dashboard, calendar and journal', 'Daily Flow and streaks', 'Notebook with {{folders}} collections', 'Trade log'],
      freeOff: ['Funded account tracking', 'Advanced analytics', 'CSV import', 'Trade Replay', 'Custom colour', 'Simulator'],
      pro: ['Unlimited trades', 'Funded account tracking', 'Unlimited notebook', 'Full advanced analytics', 'Full Progress Tracker', 'Trade Replay', 'One trade across several accounts', 'Every PnL Card', 'Custom colour', 'CSV import, CSV and JSON export', 'Priority support', 'Broker connections, when they are ready'],
      proOff: ['TRACE IA', 'Monte Carlo simulator', 'Best hours map'],
      ai: ['Everything in Pro', 'TRACE IA in early 2027, at no extra cost', 'Monte Carlo simulator', 'Map of your best hours', 'Analysis across firms', 'Early access to new features', 'Public profile, later on'],
      looksFree: 'Noche look', looksPro: 'Niebla, Cristal and rotation',
      table: [
        ['Trades', '{{trades}} a month', 'Unlimited', 'Unlimited'], ['Notebook', '{{folders}} collections', 'Unlimited', 'Unlimited'], ['Analytics', 'Basic', 'Full', 'Full'], ['Progress Tracker', 'Basic', 'Full', 'Full'],
        ['Funded account tracking', '-', '+', '+'], ['CSV import', '-', '+', '+'], ['Trade Replay', '-', '+', '+'], ['One trade across several accounts', '-', '+', '+'], ['Custom colour', '-', '+', '+'], ['Export', '-', 'CSV and JSON', 'CSV and JSON'], ['Every PnL Card', '-', '+', '+'], ['Broker connections', '-', 'On the way', 'On the way'], ['Support', 'Standard', 'Priority', 'Priority'],
        ['TRACE IA', '-', '-', 'Early 2027'], ['Monte Carlo simulator', '-', '-', '+'], ['Best hours map', '-', '-', '+'], ['Analysis across firms', '-', '-', '+'], ['Public profile', '-', '-', 'Later on'],
      ],
      founder: ['Lifetime Pro AI access with one payment', 'Founder badge', 'Private Discord channel with ETX', 'A vote on the roadmap'],
      list: [
        ['Why two Pro plans?', 'Pro gives you every journal and analysis tool for day-to-day trading. Pro AI adds the Monte Carlo simulator, analysis across firms and TRACE IA when it is out.'],
        ['When will TRACE IA be available?', 'It is planned for early 2027. It will be included in Pro AI at no extra cost.'],
        ['What is the Founder offer?', 'A single payment of {{v}} that gives you Pro AI forever. There are only {{n}} places.'],
        ['Can I move from Pro to Pro AI later?', 'Yes, from Settings, under Plan & billing.'],
        ['What happens if I cancel?', 'You keep access until the end of the period you paid for, then go back to the Free plan. You do not lose your data.'],
        ['Are there refunds?', '14 calendar days for a full refund after your first purchase, under the EU right of withdrawal. Founder includes them too.'],
      ],
    },
    faq: {
      title: 'Frequently asked questions', sub: 'Everything you need to know about TRACE.', search: 'Search for a question', cats: 'Topics', none: 'No results for "{{q}}".',
      list: [
        ['General', [
          ['What is TRACE?', 'A trading journal for funded accounts. You log your trades, analyse your patterns and see what to change.'],
          ['Who is TRACE for?', 'Intraday traders of futures, stocks, forex and crypto who want a serious record of their trades.'],
          ['How is it different from other journals?', 'It is made by a trader who works with prop firms, and it follows your accounts from phase 1 to payout. It also has Daily Flow and TRACE Score.'],
          ['What is TRACE IA?', 'An assistant that will read your history to answer your questions, review your day and find patterns. It is planned for early 2027 and will be included in Pro AI.'],
          ['Will TRACE IA give me signals or predictions?', 'No. It analyses your trades and your patterns. It does not predict the market or give buy or sell signals.'],
          ['Will my data be shared with AI providers?', 'Not today, because TRACE IA does not exist yet. When it does, only what each question needs will be sent, and we will explain it before you use it.'],
        ]],
        ['Features', [
          ['How do I log my first trade?', 'Press the Trade button at the top right. Enter the symbol, the direction and the prices, and TRACE works out the rest.'],
          ['What is the TRACE Score?', 'A score from 0 to 100 that combines win rate, profit factor, discipline, consistency, R:R and habit.'],
          ['Can I import old trades?', 'Yes, with Pro. In Settings, under Data & export, you can import a CSV with your history.'],
          ['How does the Progress Tracker work?', 'You tick your habits, keep your streak and set goals. A map of the year shows how steady you are.'],
        ]],
        ['Payments and plans', [
          ['Can I change plan at any time?', 'Yes. You can upgrade or cancel from Settings.'],
          ['What happens if I cancel Pro?', 'You keep Pro until the end of the period you paid for. Then you go back to the Free plan and do not lose your data.'],
          ['Is there a Pro trial?', 'The Free plan does not expire and asks for no card. When you need more, you can move to Pro.'],
          ['How is the yearly plan billed?', 'Once a year: {{total}} for Pro, which works out at {{month}} a month, {{save}}% less than paying monthly.'],
        ]],
        ['Data and privacy', [
          ['Where is my data stored?', 'In your browser, on this device. It does not sync with others yet. With Pro you can export a copy from Settings.'],
          ['Can other users see my trades?', 'No. Your data is private.'],
          ['Can I erase my data?', 'Yes. In Settings, under Danger zone, you can erase all your data whenever you want.'],
        ]],
        ['Support', [
          ['How do I contact support?', 'Write to {{mail}}. Pro plans have priority.'],
          ['Is there a mobile app?', 'TRACE runs in the browser, on your phone and on your computer.'],
        ]],
      ],
    },
    feat: {
      title: 'Everything TRACE does', sub: 'Each tool is there to make you a better trader, not to fill the screen with charts.', prop: 'For funded accounts', propP: 'Tools for people trading evaluations and funded accounts.', soon: 'In early 2027', road: 'See the roadmap',
      cards: {
        diario: ['A journal that does the maths', 'Add the trade when you close it. TRACE works out the PnL, the R:R and the commissions.', ['Two ways to log', 'Automatic calculations', 'Screenshots, notes and emotions per trade']],
        metricas: ['Your numbers, clearly', 'Win rate, profit factor, drawdown and streak, up to date with every trade.', ['A dashboard with your key metrics', 'Filters by date, session and setup', 'Comparison between periods']],
        score: ['One number to sum it up', 'The TRACE Score goes from 0 to 100 and combines win rate, profit factor, discipline, consistency, R:R and habit.', ['Six dimensions', 'See which one holds you back', 'Updates with your trades']],
        progress: ['Steady, day after day', 'Habits, streak, goals and a map of the year with your progress.', ['A daily checklist of your own', 'Current and best streak', 'Goals you can track']],
        notebook: ['Notes tied to your trades', 'A notebook inside the app for your strategies, reviews and thoughts.', ['{{folders}} collections on Free, unlimited on Pro', 'Tags and search', 'Images and formatting']],
        replay: ['Watch any trade again', 'Your entry, exit, stop and target on a chart, with the data next to it.', ['The path of the trade', 'All the data next to it', 'Step from trade to trade']],
        firmas: ['Prop Firm Hub', 'All your accounts in one place: phase, costs, payouts and real ROI per firm.', ['Presets for TopStep, Apex, FTMO and more', 'Costs, resets and payouts', 'ROI and net profit per firm']],
        simulador: ['Monte Carlo simulator', 'Thousands of scenarios from your own statistics to estimate whether you would pass the evaluation.', ['Uses your real metrics', 'Odds of passing or losing the account', 'Equity curves']],
        horas: ['Your best hours', 'A map of your PnL by hour and day of the week.', ['PnL by hour and day', 'Your best windows', 'The hours that cost you money']],
      },
      ia: ['TRACE IA', 'It will read your history to answer your questions, review your day and find patterns you miss.', ['Questions about your own history', 'A daily review of your session', 'Patterns and concrete changes', 'Analysis after every trade', 'Weekly summary', 'Early tilt warning']],
    },
    brk: {
      title: 'Bring your trades from any broker', sub: 'Today they come in with a CSV file. Direct broker connections are being built.',
      statusT: 'Automatic connection in progress', statusP: 'When it is ready, your trades will come in on their own. Until then, CSV works with all of them.',
      offT: 'Discounts with TRACE', offP: 'Codes for the community. Use them when you buy your evaluation.', copy: 'Copy the code {{c}}', copied: 'Copied', offGo: 'Go to {{f}}', off: { topstep: ['10% off', 'For any account size'], apex: ['15% off', ''] },
      listT: 'Brokers and platforms', csv: 'With CSV', soon: 'Direct connection, coming soon', notify: 'Tell me', joined: 'On the list',
      csvT: 'How to import your trades', csvP: 'It works with the history of any broker in CSV format. Importing is included in Pro.', steps: ['Export your history from your broker', 'Download our template if you need it', 'Upload the file in Settings, under Data & export', 'TRACE imports your trades'], tpl: 'Download CSV template', file: 'trace_template.csv',
    },
    road: {
      title: 'TRACE roadmap', sub: 'What already works, what we are building and what comes after.', now: 'Available now', doing: 'In progress', later: 'Later on',
      nowL: ['Trade journal with two ways to log', 'Dashboard and TRACE Score', 'Daily Flow with streaks', 'Reports', 'Progress Tracker with templates and routines', 'Trade Replay', 'Notebook with collections', 'Prop Firm Hub for several accounts', 'Monte Carlo simulator', 'Best hours map', 'One trade across several accounts at once', 'CSV and JSON export', 'Spanish and English', 'Mobile layout'],
      doingL: ['Cloud sync between devices', 'Payments and subscriptions', 'Account emails'],
      laterL: ['Direct broker connections (Tradovate, Rithmic, NinjaTrader)', 'Native iOS and Android app', 'Trade Replay with real market data', 'More languages', 'Assisted manual copying between your accounts', 'Expenses, taxes and the whole business'],
      iaP: 'An assistant that will have read every trade you have made. Planned for early 2027.', iaIn: 'It will be included in Pro AI at no extra cost.', wait: 'Join the waitlist',
      iaL: [
        ['Ask TRACE', 'Which session do I do best in? Which setup is failing me? Answers from your data.'], ['Daily review', 'At the end of the day, what you did well, what repeated and how it compares with similar days.'], ['Its own conclusions', 'It looks at all your context to find what is not obvious.'],
        ['After every trade', 'Whether it followed your rules, how it compares with similar ones and what to improve.'], ['Weekly summary', 'Every Sunday, your week in words as well as numbers.'], ['Tilt detection', 'If revenge trades, oversizing or entries outside your session show up, it warns you.'],
      ],
    },
    news: { title: "What's new in TRACE", sub: 'This is where we will publish new features, improvements and fixes for each version.', soonT: 'The first changes are coming soon', soonP: 'Meanwhile, the roadmap shows what we are working on.', road: 'See the roadmap', mail: 'Your email', go: 'Tell me', ok: 'Done. We will let you know.' },
  },
};
