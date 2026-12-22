import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) return null;
  return (
    <nav className="flex items-center gap-4 bg-indigo-700 px-4 py-3 text-white">
      <span className="font-bold">ClashFree</span>
      {user.role === 'admin' && <Link to="/timetable">Timetable (admin)</Link>}
      <Link to="/my-timetable">My timetable</Link>
      <span className="ml-auto text-sm">{user.name} ({user.role})</span>
      <button className="rounded bg-white/20 px-3 py-1" onClick={() => { logout(); nav('/login'); }}>Logout</button>
    </nav>
  );
}
