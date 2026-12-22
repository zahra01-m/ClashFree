import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiError } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Alert, btnPrimary, inputCls } from '../components/ui';

const POINTS = [
  'Automatic clash-free timetables',
  'Drag and drop with live green / red feedback',
  'Separate Scheduler API for the heavy maths',
];

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/dashboard' : '/my-timetable'} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try { await login(email, password); nav('/'); }
    catch (err) { setError(apiError(err)); }
    finally { setLoading(false); }
  };

  return (
    <div className="mx-auto mt-8 grid max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-indigo-900/10 ring-1 ring-slate-200 md:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-800 to-violet-900 p-8 text-white md:flex">
        <div className="anim-float absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
        <div className="anim-float absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-violet-400/20" style={{ animationDelay: '1.5s' }} />
        <div className="relative">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-xl font-bold ring-1 ring-white/25">C</span>
          <h2 className="mt-5 text-3xl font-bold leading-tight">Clash<span className="text-indigo-300">Free</span></h2>
          <p className="mt-2 text-sm text-indigo-100">Smart timetable generator for universities.</p>
        </div>
        <ul className="relative space-y-3 text-sm">
          {POINTS.map((p, i) => (
            <li key={p} className="anim-fade-up flex items-center gap-2" style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/90 text-xs font-bold text-emerald-950">✓</span>{p}
            </li>
          ))}
        </ul>
      </div>

      <div className="p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500">Log in to see your timetable.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">Email
            <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@university.edu" className={`${inputCls} mt-1`} />
          </label>
          <label className="block text-sm font-medium text-slate-700">Password
            <span className="relative mt-1 block">
              <input autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} type={show ? 'text' : 'password'} placeholder="Password" className={inputCls} />
              <button type="button" onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                {show ? 'Hide' : 'Show'}
              </button>
            </span>
          </label>
          {error && <Alert ok={false}>{error}</Alert>}
          <button disabled={loading} className={`${btnPrimary} w-full py-2.5`}>
            {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-600">No account? <Link className="font-semibold text-indigo-600 hover:text-indigo-800" to="/register">Register</Link></p>
        <button type="button" onClick={() => { setEmail('admin@clashfree.com'); setPassword('admin123'); }}
          className="mt-3 w-full rounded-lg bg-slate-50 px-3 py-2 text-left text-xs text-slate-500 hover:bg-indigo-50">Fill in the demo admin login</button>
      </div>
    </div>
  );
}
