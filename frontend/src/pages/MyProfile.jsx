import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function MyProfile(){
    const { user, updateUser } = useAuth();
    const [isEditing, setIsEditing] = useState(false);
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        city: '',
    })

    useEffect(() => {
        if (user) {
            setFormData({
                    first_name: user.first_name,
                    last_name: user.last_name,
                    email: user.email,
                    phone: user.phone,
                    city: user.city,
            });
        }
    }, [user])

    async function handleUpdateUser(){
        try{
            setError('');
            await updateUser(formData);
            setIsEditing(false);
        } catch (err) {
            setError(err.response?.data?.detail || 'Не удалось обновить профиль')
        }
    }

    function handleCancelUser(){
        setError('');
        setFormData({
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                phone: user.phone,
                city: user.city,
        });
        setIsEditing(false);
    }

    return (
        <div className="page-container">
            {user && (isEditing ? (
                <div className="content-card">
                    <h2 className="page-title">Редактирование данных</h2>
                    <div className="app-form">
                        <label>
                            Имя
                            <input type="text" value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})} required />
                        </label>
                        <label>
                            Фамилия
                            <input type="text" value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})} required />
                        </label>
                        <p>Логин: {user.username}</p>
                        <label>
                            Email
                            <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} required />
                        </label>
                        <label>
                            Номер телефона
                            <input type="tel" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} required />
                        </label>
                        <label>
                            Город
                            <input type="text" value={formData.city || ''} onChange={(e) => setFormData({...formData, city: e.target.value})} />
                        </label>
                        <p>Телеграм: {user.telegram_linked ? 'Привязан' : 'Не привязан'}</p>
                    </div>
                    <div className="form-buttons">
                        <button onClick={handleUpdateUser}>Сохранить</button>
                        <button onClick={handleCancelUser}>Отмена</button>
                    </div>
                </div>
            ) : (
                <div>
                    <h2 className="page-title">Личный кабинет</h2>
                    <div className="info-section">
                        <p>{user.first_name} {user.last_name}</p>
                        <p>Логин: {user.username}</p>
                        <p>Email: {user.email}</p>
                        <p>Номер телефона: {user.phone}</p>
                        <p>Город: {user.city || 'Не указан'}</p>
                        <p>Телеграм: {user.telegram_linked ? 'Привязан' : 'Не привязан'}</p>
                    </div>
                    <button className="btn" onClick={() => {setError(''), setIsEditing(true)}}>Редактировать</button>
                </div>
            ))}

            {error && <p className="message-error">{error}</p>}
        </div>
    )
}