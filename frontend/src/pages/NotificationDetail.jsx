import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/client";
import formatDate from "../utils/formatDate";

export default function NotificationDetail(){
    const { id } = useParams();
    const [deliveries, setDeliveries] = useState([]);
    const [error, setError] = useState('');
    const [publication, setPublication] = useState(null);

    const fetchDeliveries = () => {
        api.get(`/api/notifications/history/${id}/deliveries/`)
        .then((res) => setDeliveries(res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить рассылку')});
    }
    const fetchPublication = () => {
        api.get('/api/notifications/history/')
        .then((res) => {
            const publications = res.data.results || res.data;
            const currentPublication = publications.find((pub) => String(pub.id) === String(id));
            setPublication(currentPublication || null);
        })
        .catch((err) => setError(err.response?.data?.detail || 'Не удалось загрузить данные рассылки'));
    };

    useEffect(() => {
        if (!id) return;
        fetchDeliveries();
        fetchPublication();
    }, [id]);

     useEffect(() => {
        if (publication?.status !== 'processing') return;
        const interval = setInterval(() => {
            fetchDeliveries();
            fetchPublication();
        }, 5000);

        return () => clearInterval(interval);
     }, [publication?.status, id])

    const handleRetry = async () => {
        setError('');
        try {
            await api.post(`/api/notifications/retry/${id}/`);
            fetchDeliveries();
            fetchPublication();
            setError('');
        } catch (err) {
            const data = err.response?.data;
            if (data) {
                const messages = Object.values(data).flat().join('; ');
                setError(messages || 'Ошибка отправки');
            } else {
                setError('Нет связи с сервером');
            }
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'processing':
                return 'В процессе отправки';
            case 'pending':
                return 'Ожидает отправки';
            case 'sent':
                return 'Отправлено';
            case 'failed':
                return 'Ошибка';
            default:
                return 'Неизвестный статус';
        }
    };

    const getChannelLabel = (channel) => {
        switch (channel) {
            case 'email':
                return 'Электронная почта';
            case 'telegram':
                return 'Telegram';
            default:
                return 'Неизвестный канал';
        }
    };

    return (
        <div className="page-container">
            <div className="content-card">
                <h2>Детали рассылки</h2>
                <div className="table-wrapper">
                    {error && <div className="message-error">{error}</div>}
                    {(publication?.status === 'failed' || publication?.status === 'partially_failed') && <button type="button" onClick={handleRetry}>Повторить рассылку</button>}
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>№ уведомления</th>
                                <th>ID заявки</th>
                                <th>Способ связи</th>
                                <th>Статус отправки уведомления</th>
                                <th>Количество попыток</th>
                                <th>Последняя ошибка</th>
                                <th>Дата успешной отправки уведомления</th>
                                <th>Начало обработки уведомления</th>
                            </tr>
                        </thead>
                        <tbody>
                            {deliveries.length > 0 ? (
                                deliveries.map((del) => (
                                    <tr key={del.id}>
                                        <td>{del.id}</td>
                                        <td><Link to={`/applications/${del.application}`}>Заявка {del.application}</Link></td>
                                        <td>{getChannelLabel(del.channel)}</td>
                                        <td>{getStatusLabel(del.status)}</td>
                                        <td>{del.attempts}</td>
                                        <td>{del.last_error || '—'}</td>
                                        <td>{formatDate(del.sent_at)}</td>
                                        <td>{formatDate(del.processing_started_at)}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={8}>{deliveries.length > 0 ? 'По выбранным фильтрам уведомлений не найдено' : 'Список уведомлений пуст'}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}