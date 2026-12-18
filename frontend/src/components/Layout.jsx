import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';
import api from '../api/client';
import { IoSunnyOutline, IoMoonOutline } from "react-icons/io5";

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [festival, setFestival] = useState(null);
    const [error, setError] = useState('');
    const location = useLocation();
    const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light')

    const fetchFestival = () => {
        api.get('/api/festivals/current/')
        .then((res) => {setFestival(res.data); setError('');})
        .catch((err) => {
            if (err.response?.status === 404) {
                setFestival(null);
            } else {
                setError(err.response?.data?.detail || 'Не удалось загрузить фестиваль');
            }
        })
    }

    useEffect(() => {
        fetchFestival()
    }, [location.pathname]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {fetchFestival();}
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }, [theme])

    const today = new Date().toLocaleDateString('en-CA', {timeZone: 'Asia/Novosibirsk'})
    const isRegistrationOpen = festival?.is_published && today <= festival.registration_end
    const toggleTheme = () => {
        setTheme(theme === 'light' ? 'dark' : 'light')
    };

    return (
        <div className='app'>
            <header>
                <Link to="/" className='header-logo'>
                    {theme === 'light' ? 
                        <img className='img-logo' src="/images/midday-logo-sun.png" alt="MIDDAY — автомобильный клуб" /> 
                        : 
                        <img className='img-logo' src="/images/midday-logo-moon.png" alt="MIDDAY — автомобильный клуб" />
                    }
                    
                </Link>
                    <nav className='header-nav'>
                        <div className='header-nav-main'>
                            {isRegistrationOpen && (
                                <NavLink to={user ? '/application/create' : '/login'} className="header-send">
                                    Отправить заявку
                                </NavLink>    
                            )}
                            {!user && (
                                <>
                                    <NavLink to='/login'>Войти</NavLink>
                                    <NavLink to='/register'>Зарегистрироваться</NavLink>
                                </>
                            )}
                            {user && (
                                <>
                                    <NavLink to="/cars">Мой гараж</NavLink>
                                    <NavLink to="/my-profile">Личный кабинет</NavLink>
                                    
                                    {user.is_organizer && (
                                        <NavLink to="/manager-room">Кабинет организатора</NavLink>
                                    )}
                                </>
                            )}
                        </div>
                        {user && (
                            <div className='header-user'>
                                <span className='header-username'>{user.username}</span>
                                <button className='header-logout' onClick={handleLogout}>Выйти</button>
                            </div>
                        )}
                        <button className='theme-toggle' onClick={toggleTheme}>{theme === 'light' ? <IoSunnyOutline /> : <IoMoonOutline />}</button>
                    </nav>
            </header>
            {error && <div className='message-error'>{error}</div>}
            <main className='main'>
                <Outlet />
            </main>
            <footer>
                <div className='footer-links'>
                    <Link>О нас</Link>
                    <Link>Контакты</Link>
                </div>
                <div className='footer-documents'>
                    <Link>Политика обработки персональных данных</Link>
                </div>
                <div className='footer-brand'>
                    {theme === 'light' ? 
                        <img className='img-logo' src="/images/midday-logo-sun.png" alt="MIDDAY — автомобильный клуб" /> 
                        : 
                        <img className='img-logo' src="/images/midday-logo-moon.png" alt="MIDDAY — автомобильный клуб" />
                    }
                    <p>MIDDAY - свобода самовыражения в сердце Сибири. <br/>Стиль, закалённый характером.</p>
                </div>
                <div className='footer-bottom'>
                    <p>© {new Date().getFullYear()} MIDDAY. Все права защищены.</p>
                </div>

            </footer>
        </div>
    );
}