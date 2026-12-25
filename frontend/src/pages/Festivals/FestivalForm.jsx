import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../api/client";
import { MdCloudUpload, MdOutlineLocationOn, MdCalendarMonth } from "react-icons/md";
import { BiRuble } from "react-icons/bi";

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
    const [poster, setPoster] = useState(null);
    const [posterPreview, setPosterPreview] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!id) return;
        api.get(`/api/festivals/${id}/update/`)
            .then((res) => {
                setFormData({
                    name: res.data.name,
                    location: res.data.location,
                    event_date: res.data.event_date,
                    registration_start: res.data.registration_start,
                    registration_end: res.data.registration_end,
                    ticket_price: res.data.ticket_price,
                    description: res.data.description,
                    is_published: res.data.is_published,
                });
                setPosterPreview(res.data.poster || '');
            })
            .catch((err) => { setError(err.response?.data?.detail || 'Не удалось загрузить фестиваль') });
    }, [id]);

    useEffect(() => {
        return () => {
            if (posterPreview.startsWith('blob:')) {
                URL.revokeObjectURL(posterPreview);
            }
        };
    }, [posterPreview]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (!formData.name || !formData.location || !formData.event_date || !formData.registration_end || !formData.registration_start) {
                setError('Заполните все необходимые поля');
                return;
            }

            const data = new FormData();

            Object.entries(formData).forEach(([key, value]) => {
                data.append(key, value);
            });

            if (poster) {
                data.append('poster', poster);
            }

            if (!id) {
                await api.post('/api/festivals/create/', data, {
                    headers: { 'Content-Type': 'multipart/form-data', },
                });
            } else {
                await api.patch(`/api/festivals/${id}/update/`, data, {
                    headers: { 'Content-Type': 'multipart/form-data', },
                });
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

    const handlePosterChange = (e) => {


        const file = e.target.files[0];

        if (file) {
            setPoster(file);
            setPosterPreview(URL.createObjectURL(file));
        }
    };

    return (
        <div className="page-container">
            <div className="festival-card">
                <h2 className="page-title">{id ? 'Редактирование фестиваля' : 'Создание фестиваля'}</h2>
                <form className="festival-form" onSubmit={handleSubmit}>
                    <div className="festival-layout">
                        <div className="festival-fields">
                            <label>
                                Название мероприятия
                                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required minLength={6} placeholder="Название мероприятия" />
                            </label>
                            <label>
                                Локация
                                <div className="festival-input-icon">
                                    <MdOutlineLocationOn />
                                    <input type="text" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} required placeholder="Введите адрес" />
                                </div>
                            </label>
                            <label>
                                Дата мероприятия
                                <div className="festival-input-icon">
                                    <MdCalendarMonth />
                                    <input type="date" value={formData.event_date} onChange={(e) => setFormData({ ...formData, event_date: e.target.value })} required placeholder="Выберите дату" />
                                </div>
                            </label>
                            <label>
                                Дата начала регистрации заявок
                                <div className="festival-input-icon">
                                    <MdCalendarMonth />
                                    <input type="date" value={formData.registration_start} onChange={(e) => setFormData({ ...formData, registration_start: e.target.value })} required placeholder="Выберите дату" />
                                </div>
                            </label>
                            <label>
                                Дата окончания регистрации заявок
                                <div className="festival-input-icon">
                                    <MdCalendarMonth />
                                    <input type="date" value={formData.registration_end} onChange={(e) => setFormData({ ...formData, registration_end: e.target.value })} required placeholder="Выберите дату" />
                                </div>
                            </label>
                            <label>
                                Стоимость входного билета
                                <div className="festival-input-icon">
                                    <BiRuble />
                                    <input type="number" value={formData.ticket_price} onChange={(e) => setFormData({ ...formData, ticket_price: e.target.value })} placeholder="Введите стоимость" />
                                </div>
                            </label>
                            <label className="festival-description">
                                Описание мероприятия
                                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Расскажите о фестивале..." />
                            </label>
                            <label className="checkbox-label">
                                Опубликовать
                                <input type="checkbox" checked={formData.is_published} onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })} />
                            </label>
                        </div>
                        <div className="festival-poster">
                            <h3>Афиша мероприятия</h3>
                            <div className="poster-preview">
                                {posterPreview ? (
                                    <img src={posterPreview} alt="Предпросмотр афиши" />
                                ) : (
                                    <div className="poster-placeholder">Афиша пока не загружена</div>
                                )}
                            </div>
                            <label className="poster-upload">
                                <span>
                                    <MdCloudUpload className="cloud-upload" />
                                    Выбрать другую фотографию
                                </span>
                                <input type="file" accept="image/*" onChange={handlePosterChange} required={!posterPreview && !id} />
                            </label>
                        </div>
                    </div>

                    {error && <div className="message-error">{error}</div>}

                    <button className="festival-submit" type="submit" disabled={loading}>
                        {loading ? '...' : 'Сохранить'}
                    </button>
                </form>
            </div>
        </div>
    )
}