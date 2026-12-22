import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import api, { apiError } from '../api/axios';
import { Alert, btnPrimary, inputCls } from '../components/ui';

// Public sign-up for teachers and students (admin accounts are never created here)
export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setBusy(true); setError('');
    try { await api.post('/auth/register', form); setDone(true); }
    catch (err) { setError(apiError(err)); }
    finally { setBusy(false); }
  };

  if (done) {
    return (
      <div className="anim-pop mx-auto mt-12 max-w-md rounded-3xl bg-white p-8 text-center shadow-xl ring-1 ring-slate-200">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-600">✓</span>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Account created</h1>
        <p className="mt-2 text-sm text-slate-600">
          An admin must link your account to your {form.role === 'teacher' ? 'teacher profile' : 'section'} before your timetable appears.
        </p>
        <Link to="/login" className={`${btnPrimary} mt-6`}>Go to login</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-8 max-w-md space-y-4 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create account</h1>
        <p className="mt-1 text-sm text-slate-500">For teachers and students.</p>
      </div>
      {error && <Alert ok={false}>{error}</Alert>}
      <input className={inputCls} placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      <input className={inputCls} type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      <input className={inputCls} type="password" placeholder="Password (6+ characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
      <div className="grid grid-cols-2 gap-2">
        {(['student', 'teacher'] as const).map((r) => (
          <button key={r} type="button" onClick={() => setForm({ ...form, role: r })}
            className={`btn-press rounded-xl border px-3 py-2 text-sm font-medium capitalize transition ${
              form.role === r ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-200' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
            {r}
          </button>
        ))}
      </div>
      <button disabled={busy} className={`${btnPrimary} w-full py-2.5`}>{busy ? 'Creating...' : 'Register'}</button>
      <p className="text-center text-sm text-slate-600">Already have an account? <Link className="font-semibold text-indigo-600 hover:text-indigo-800" to="/login">Log in</Link></p>
    </form>
  );
}
