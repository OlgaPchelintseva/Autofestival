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
        <div className="profile-container">
            {user && (isEditing ? (
                <div className="profile-card profile-edit-card">
                    <h2 className="profile-title">Редактирование данных</h2>
                    <div className="profile-edit-form">
                        <div className="profile-edit-grid">
                            <label>
                                Имя
                                <input type="text" value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})} required />
                            </label>
                            <label>
                                Фамилия
                                <input type="text" value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})} required />
                            </label>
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
                        </div>
                        <div className="profile-edit-details">
                            <p>Логин: <span>{user.username}</span></p>
                            <p>Телеграм: <span>{user.telegram_linked ? 'Привязан' : 'Не привязан'}</span></p>
                        </div>
                    </div>
                    <div className="profile-edit-actions">
                        <button className="profile-save-button" onClick={handleUpdateUser}>Сохранить</button>
                        <button className="profile-cancel-button" onClick={handleCancelUser}>Отмена</button>
                    </div>
                </div>
            ) : (
                <div className="profile-card">
                    <h2 className='profile-title'>Личный кабинет</h2>
                    <div className="profile-header">
                        <div className="profile-avatar">
                            <span>
                                {user.first_name?.charAt(0).toUpperCase()}
                            </span>
                        </div>
                        <div className="profile-header-info">
                            <h3>{user.first_name} {user.last_name}</h3>
                            <p>@{user.username}</p>
                            <span className={user.telegram_linked ? 'telegram-linked' : 'telegram-unlinked'}>
                                <span className="profile-telegram-dot"></span>
                                Telegram {user.telegram_linked ? 'Привязан' : 'Не привязан'}
                            </span>
                        </div>
                    </div>
                    <h3 className="profile-section-title">Контактная информация</h3>
                    <div className="profile-info-grid">
                        <div className="profile-info-item">
                            <span>Email</span>
                            <p>{user.email}</p>
                        </div>
                        <div className="profile-info-item">
                            <span>Номер телефона</span>
                            <p>{user.phone}</p>
                        </div>
                        <div className="profile-info-item">
                            <span>Город</span>
                            <p>{user.city || 'Не указан'}</p>
                        </div>
                    </div>
                    <button className="profile-edit-button" onClick={() => {setError(''), setIsEditing(true)}}>Редактировать профиль</button>
                </div>
            ))}

            {error && <p className="message-error">{error}</p>}
        </div>
    )
}