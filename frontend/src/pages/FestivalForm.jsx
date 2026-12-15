import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/client";

export default function FestivalForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        location: '',
        event_date: '',
        registration_start: '',
        registration_end: '',
        ticket_price: '',
        description: '',
        is_published: false,
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    useEffect(() => {
        if (!id) return;
        api.get(`/api/festivals/${id}/update/`)
        .then((res) => setFormData({
            name: res.data.name,
            location: res.data.location,
            event_date: res.data.event_date,
            registration_start: res.data.registration_start,
            registration_end: res.data.registration_end,
            ticket_price: res.data.ticket_price,
            description: res.data.description,
            is_published: res.data.is_published,
        }))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить фестиваль')});
    }, [id])

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (!formData.name || !formData.location || !formData.event_date || !formData.registration_end || !formData.registration_start) {
                setError('Заполните все необходимые поля');
                return;
            }
            if (!id) {
                await api.post('/api/festivals/create/', formData)
            } else {
                await api.patch(`/api/festivals/${id}/update/`, formData)
            }
            navigate('/festivals/history')

        } catch (err) {
            const data = err.response?.data;
            if (data) {
                const messages = Object.values(data).flat().join('; ');
                setError(messages || 'Ошибка сохранения');
            } else {
                setError('Нет связи с сервером');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container">
            <div className="content-card">
                <h2 className="page-title">{id ? 'Редактирование фестиваля' : 'Создание фестиваля'}</h2>
                <form className="app-form" onSubmit={handleSubmit}>
                    <label>
                        Название мероприятия
                        <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required minLength={6} />
                    </label>
                    <label>
                        Локация
                        <input type="text" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} required />
                    </label>
                    <label>
                        Дата мероприятия
                        <input type="date" value={formData.event_date} onChange={(e) => setFormData({...formData, event_date: e.target.value})} required />
                    </label>
                    <label>
                        Дата начала регистрации заявок
                        <input type="date" value={formData.registration_start} onChange={(e) => setFormData({...formData, registration_start: e.target.value})} required />
                    </label>
                    <label>
                        Дата окончания регистрации заявок
                        <input type="date" value={formData.registration_end} onChange={(e) => setFormData({...formData, registration_end: e.target.value})} required />
                    </label>
                    <label>
                        Стоимость входного билета
                        <input type="number" value={formData.ticket_price} onChange={(e) => setFormData({...formData, ticket_price: e.target.value})} />
                    </label>
                    <label>
                        Описание мероприятия
                        <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
                    </label>
                    <label className="checkbox-label">
                        Опубликовать
                        <input type="checkbox" checked={formData.is_published} onChange={(e) => setFormData({...formData, is_published: e.target.checked})} />
                    </label>

                    {error && <div className="message-error">{error}</div>}

                    <button className="btn" type="submit" disabled={loading}>
                        {loading ? '...' : 'Сохранить'}
                    </button>
                </form>
            </div>
        </div>
    )
}