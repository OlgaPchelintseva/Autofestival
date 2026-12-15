import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
    const [mode, setMode] = useState('login');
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
                <h1 className="auth-logo">MIDDAY</h1>
                <div className="auth-tabs">
                    <button onClick={() => setMode('login')}>Вход</button>
                    <button onClick={() => setMode('register')}>Регистрация</button>
                </div>
                <form className="app-form" onSubmit={handleSubmit}>
                    <label>
                        Логин
                        <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} />
                    </label>
                    {mode === 'register' && (
                        <>
                            <label>
                                Email
                                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required={mode === 'register'} />
                            </label>
                            <label>
                                Имя
                                <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required={mode === 'register'} />
                            </label>
                            <label>
                                Фамилия
                                <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required={mode === 'register'} />
                            </label>
                            <label>
                                Номер телефона
                                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required={mode === 'register'} />
                            </label>
                            <label>
                                Город
                                <input type="text" value={city} onChange={(e) => setCity(e.target.value)} />
                            </label>
                        </>
                    )}

                    <label>
                        Пароль
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
                    </label>
                    {mode === 'register' && (
                        <label>
                            Повторный пароль
                            <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} required={mode === 'register'} minLength={6}/>
                        </label>
                    )}
                    
                    {error && <div className="message-error">{error}</div>}

                    <button className="btn" type="submit" disabled={loading}>
                        {loading ? '...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
                    </button>
                </form>
            </div>
        </div>
    );
}