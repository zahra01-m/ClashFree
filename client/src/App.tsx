import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import './theme.css';
import { UIProvider } from './components/Feedback';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ThemeToggle from './components/ThemeToggle';
import { useAuth } from './context/AuthContext';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import ManageData from './pages/ManageData';
import MyTimetable from './pages/MyTimetable';
import Profile from './pages/Profile';
import Register from './pages/Register';
import SystemPage from './pages/SystemPage';
import TimetablePage from './pages/TimetablePage';

const TITLES: Record<string, string> = {
  '/login': 'Login', '/register': 'Register', '/dashboard': 'Dashboard', '/data': 'Manage data',
  '/timetable': 'Timetable', '/system': 'System', '/my-timetable': 'My timetable', '/profile': 'My profile',
};

export default function App() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => { document.title = `${TITLES[pathname] ?? 'Welcome'} · ClashFree`; }, [pathname]);

  return (
    <UIProvider>
      <Navbar />
      {!user && <ThemeToggle floating />}
      <main className="mx-auto max-w-7xl px-4 py-6">
        {/* key = pathname, so every page change replays the fade-in animation */}
        <div key={pathname} className="anim-fade-up">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<ProtectedRoute roles={['admin']}><Dashboard /></ProtectedRoute>} />
            <Route path="/data" element={<ProtectedRoute roles={['admin']}><ManageData /></ProtectedRoute>} />
            <Route path="/timetable" element={<ProtectedRoute roles={['admin']}><TimetablePage /></ProtectedRoute>} />
            <Route path="/system" element={<ProtectedRoute roles={['admin']}><SystemPage /></ProtectedRoute>} />
            <Route path="/my-timetable" element={<ProtectedRoute><MyTimetable /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to={user ? (user.role === 'admin' ? '/dashboard' : '/my-timetable') : '/login'} replace />} />
          </Routes>
        </div>
      </main>
      <footer className="no-print pb-6 text-center text-xs text-slate-400">
        ClashFree · Smart Timetable Generator · CSC337 Advanced Web Technologies
        <p className="mt-1 text-sm font-semibold text-slate-600">Developed By ZAHRA MUSHTAQ</p>
      </footer>
    </UIProvider>
  );
}
