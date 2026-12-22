import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import MyTimetable from './pages/MyTimetable';
import TimetablePage from './pages/TimetablePage';

export default function App() {
  const { user } = useAuth();
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/timetable" element={<ProtectedRoute roles={['admin']}><TimetablePage /></ProtectedRoute>} />
        <Route path="/my-timetable" element={<ProtectedRoute><MyTimetable /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to={user ? (user.role === 'admin' ? '/timetable' : '/my-timetable') : '/login'} replace />} />
      </Routes>
    </>
  );
}
