export const quickEs = {
  ql: {
    title: 'Registro rápido', result: 'Resultado', open: 'Registro rápido (Q)', complete: 'Completar', pending: 'Por completar',
    hint: 'También vale una línea entera, como «NQ long 250» o «ES s -180».',
    will: 'Se guardará', later: 'El setup, el estado de ánimo y las notas los completas después.',
    noAsset: 'Falta el activo.', noResult: 'Falta el resultado.',
    askSign: '¿Ganaste o perdiste {{v}}?', won: 'Gané', lost: 'Perdí',
    askWord: 'No entiendo «{{v}}». Escribe el activo, long o short y el resultado.',
    askSide: 'Pone long y short a la vez. ¿Cuál es?', askNumber: 'Hay más de un resultado. Deja solo uno.',
    undone: 'Operación deshecha', saved: 'Guardada', savedN: 'Guardada en {{count}} cuentas',
    need: 'Registrada deprisa. Hasta que la completes no cuenta en psicología, plan, setups ni errores.',
  },
  dp: {
    title: 'Tu día', toggle: 'Panel del día (D)', close: 'Cerrar el panel del día',
    sessions: 'Sesiones', open: 'Abierta', closed: 'Cerrada', opens: 'Abre en', closes: 'Cierra en', d: 'd', holidays: 'No incluye festivos.',
    plan: 'Plan de hoy', noNotes: 'Sin notas de pre-market.', noPlan: 'Todavía no tienes checklist ni reglas. Créalas en Daily Flow.',
    today: 'Hoy', n: '{{count}} operaciones', n_one: '1 operación', used: 'Límite de pérdida usado',
    room: 'Te queda hasta tu límite diario', over: 'Has llegado a tu límite de pérdida de hoy ({{v}}).', noLimit: 'No tienes un límite de pérdida diaria en Ajustes.',
    last: 'Últimas operaciones', none: 'Aún no hay operaciones.',
  },
  cp: { a: { quick: 'Registro rápido', panel: 'Abrir o cerrar el panel del día' } },
};
export const quickEn: typeof quickEs = {
  ql: {
    title: 'Quick log', result: 'Result', open: 'Quick log (Q)', complete: 'Complete', pending: 'To complete',
    hint: 'A whole line works too, such as “NQ long 250” or “ES s -180”.',
    will: 'Will be saved', later: 'You can add setup, mood and notes later.',
    noAsset: 'The asset is missing.', noResult: 'The result is missing.',
    askSign: 'Did you win or lose {{v}}?', won: 'Won', lost: 'Lost',
    askWord: 'I don’t understand “{{v}}”. Write the asset, long or short, and the result.',
    askSide: 'It says both long and short. Which one is it?', askNumber: 'There is more than one result. Leave only one.',
    undone: 'Trade undone', saved: 'Saved', savedN: 'Saved to {{count}} accounts',
    need: 'Logged in a hurry. Until you complete it, it stays out of psychology, plan, setups and mistakes.',
  },
  dp: {
    title: 'Your day', toggle: 'Day panel (D)', close: 'Close the day panel',
    sessions: 'Sessions', open: 'Open', closed: 'Closed', opens: 'Opens in', closes: 'Closes in', d: 'd', holidays: 'Holidays are not included.',
    plan: 'Today’s plan', noNotes: 'No pre-market notes.', noPlan: 'No checklist or rules yet. Create them in Daily Flow.',
    today: 'Today', n: '{{count}} trades', n_one: '1 trade', used: 'Loss limit used',
    room: 'Room to your daily limit', over: 'You have reached your loss limit for today ({{v}}).', noLimit: 'You have no daily loss limit in Settings.',
    last: 'Latest trades', none: 'No trades yet.',
  },
  cp: { a: { quick: 'Quick log', panel: 'Open or close the day panel' } },
};
