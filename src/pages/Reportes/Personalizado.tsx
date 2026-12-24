import { useState } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTranslation } from '../../i18n/i18n';
import { sessionLabel } from '../../i18n/labels';
import type { Trade } from '../../store/tradeStore';
import type { PropFirmAccount } from '../../store/propFirmStore';
import { useReportsStore, useUserDashboards, type DashWidget } from '../../store/reportsStore';
import { usePlan } from '../../hooks/usePlan';
import { useToast } from '../../components/UI/ToastProvider';
import { ConfirmDialog } from '../../components/UI/ConfirmDialog';
import { Btn, Card, EmptyState, Input, Modal, ModalHead, Segmented, Select } from '../../components/noche/ui';
import { Reveal } from '../../components/noche/motion';
import { Icon } from '../../components/noche/icons';
import { WIDGET_DEFS, CATEGORIES, widgetsIn, TEMPLATES, METRIC_KEYS, type WidgetCategory, type WidgetCtx } from './widgets';
import { SESSIONS } from './shared';

export function Personalizado({ trades, accounts }: { trades: Trade[]; accounts: PropFirmAccount[] }) {
  const { t } = useTranslation();
  const dashboards = useUserDashboards();
  const store = useReportsStore();
  const { isPro } = usePlan();
  const { push } = useToast();
  const active = dashboards.find(d => d.id === store.activeId) ?? dashboards[0] ?? null;
  const [edit, setEdit] = useState(false);
  const [dialog, setDialog] = useState<'catalog' | 'templates' | 'delete' | null>(null);
  const [configId, setConfigId] = useState<string | null>(null);
  const config = active?.widgets.find(w => w.id === configId) ?? null;

  const create = (name: string, widgets?: { type: string; w: number }[]) => {
    if (dashboards.length >= (isPro ? 5 : 1)) { push({ kind: 'error', text: t(isPro ? 'rep.d.max' : 'rep.d.maxFree') }); return false; }
    store.createDashboard(name, widgets);
    return true;
  };
  const blank = () => { if (create(t('rep.d.defName', { n: dashboards.length + 1 }))) setEdit(true); };
  const templates = (
    <Modal open={dialog === 'templates'} onClose={() => setDialog(null)} label={t('rep.d.templates')} width={520}>
      <ModalHead title={t('rep.d.templates')} onClose={() => setDialog(null)} closeLabel={t('lbl.close')} />
      <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
        {TEMPLATES.map(x => (
          <div key={x.id} className="n-inner rep-tpl">
            <div><b>{t(`rep.d.tpl.${x.id}.t`)}</b><p className="n-mut-card n-small">{t(`rep.d.tpl.${x.id}.d`)}</p><p className="n-mut-card n-small">{t('rep.d.nW', { n: x.widgets.length })}</p></div>
            <Btn variant="secondary" onClick={() => { if (create(t(`rep.d.tpl.${x.id}.t`), x.widgets)) { setDialog(null); push({ kind: 'success', text: t('rep.d.created') }); } }}>{t('rep.d.use')}</Btn>
          </div>
        ))}
      </div>
    </Modal>
  );

  if (!active) {
    return (
      <Card index={1}>
        <EmptyState icon={<Icon name="dash" size={24} />} title={t('rep.d.empty')} text={t('rep.d.emptyText')}
          action={<div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}><Btn onClick={blank}>{t('rep.d.scratch')}</Btn><Btn variant="ghost" onClick={() => setDialog('templates')}>{t('rep.d.template')}</Btn></div>} />
        {templates}
      </Card>
    );
  }

  return (
    <div className="rep-d">
      <Reveal index={1} className="rep-d__bar">
        {edit ? <Input key={active.id} aria-label={t('rep.d.name')} defaultValue={active.name} onBlur={e => { const n = e.target.value.trim(); if (n && n !== active.name) store.renameDashboard(active.id, n); }} />
          : <Select aria-label={t('rep.d.pick')} value={active.id} onChange={e => store.setActive(e.target.value)}>{dashboards.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>}
        <Btn variant="glass" onClick={blank}><Icon name="plus" />{t('rep.d.new')}</Btn>
        <Btn variant="glass" onClick={() => setDialog('templates')}>{t('rep.d.templates')}</Btn>
        <span />
        {edit && <Btn variant="glass" className="n-neg" onClick={() => setDialog('delete')}>{t('rep.d.del')}</Btn>}
        {edit && <Btn variant="glass" onClick={() => setDialog('catalog')}><Icon name="plus" />{t('rep.d.addW')}</Btn>}
        <Btn variant={edit ? 'primary' : 'glass'} onClick={() => { setEdit(e => !e); if (edit) push({ kind: 'success', text: t('rep.d.saved') }); }}>{t(edit ? 'rep.d.finish' : 'rep.d.edit')}</Btn>
      </Reveal>

      {active.widgets.length === 0
        ? <Card index={2}><EmptyState icon={<Icon name="plus" size={24} />} title={t('rep.d.noW')} text={t('rep.d.noWText')} action={<Btn onClick={() => { setEdit(true); setDialog('catalog'); }}>{t('rep.d.addW')}</Btn>} /></Card>
        : <WidgetGrid widgets={active.widgets} ctx={{ trades, accounts }} edit={edit} onReorder={w => store.setWidgets(active.id, w)} onConfigure={setConfigId} onRemove={id => store.removeWidget(active.id, id)} />}

      {templates}
      <Catalog open={dialog === 'catalog'} onClose={() => setDialog(null)} onAdd={type => { store.addWidget(active.id, type, WIDGET_DEFS[type].defaultW, type === 'custom_kpi' ? { metric: 'netpnl', label: t('rep.d.myKpi') } : undefined); setDialog(null); }} />
      <Modal open={!!config} onClose={() => setConfigId(null)} label={t('rep.d.config')} width={440}>
        {config && <Config key={config.id} widget={config} trades={trades} onClose={() => setConfigId(null)} onSave={(w, c) => { store.setWidgets(active.id, active.widgets.map(x => (x.id === config.id ? { ...x, w, config: c } : x))); setConfigId(null); }} />}
      </Modal>
      <ConfirmDialog open={dialog === 'delete'} title={t('rep.d.del')} description={t('rep.d.delText')} confirmText={t('lbl.delete')} destructive onCancel={() => setDialog(null)}
        onConfirm={() => { store.deleteDashboard(active.id); setDialog(null); setEdit(false); push({ kind: 'success', text: t('rep.d.deleted') }); }} />
    </div>
  );
}

