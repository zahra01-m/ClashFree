import { DndContext, useDraggable, useDroppable, type DragEndEvent } from '@dnd-kit/core';
import { useMemo, useState, type ReactNode } from 'react';
import type { Entry, MoveResult } from '../types';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const SLOTS = Array.from({ length: 8 }, (_, i) => i);
const hour = (s: number) => `${String(8 + s).padStart(2, '0')}:00`;

function EntryCard({ entry, readOnly }: { entry: Entry; readOnly: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: entry._id, disabled: readOnly });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}
      className={`${readOnly ? '' : 'cursor-grab'} rounded bg-indigo-100 p-1 text-xs shadow ${isDragging ? 'z-50 opacity-80' : ''}`}>
      <div className="font-semibold">{entry.course.code}{entry.duration > 1 ? ' (lab)' : ''}</div>
      <div>{entry.teacher.name}</div>
      <div className="text-gray-600">{entry.room.name}</div>
    </div>
  );
}

function Cell({ id, flash, continued, children }: {
  id: string; flash: 'ok' | 'clash' | null; continued: boolean; children?: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const color = flash === 'ok' ? 'bg-green-200' : flash === 'clash' ? 'bg-red-200'
    : isOver ? 'bg-yellow-100' : continued ? 'bg-indigo-50' : 'bg-white';
  return <td ref={setNodeRef} className={`h-16 w-32 border p-1 align-top transition-colors ${color}`}>{children}</td>;
}

export default function TimetableGrid({ entries, onMove, readOnly = false }: {
  entries: Entry[];
  onMove?: (id: string, day: number, slot: number) => Promise<MoveResult>;
  readOnly?: boolean;
}) {
  const [flash, setFlash] = useState<{ key: string; ok: boolean } | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const byCell = useMemo(() => {
    const m = new Map<string, Entry>(); const cont = new Set<string>();
    entries.forEach((e) => {
      m.set(`${e.day}-${e.startSlot}`, e);
      for (let s = e.startSlot + 1; s < e.startSlot + e.duration; s++) cont.add(`${e.day}-${s}`);
    });
    return { m, cont };
  }, [entries]);

  const onDragEnd = async (ev: DragEndEvent) => {
    if (readOnly || !onMove || !ev.over) return;
    const [day, slot] = String(ev.over.id).split('-').map(Number);
    const entry = entries.find((e) => e._id === ev.active.id);
    if (!entry || (entry.day === day && entry.startSlot === slot)) return;

    const r = await onMove(entry._id, day, slot);
    setFlash({ key: String(ev.over.id), ok: r.ok });
    setNote({ ok: r.ok, text: r.ok ? 'Moved and saved' : `Clash: ${r.reason}` });
    setTimeout(() => { setFlash(null); setNote(null); }, 3000);
  };

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <DndContext onDragEnd={onDragEnd}>
          <table className="border-collapse text-sm">
            <thead>
              <tr><th className="w-16" />{DAYS.map((d) => <th key={d} className="border bg-gray-100 p-2">{d}</th>)}</tr>
            </thead>
            <tbody>
              {SLOTS.map((s) => (
                <tr key={s}>
                  <th className="border bg-gray-100 px-2 text-xs">{hour(s)}</th>
                  {DAYS.map((_, d) => {
                    const key = `${d}-${s}`;
                    const e = byCell.m.get(key);
                    return (
                      <Cell key={key} id={key} continued={byCell.cont.has(key)}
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
      {note && (
        <p className={`rounded px-3 py-2 text-sm ${note.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {note.text}
        </p>
      )}
    </div>
  );
}
