import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiError } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('admin@clashfree.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/timetable' : '/my-timetable'} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try { await login(email, password); nav('/'); }
    catch (err) { setError(apiError(err)); }
    finally { setLoading(false); }
  };

  return (
    <div className="mx-auto mt-20 max-w-sm space-y-4 rounded border p-6 shadow">
      <h1 className="text-xl font-bold">ClashFree login</h1>
      <form onSubmit={submit} className="space-y-3">
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded border p-2" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Password" className="w-full rounded border p-2" />
        {error && <p className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">{error}</p>}
        <button disabled={loading} className="w-full rounded bg-indigo-600 py-2 text-white disabled:opacity-60">
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      <p className="text-xs text-gray-500">Demo: admin@clashfree.com / admin123</p>
    </div>
  );
}