function WidgetGrid({ widgets, ctx, edit, onReorder, onConfigure, onRemove }: { widgets: DashWidget[]; ctx: Omit<WidgetCtx, 'config'>; edit: boolean; onReorder: (w: DashWidget[]) => void; onConfigure: (id: string) => void; onRemove: (id: string) => void }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onReorder(arrayMove(widgets, widgets.findIndex(w => w.id === active.id), widgets.findIndex(w => w.id === over.id)));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={widgets.map(w => w.id)} strategy={rectSortingStrategy}>
        <div className="rep-d__grid">{widgets.map(w => <Widget key={w.id} widget={w} ctx={ctx} edit={edit} flat={widgets.length > 9} onConfigure={onConfigure} onRemove={onRemove} />)}</div>
      </SortableContext>
    </DndContext>
  );
}

function Widget({ widget, ctx, edit, flat, onConfigure, onRemove }: { widget: DashWidget; ctx: Omit<WidgetCtx, 'config'>; edit: boolean; flat: boolean; onConfigure: (id: string) => void; onRemove: (id: string) => void }) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: widget.id, disabled: !edit });
  const def = WIDGET_DEFS[widget.type];
  const title = (widget.config?.label as string) || (def ? t(`rep.d.w.${widget.type}`) : t('rep.d.unknown'));
  return (
    <section ref={setNodeRef} aria-label={title} className={`n-card rep-w${flat ? ' n-card--flat' : ''}`} data-w={widget.w} data-edit={edit || undefined} data-drag={isDragging || undefined}
      style={{ gridColumn: `span ${Math.min(4, Math.max(1, widget.w))}`, transform: CSS.Translate.toString(transform), transition }}>
      {edit && (
        <div className="rep-w__tools">
          <Btn variant="ghost" icon aria-label={`${t('rep.d.move')}: ${title}`} style={{ cursor: 'grab' }} {...attributes} {...listeners}><Icon name="sort" /></Btn>
          <Btn variant="ghost" icon aria-label={`${t('rep.d.config')}: ${title}`} onClick={() => onConfigure(widget.id)}><Icon name="settings" /></Btn>
          <Btn variant="ghost" icon aria-label={`${t('rep.d.remove')}: ${title}`} onClick={() => onRemove(widget.id)}><Icon name="close" /></Btn>
        </div>
      )}
      <h3 className="n-card-title">{title}</h3>
      {def && <def.Render {...ctx} config={widget.config} />}
    </section>
  );
}

