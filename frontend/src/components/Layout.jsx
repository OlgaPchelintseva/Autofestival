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
        <div className='app'>
            <header className='header'>
                <Link to="/" className='header-logo'>MIDDAY</Link>
                {!user && (<nav className='header-nav btn'><Link to='/login'>Войти</Link></nav>)}
                {user && (
                    <nav className='header-nav'>
                        <Link to="/my-profile">Личный кабинет</Link>
                        <Link to="/cars">Мой гараж</Link>
                        {user.is_organizer && (
                            <Link to="/manager-room">Кабинет организатора</Link>
                        )}
                        <span className='header-username'>{user.username}</span>
                        <button className='btn' onClick={handleLogout}>Выйти</button>
                    </nav>
                )}
            </header>
            <main className='main'>
                <Outlet />
            </main>
        </div>
    );
}