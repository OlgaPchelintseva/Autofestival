import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function OrganizerRoute() {
    const { user, loading} = useAuth();

    if (loading) return <div>Загрузка...</div>;
    if (!user) return <Navigate to='/login' replace />;
    if (!user.is_organizer) return <Navigate to='/' replace />;
    return <Outlet />;
}