import { useState, type FormEvent } from 'react';
import api, { apiError } from '../api/axios';
import { useUI } from '../components/Feedback';
import { Badge, btnPrimary, Card, inputCls, PageHeader } from '../components/ui';
import { useAuth } from '../context/AuthContext';

/** 0 to 4: very simple strength score for the new password */
function strength(p: string) {
  let s = 0;
  if (p.length >= 6) s++;
  if (p.length >= 10) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return s;
}
const LEVELS = [
  { label: 'Too short', bar: 'bg-slate-300' },
  { label: 'Weak', bar: 'bg-rose-500' },
  { label: 'Okay', bar: 'bg-amber-500' },
  { label: 'Good', bar: 'bg-sky-500' },
  { label: 'Strong', bar: 'bg-emerald-500' },
];

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useUI();
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const initials = user.name.split(' ').map((p: string) => p[0]).slice(0, 2).join('').toUpperCase();
  const level = pw ? strength(pw) : 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 6) { toast('New password must be at least 6 characters', 'error'); return; }
    if (pw !== pw2) { toast('The two new passwords do not match', 'error'); return; }
    setBusy(true);
    try {
      await api.put('/account/password', { currentPassword: cur, newPassword: pw });
      toast('Password changed', 'success');
      setCur(''); setPw(''); setPw2('');
    } catch (err) { toast(apiError(err), 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="My profile" subtitle="Your account details and password." />
      <div className="grid gap-5 md:grid-cols-5">
        <Card className="anim-fade-up md:col-span-2">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl font-bold text-white shadow-lg shadow-indigo-500/30">{initials}</span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{user.name}</h2>
            <p className="text-sm text-slate-500">{user.email}</p>
            <div className="mt-3"><Badge tone={user.role === 'admin' ? 'rose' : user.role === 'teacher' ? 'indigo' : 'emerald'}>{user.role}</Badge></div>
          </div>
        </Card>

        <Card className="anim-fade-up md:col-span-3" style={{ animationDelay: '80ms' }}>
          <h2 className="text-base font-semibold text-slate-900">Change password</h2>
          <form onSubmit={submit} className="mt-4 space-y-4">
            <input type="password" autoComplete="current-password" className={inputCls} placeholder="Current password" value={cur} onChange={(e) => setCur(e.target.value)} required />
            <div>
              <input type="password" autoComplete="new-password" className={inputCls} placeholder="New password (6+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} required />
              {pw && (
                <div className="mt-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((n) => (
                      <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${n <= level ? LEVELS[level].bar : 'bg-slate-200'}`} />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{LEVELS[level].label}</p>
                </div>
              )}
            </div>
            <input type="password" autoComplete="new-password" className={inputCls} placeholder="Repeat new password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
            <button disabled={busy} className={btnPrimary}>
              {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {busy ? 'Saving...' : 'Update password'}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
