import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AuthForm({mode}) {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [password2, setPassword2] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [phone, setPhone] = useState('');
    const [city, setCity] = useState('');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login, register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        
        try {
            if (mode === 'login') {
                await login(username, password);
            } else {
                const profile = { phone, city };
                if (!email){
                    setError('Email обязателен для регистрации');
                    return;
                }
                if (!username){
                    setError('Username обязателен для регистрации');
                    return
                }
                if (!phone){
                    setError('Номер телефона обязателен для регистрации');
                    return
                }
                if (!firstName){
                    setError('Имя обязательно для регистрации');
                    return
                }
                if (!lastName){
                    setError('Фамилия обязательна для регистрации');
                    return
                }

                await register(username, email, password, password2, firstName, lastName, profile);
            }
            navigate('/');
        } catch (err) {
            const data = err.response?.data;
            if (data) {
                // собираем все ошибки в одну строку
                const messages = Object.values(data).flat().join('; ');
                setError(messages || 'Ошибка авторизации');
            } else {
                setError('Нет связи с сервером');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <h2>
                    {mode === 'login' ? 'Вход' : 'Создать аккаунт'}
                </h2>
                <p className="auth-subtitle">
                    {mode === 'login' ? 'С возвращением в MIDDAY' : 'Присоединяйся к MIDDAY'}
                </p>
                <form className="auth-form" onSubmit={handleSubmit}>
                    <label>
                        Логин
                        <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} placeholder="Введите логин" />
                    </label>
                    {mode === 'register' && (
                        <>
                            <label>
                                Email
                                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required={mode === 'register'} placeholder="Введите email"/>
                            </label>
                            <label>
                                Имя
                                <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required={mode === 'register'} placeholder='Введите имя' />
                            </label>
                            <label>
                                Фамилия
                                <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required={mode === 'register'} placeholder='Введите фамилию' />
                            </label>
                            <label>
                                Номер телефона
                                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required={mode === 'register'}  placeholder='Введите номер телефона'/>
                            </label>
                            <label>
                                Город
                                <input type="text" value={city} onChange={(e) => setCity(e.target.value)}  placeholder='Введите город' />
                            </label>
                        </>
                    )}

                    <label>
                        Пароль
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="Введите пароль"/>
                    </label>
                    {mode === 'register' && (
                        <label>
                            Повторный пароль
                            <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} required={mode === 'register'} minLength={6} placeholder="Повторите пароль"/>
                        </label>
                    )}
                    
                    {error && <div className="message-error">{error}</div>}

                    <button type="submit" disabled={loading}>
                        {loading ? '...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
                    </button>

                    {mode === 'login' ? (
                        <div>
                            <p className="auth-subtitle">Нет аккаунта?</p>
                            <Link to='/register'>Зарегистрироваться</Link>
                        </div>
                    ) : (
                        <div>
                            <p className="auth-subtitle">Уже есть аккаунт?</p>
                            <Link to='/login'>Войти</Link>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}