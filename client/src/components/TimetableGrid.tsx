import { DndContext, useDraggable, useDroppable, useSensor, useSensors, KeyboardSensor, MouseSensor, TouchSensor, type DragEndEvent } from '@dnd-kit/core';
import { useMemo, useState, type ReactNode } from 'react';
import type { Entry, MoveResult } from '../types';
import { useUI } from './Feedback';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const SLOTS = Array.from({ length: 8 }, (_, i) => i);
const hour = (s: number) => `${String(8 + s).padStart(2, '0')}:00`;

// Every course gets its own colour (picked from its code), so a course is easy to spot in the grid.
const PALETTE = [
  { card: 'border-indigo-500 bg-indigo-50 text-indigo-900', cont: 'bg-indigo-50/70 border-l-4 border-l-indigo-300' },
  { card: 'border-sky-500 bg-sky-50 text-sky-900', cont: 'bg-sky-50/70 border-l-4 border-l-sky-300' },
  { card: 'border-emerald-500 bg-emerald-50 text-emerald-900', cont: 'bg-emerald-50/70 border-l-4 border-l-emerald-300' },
  { card: 'border-amber-500 bg-amber-50 text-amber-900', cont: 'bg-amber-50/70 border-l-4 border-l-amber-300' },
  { card: 'border-violet-500 bg-violet-50 text-violet-900', cont: 'bg-violet-50/70 border-l-4 border-l-violet-300' },
  { card: 'border-rose-500 bg-rose-50 text-rose-900', cont: 'bg-rose-50/70 border-l-4 border-l-rose-300' },
  { card: 'border-teal-500 bg-teal-50 text-teal-900', cont: 'bg-teal-50/70 border-l-4 border-l-teal-300' },
  { card: 'border-fuchsia-500 bg-fuchsia-50 text-fuchsia-900', cont: 'bg-fuchsia-50/70 border-l-4 border-l-fuchsia-300' },
];
const tone = (code: string) => PALETTE[[...code].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

function EntryCard({ entry, readOnly }: { entry: Entry; readOnly: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: entry._id, disabled: readOnly });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  const isLab = entry.duration > 1;
  const tip = `${entry.course.title ?? entry.course.code} | ${entry.teacher.name} | ${entry.room.name} | ${entry.section.name} | ${DAYS[entry.day]} ${hour(entry.startSlot)}-${hour(entry.startSlot + entry.duration)}`;
  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes} title={tip}
      className={`relative touch-manipulation select-none rounded-lg border-l-4 p-2 text-xs shadow-sm transition-shadow ${tone(entry.course.code).card}
        ${readOnly ? '' : 'cursor-grab hover:shadow-md active:cursor-grabbing'}
        ${isDragging ? 'z-50 rotate-2 scale-105 opacity-90 shadow-2xl ring-2 ring-indigo-300' : ''}`}>
      <div className="flex items-center justify-between gap-1">
        <span className="font-bold">{entry.course.code}</span>
        {isLab && <span className="rounded bg-white/80 px-1 text-[9px] font-bold uppercase tracking-wide">Lab · 3h</span>}
      </div>
      <div className="mt-0.5 truncate font-medium">{entry.teacher.name}</div>
      <div className="truncate opacity-70">{entry.room.name} · {entry.section.name}</div>
    </div>
  );
}

