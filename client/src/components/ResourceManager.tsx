import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { apiError } from '../api/axios';
import { createItem, listItems, removeItem, updateItem, type Option, type Row } from '../api/resources';
import { useUI } from './Feedback';
import { btnDanger, btnGhost, btnPrimary, btnSmall, Card, inputCls } from './ui';

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export interface Field {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'days' | 'password';
  options?: Option[];                              // fixed choices for a select
  ref?: { endpoint: string; labelKey: string };    // choices loaded from another list
  required?: boolean;
  default?: unknown;
  min?: number;
}
export interface Column { label: string; render: (row: Row) => ReactNode }

const blank = (fields: Field[]): Row =>
  Object.fromEntries(fields.map((f) => [f.key, f.default ?? (f.type === 'days' ? [0, 1, 2, 3, 4] : '')]));

export default function ResourceManager({ title, endpoint, fields, columns }: {
  title: string; endpoint: string; fields: Field[]; columns: Column[];
}) {
  const { toast, confirm } = useUI();
  const [rows, setRows] = useState<Row[]>([]);
  const [refs, setRefs] = useState<Record<string, Option[]>>({});
  const [form, setForm] = useState<Row>(() => blank(fields));
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await listItems(endpoint));
      const loaded: Record<string, Option[]> = {};
      for (const f of fields) {
        if (!f.ref) continue;
        const items = await listItems(f.ref.endpoint);
        loaded[f.key] = items.map((i) => ({ value: String(i._id), label: String(i[f.ref!.labelKey]) }));
      }
      setRefs(loaded);
    } catch (e) { toast(apiError(e), 'error'); }
    finally { setLoading(false); }
  }, [endpoint, fields, toast]);

  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? rows.filter((r) => JSON.stringify(r, (k, v) => (['_id', '__v', 'createdAt', 'updatedAt'].includes(k) ? undefined : v))
      .toLowerCase().includes(needle)) : rows;
  }, [rows, q]);

  const reset = () => { setForm(blank(fields)); setEditId(null); };

  const startEdit = (row: Row) => {
    const next: Row = {};
    for (const f of fields) {
      const v = row[f.key];
      next[f.key] = v && typeof v === 'object' && !Array.isArray(v) ? String(v._id) : (v ?? '');
    }
    setForm(next); setEditId(String(row._id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body: Row = {};
    for (const f of fields) {
      const v = form[f.key];
      if (f.required && (v === '' || v === undefined)) { toast(`${f.label} is required`, 'error'); return; }
      if (f.type === 'number') {
        if (v === '') continue;
        if (Number.isNaN(Number(v))) { toast(`${f.label} must be a number`, 'error'); return; }
        body[f.key] = Number(v);
      } else if (f.type === 'days') {
        if ((v as number[]).length === 0) { toast('Pick at least one day', 'error'); return; }
        body[f.key] = v;
      } else if (v !== '' || (editId && f.type === 'text' && !f.required)) body[f.key] = v; // allows clearing a field
    }
    setSaving(true);
    try {
      if (editId) await updateItem(endpoint, editId, body); else await createItem(endpoint, body);
      toast(editId ? `${title} updated` : `${title} added`, 'success');
      reset(); await load();
    } catch (err) { toast(apiError(err), 'error'); }
    finally { setSaving(false); }
  };

  const remove = async (row: Row) => {
    const ok = await confirm({ title: `Delete this ${title}?`, message: 'This cannot be undone.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    try { await removeItem(endpoint, String(row._id)); toast(`${title} deleted`, 'success'); await load(); }
    catch (err) { toast(apiError(err), 'error'); }
  };

  const toggleDay = (d: number, key: string) => {
    const cur = form[key] as number[];
    setForm({ ...form, [key]: cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort() });
  };

  return (
    <div className="space-y-5">
      <Card className={editId ? 'ring-2 ring-indigo-300' : ''}>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between sm:col-span-2">
            <h2 className="text-base font-semibold capitalize text-slate-900">{editId ? `Edit ${title}` : `Add ${title}`}</h2>
            {editId && <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">Editing</span>}
          </div>
          {fields.map((f) => (
            <label key={f.key} className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
              <span>{f.label}{f.required && <span className="text-rose-500"> *</span>}</span>
              {f.type === 'days' ? (
                <span className="flex flex-wrap gap-2 pt-0.5">
                  {DAY_NAMES.map((n, d) => {
                    const on = (form[f.key] as number[]).includes(d);
                    return (
                      <button key={n} type="button" onClick={() => toggleDay(d, f.key)}
                        className={`btn-press rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          on ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'}`}>
                        {n}
                      </button>
                    );
                  })}
                </span>
              ) : f.type === 'select' ? (
                <select value={String(form[f.key])} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className={inputCls}>
                  {f.ref && <option value="">Select...</option>}
                  {(f.options ?? refs[f.key] ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input type={f.type === 'number' ? 'number' : f.type === 'password' ? 'password' : 'text'} min={f.min}
                  autoComplete={f.type === 'password' ? 'new-password' : undefined}
                  value={String(form[f.key])} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className={inputCls} />
              )}
            </label>
          ))}
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={saving} className={btnPrimary}>
              {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {saving ? 'Saving...' : editId ? 'Save changes' : `Add ${title}`}
            </button>
            {editId && <button type="button" onClick={reset} className={btnGhost}>Cancel</button>}
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold capitalize text-slate-900">{title} list</h3>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {q ? `${shown.length} of ${rows.length}` : `${rows.length} total`}
            </span>
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${title}s...`}
            className={`${inputCls} max-w-[16rem] py-1.5`} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                {columns.map((c) => <th key={c.label} className="px-5 py-3 font-semibold">{c.label}</th>)}
                <th className="w-44 px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && rows.length === 0 && Array.from({ length: 3 }).map((_, i) => (
                <tr key={i}><td colSpan={columns.length + 1} className="px-5 py-3"><div className="skeleton h-6" /></td></tr>
              ))}
              {shown.map((row, i) => (
                <tr key={String(row._id)} className="anim-fade-up transition hover:bg-indigo-50/60" style={{ animationDelay: `${Math.min(i, 10) * 35}ms` }}>
                  {columns.map((c) => <td key={c.label} className="px-5 py-3 text-slate-700">{c.render(row)}</td>)}
                  <td className="space-x-2 px-5 py-3 text-right">
                    <button onClick={() => startEdit(row)} className={btnSmall}>Edit</button>
                    <button onClick={() => remove(row)} className={btnDanger}>Delete</button>
                  </td>
                </tr>
              ))}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={columns.length + 1} className="px-5 py-12 text-center">
                  <div className="text-3xl">📭</div>
                  <p className="mt-2 text-sm font-medium text-slate-600">No {title}s yet</p>
                  <p className="text-xs text-slate-400">Use the form above to add the first one.</p>
                </td></tr>
              )}
              {!loading && rows.length > 0 && shown.length === 0 && (
                <tr><td colSpan={columns.length + 1} className="px-5 py-10 text-center text-sm text-slate-500">No {title} matches “{q}”.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
