import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../api/client";
import formatDate from "../../utils/formatDate";
import { MdCalendarMonth, MdOutlineNotifications, MdOutlineEmail, MdCheckCircle, MdErrorOutline, MdOutlineSchedule, MdAutorenew } from "react-icons/md";
import { FaTelegramPlane } from "react-icons/fa";
import { RiUser3Line } from "react-icons/ri";

export default function NotificationDetail() {
    const { id } = useParams();
    const [deliveries, setDeliveries] = useState([]);
    const [error, setError] = useState('');
    const [publication, setPublication] = useState(null);

    const fetchDeliveries = () => {
        api.get(`/api/notifications/history/${id}/deliveries/`)
            .then((res) => setDeliveries(res.data))
            .catch((err) => { setError(err.response?.data?.detail || 'Не удалось загрузить рассылку') });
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

    const handleStart = async () => {
        setError('');
        try {
            await api.post(`/api/notifications/history/${id}/start/`);
            fetchDeliveries();
            fetchPublication();
        } catch (err) {
            const data = err.response?.data;
            if (data) {
                const messages = Object.values(data).flat().join('; ');
                setError(messages || 'Ошибка запуска рассылки');
            } else {
                setError('Нет связи с сервером');
            }
        }
    };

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

    const getCarStatusLabel = (status) => {
        switch (status) {
            case 'approved':
                return 'Одобрен';
            case 'rejected':
                return 'Отклонен';
            case 'pending':
                return 'На рассмотрении';
            default:
                return 'Не указан';
        }
    };

    const getPublicationStatusLabel = (status) => {
        switch (status) {
            case 'completed':
                return 'Завершено';
            case 'processing':
                return 'В обработке';
            case 'partially_failed':
                return 'Частично неудачно';
            case 'failed':
                return 'Ошибка';
            case 'draft':
                return 'Черновик';
            default:
                return 'Неизвестный статус';
        }
    };

    return (
        <div className="page-container">
            <div className="content-card">
                <div className="notification-detail-header">
                    <Link to='/notifications' className="notification-back-link">⇠ Назад к списку</Link>
                    <div className="notification-header-content">
                        <div className="notification-info">
                            <h2>Рассылка №{publication?.id}</h2>
                            <div className="notification-meta">
                                <div className="notification-meta-item">
                                    <MdCalendarMonth className="notification-meta-icon" />
                                    <div>
                                        <strong>{publication?.festival_name || '—'}</strong>
                                        <span>{formatDate(publication?.created_at)}</span>
                                    </div>
                                </div>
                                <div className="notification-meta-item">
                                    <RiUser3Line className="notification-meta-icon" />
                                    <div>
                                        <strong>{publication?.user_name || '—'}</strong>
                                        <span>Организатор</span>
                                    </div>
                                </div>
                                <span className={`publication-status status-${publication?.status}`}>{getPublicationStatusLabel(publication?.status)}</span>

                            </div>
                        </div>
                    </div>
                    <div className="notification-statistics">
                        <div className="notification-stat-card">
                            <MdOutlineNotifications className="stat-icon stat-total" />
                            <span>Всего</span>
                            <strong>{publication?.total_deliveries ?? 0}</strong>
                        </div>
                        <div className="notification-stat-card">
                            <MdOutlineEmail className="stat-icon stat-email" />
                            <span>Email</span>
                            <strong>{deliveries.filter(del => del.channel === 'email').length}</strong>
                        </div>
                        <div className="notification-stat-card">
                            <FaTelegramPlane className="stat-icon stat-telegram" />
                            <span>Telegram</span>
                            <strong>{deliveries.filter(del => del.channel === 'telegram').length}</strong>
                        </div>
                        <div className="notification-stat-card">
                            <MdCheckCircle className="stat-icon stat-success" />
                            <span>Успешно</span>
                            <strong>{publication?.sent_count ?? 0}</strong>
                        </div>
                        <div className="notification-stat-card">
                            <MdErrorOutline className="stat-icon stat-error" />
                            <span>Ошибки</span>
                            <strong>{publication?.failed_count ?? 0}</strong>
                        </div>
                        <div className="notification-stat-card">
                            <MdOutlineSchedule className="stat-icon stat-pending" />
                            <span>Ожидают</span>
                            <strong>{publication?.pending_count ?? 0}</strong>
                        </div>
                        <div className="notification-stat-card">
                            <MdAutorenew className="stat-icon stat-processing" />
                            <span>В процессе</span>
                            <strong>{publication?.processing_count ?? 0}</strong>
                        </div>
                    </div>
                </div>
                <div className="notification-deliveries-wrapper">
                    {error && <div className="message-error">{error}</div>}
                    {publication?.status === 'draft' && (<button className="notification-action-button" type="button" onClick={handleStart}>Запустить рассылку</button>)}
                    {(publication?.status === 'failed' || publication?.status === 'partially_failed') && (<button className="notification-action-button" type="button" onClick={handleRetry}>Повторить рассылку</button>)}
                    <table className="notification-deliveries-table">
                        <thead>
                            <tr>
                                <th>Участник</th>
                                <th>Автомобиль</th>
                                <th>Результат рассмотрения</th>
                                <th>Способ связи</th>
                                <th>Статус отправки</th>
                                <th>Количество попыток</th>
                                <th>Последняя ошибка</th>
                                <th>Дата отправки</th>
                                <th>Начало обработки</th>
                                <th>Заявка</th>
                            </tr>
                        </thead>
                        <tbody>
                            {deliveries.length > 0 ? (
                                deliveries.map((del) => (
                                    <tr key={del.id}>
                                        <td>{del.participant_name || '—'}</td>
                                        <td>{del.car_name || '—'}</td>
                                        <td>
                                            <span className={`car-status car-${del.car_status}`}>
                                                {getCarStatusLabel(del.car_status)}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`delivery-channel channel-${del.channel}`}>
                                                {del.channel === 'email' ? (
                                                    <>
                                                        <MdOutlineEmail />
                                                        Email
                                                    </>
                                                ) : (
                                                    <>
                                                        <FaTelegramPlane />
                                                        Telegram
                                                    </>
                                                )}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`delivery-status delivery-${del.status}`}>
                                                {getStatusLabel(del.status)}
                                            </span>
                                        </td>
                                        <td>{del.attempts}</td>
                                        <td className="delivery-error-cell">
                                            {del.last_error ? (
                                                <span title={del.last_error}>
                                                    {del.last_error}
                                                </span>
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                        <td>{formatDate(del.sent_at)}</td>
                                        <td>{formatDate(del.processing_started_at)}</td>
                                        <td>
                                            <Link to={`/applications/${del.application}`} className="delivery-application-link">
                                                Заявка #{del.application}
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={10}>{deliveries.length > 0 ? 'По выбранным фильтрам уведомлений не найдено' : 'Список уведомлений пуст'}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}