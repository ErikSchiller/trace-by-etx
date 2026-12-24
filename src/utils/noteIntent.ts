import type { NavigateFunction } from 'react-router-dom';

type Intent = { type: 'open'; id: string } | { type: 'new' };
let pending: Intent | null = null;

const fire = (i: Intent) => window.dispatchEvent(i.type === 'open'
  ? new CustomEvent('trace:open-note', { detail: { id: i.id } })
  : new CustomEvent('trace:new-note'));

/** Go to the Notebook and open (or create) a note. The Notebook picks the
 *  request up when it mounts, however long the page takes to load. */
export function goToNote(navigate: NavigateFunction, intent: Intent) {
  if (window.location.pathname === '/notebook') { fire(intent); return; }
  pending = intent;
  navigate('/notebook');
}

/** Called by the Notebook once its listeners are ready. */
export function consumeNoteIntent() {
  const i = pending;
  pending = null;
  if (i) fire(i);
}
