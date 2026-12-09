import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div>
            <header>
                <Link to="/">MIDDAY</Link>
                {user && (
                    <nav>
                        <Link to="/my-profile">Личный кабинет</Link>
                        <Link to="/cars">Мой гараж</Link>
                        {user.is_organizer && (
                            <Link to="/manager-room">Кабинет организатора</Link>
                        )}
                        <span>{user.username}</span>
                        <button onClick={handleLogout}>Выйти</button>
                    </nav>
                )}
            </header>
            <main>
                <Outlet />
            </main>
        </div>
    );
}