function Cell({ id, flash, contClass, children }: {
  id: string; flash: 'ok' | 'clash' | null; contClass: string | null; children?: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const color = flash === 'ok' ? 'bg-emerald-200 anim-flash-ok' : flash === 'clash' ? 'bg-rose-200 anim-shake'
    : isOver ? 'bg-indigo-100 ring-2 ring-inset ring-indigo-400' : contClass ?? 'bg-white hover:bg-slate-50';
  return <td ref={setNodeRef} className={`h-20 min-w-[150px] border border-slate-200 p-1.5 align-top transition-colors duration-200 ${color}`}>{children}</td>;
}

export default function TimetableGrid({ entries, onMove, readOnly = false }: {
  entries: Entry[];
  onMove?: (id: string, day: number, slot: number) => Promise<MoveResult>;
  readOnly?: boolean;
}) {
  const [flash, setFlash] = useState<{ key: string; ok: boolean } | null>(null);
  const { toast } = useUI();
  const [last, setLast] = useState<{ id: string; day: number; slot: number; text: string } | null>(null);
  const today = new Date().getDay() - 1; // Mon = 0 ... Fri = 4 (weekend gives -1 or 5, nothing highlighted)

  const byCell = useMemo(() => {
    const m = new Map<string, Entry>(); const cont = new Map<string, string>();
    entries.forEach((e) => {
      m.set(`${e.day}-${e.startSlot}`, e);
      for (let s = e.startSlot + 1; s < e.startSlot + e.duration; s++) cont.set(`${e.day}-${s}`, tone(e.course.code).cont);
    });
    return { m, cont };
  }, [entries]);

  // small thresholds so a tap or a swipe still scrolls the table on phones
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const onDragEnd = async (ev: DragEndEvent) => {
    if (readOnly || !onMove || !ev.over) return;
    const [day, slot] = String(ev.over.id).split('-').map(Number);
    const entry = entries.find((e) => e._id === ev.active.id);
    if (!entry || (entry.day === day && entry.startSlot === slot)) return;

    const from = { id: entry._id, day: entry.day, slot: entry.startSlot };
    const r = await onMove(entry._id, day, slot);
    if (r.ok) setLast({ ...from, text: `${entry.course.code} moved to ${DAYS[day]} ${hour(slot)}` });
    setFlash({ key: String(ev.over.id), ok: r.ok });
    toast(r.ok ? 'Moved and saved' : `Clash: ${r.reason}`, r.ok ? 'success' : 'error');
    setTimeout(() => setFlash(null), 1500);
  };

  const undo = async () => {
    if (!last || !onMove) return;
    const r = await onMove(last.id, last.day, last.slot);
    toast(r.ok ? 'Move undone' : `Could not undo: ${r.reason}`, r.ok ? 'success' : 'error');
    if (r.ok) setLast(null);
  };

  return (
    <div className="space-y-3">
      {last && !readOnly && entries.some((e) => e._id === last.id) && (
        <div className="anim-slide-down no-print flex flex-wrap items-center justify-between gap-2 rounded-xl bg-indigo-50 px-4 py-2 text-sm text-indigo-800 ring-1 ring-inset ring-indigo-200">
          <span>{last.text}</span>
          <span className="flex gap-2">
            <button onClick={undo} className="btn-press rounded-lg bg-white px-3 py-1 text-xs font-semibold text-indigo-700 shadow-sm ring-1 ring-indigo-200 hover:bg-indigo-100">↶ Undo</button>
            <button onClick={() => setLast(null)} className="text-xs text-indigo-500 hover:text-indigo-800">Dismiss</button>
          </span>
        </div>
      )}
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-20 bg-slate-50 p-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Time</th>
                {DAYS.map((d, i) => (
                  <th key={d} className={`border-l border-slate-200 p-3 text-xs font-semibold uppercase tracking-wide ${
                    i === today ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-600'}`}>
                    {d}{i === today && <span className="ml-1 rounded-full bg-white/25 px-1.5 text-[9px]">today</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map((s) => (
                <tr key={s}>
                  <th className="border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-500">{hour(s)}</th>
                  {DAYS.map((_, d) => {
                    const key = `${d}-${s}`;
                    const e = byCell.m.get(key);
                    return (
                      <Cell key={key} id={key} contClass={byCell.cont.get(key) ?? null}
                        flash={flash?.key === key ? (flash.ok ? 'ok' : 'clash') : null}>
                        {e && <EntryCard entry={e} readOnly={readOnly} />}
                      </Cell>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </DndContext>
      </div>
    </div>
  );
}
