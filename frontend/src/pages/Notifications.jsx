import { useState, useEffect } from "react";
import api from "../api/client";
import formatDate from "../utils/formatDate";
import { Link } from "react-router-dom";

export default function Notifications(){
    const [publications, setPublications] = useState([]);
    const [error, setError] = useState('');

    const fetchPublications = () => {
        api.get('/api/notifications/history/')
        .then((res) => setPublications(res.data.results || res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить список рассылок')});
    }

    useEffect(() => {
        fetchPublications();
    }, [])

    const handlePublish = async () => {
        setError('');

        try {
            await api.post('/api/notifications/publish/');
            fetchPublications();
            setError('');
        } catch (err) {
            const data = err.response?.data;
            if (data){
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
                return 'В обработке';
            case 'completed':
                return 'Завершено';
            case 'partially_failed':
                return 'Частично неудачно';
            case 'failed':
                return 'Ошибка';
            default:
                return 'Неизвестный статус';
        }
    };

    return (
        <div className="page-container">
            <div className="content-card">
                <h2>Массовая рассылка результатов</h2>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>№ рассылки</th>
                                <th>Дата запуска</th>
                                <th>Организатор</th>
                                <th>Статус рассылки</th>
                                <th>Всего уведомлений</th>
                                <th>Успешно отправлено</th>
                                <th>Не удалось отправить</th>
                                <th>Ожидают отправки</th>
                                <th>Отправляются</th>
                            </tr>
                        </thead>
                        <tbody>
                            {publications.length > 0 ? (
                                publications.map((pub) => (
                                    <tr key={pub.id}>
                                        <td><Link to={`/notifications/${pub.id}/detail`}>Рассылка {pub.id}</Link></td>
                                        <td>{formatDate(pub.created_at)}</td>
                                        <td>{pub.user}</td>
                                        <td>{getStatusLabel(pub.status)}</td>
                                        <td>{pub.total_deliveries}</td>
                                        <td>{pub.sent_count}</td>
                                        <td>{pub.failed_count}</td>
                                        <td>{pub.pending_count}</td>
                                        <td>{pub.processing_count}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={9}>{publications.length > 0 ? 'По выбранным фильтрам рассылок не найдено' : 'Список рассылок пока пуст'}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <button type="button" onClick={handlePublish}>Запустить рассылку</button>
                {error && <div className="message-error">{error}</div>}
            </div>

        </div>
    );
}