function Catalog({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (type: string) => void }) {
  const { t } = useTranslation();
  const [cat, setCat] = useState<WidgetCategory>('KPIs');
  return (
    <Modal open={open} onClose={onClose} label={t('rep.d.addW')} width={620}>
      <ModalHead title={t('rep.d.addW')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div className="n-chips" style={{ marginTop: 14 }}>{CATEGORIES.map(c => <button key={c} type="button" className="n-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{t(`rep.d.cat.${c}`)}</button>)}</div>
      <div className="rep-cat">{widgetsIn(cat).map(k => <Btn key={k} variant="ghost" onClick={() => onAdd(k)}><Icon name="plus" />{t(`rep.d.w.${k}`)}</Btn>)}</div>
    </Modal>
  );
}

function Config({ widget, trades, onClose, onSave }: { widget: DashWidget; trades: Trade[]; onClose: () => void; onSave: (w: number, config: Record<string, unknown>) => void }) {
  const { t } = useTranslation();
  const [w, setW] = useState(widget.w);
  const [config, setConfig] = useState<Record<string, unknown>>(widget.config ?? {});
  const set = (k: string, v?: string) => setConfig(c => ({ ...c, [k]: v || undefined }));
  const setups = [...new Set(trades.map(x => x.setup).filter(Boolean))];
  const field = (k: string) => (config[k] as string) ?? '';
  return (
    <>
      <ModalHead title={t('rep.d.config')} onClose={onClose} closeLabel={t('lbl.close')} />
      <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
        <div><span className="n-field-label">{t('rep.d.width')}</span><Segmented inner aria-label={t('rep.d.width')} value={String(w)} onChange={v => setW(+v)} options={['1', '2', '3', '4'].map(v => ({ value: v, label: v }))} /></div>
        {WIDGET_DEFS[widget.type]?.configurable && (
          <>
            <div><Input label={t('rep.d.label')} value={field('label')} onChange={e => set('label', e.target.value)} placeholder={t('rep.d.myKpi')} /></div>
            <div><Select label={t('rep.d.metric')} value={field('metric') || 'netpnl'} onChange={e => set('metric', e.target.value)}>{METRIC_KEYS.map(k => <option key={k} value={k}>{t(`rep.d.m.${k}`)}</option>)}</Select></div>
            <div><Select label={t('rep.d.bySetup')} value={field('setup')} onChange={e => set('setup', e.target.value)}><option value="">{t('rep.d.all')}</option>{setups.map(s => <option key={s} value={s}>{s}</option>)}</Select></div>
            <div><Select label={t('rep.d.bySession')} value={field('session')} onChange={e => set('session', e.target.value)}><option value="">{t('rep.d.all')}</option>{SESSIONS.map(s => <option key={s} value={s}>{sessionLabel(t, s)}</option>)}</Select></div>
          </>
        )}
      </div>
      <div className="n-modal__foot"><Btn variant="ghost" onClick={onClose}>{t('lbl.cancel')}</Btn><Btn onClick={() => onSave(w, config)}>{t('lbl.save')}</Btn></div>
    </>
  );
}
