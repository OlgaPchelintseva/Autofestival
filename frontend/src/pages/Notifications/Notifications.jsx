import { useState, useEffect } from "react";
import api from "../../api/client";
import formatDate from "../../utils/formatDate";
import { Link } from "react-router-dom";
import CreatePublicationModal from "../../components/CreatePublicationModal";

export default function Notifications() {
    const [publications, setPublications] = useState([]);
    const [error, setError] = useState('');
    const [searchFestivalName, setSearchFestivalName] = useState('');
    const [selectedFestival, setSelectedFestival] = useState('');
    const [selectedPublicationType, setSelectedPublicationType] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    const fetchPublications = () => {
        api.get('/api/notifications/history/')
            .then((res) => { setPublications(res.data.results || res.data); setIsLoading(false); })
            .catch((err) => { setError(err.response?.data?.detail || 'Не удалось загрузить список рассылок'); setIsLoading(false); });
    }

    useEffect(() => {
        fetchPublications();
    }, [])

    const getPublicationTypeLabel = (typePublication) => {
        switch (typePublication) {
            case 'results':
                return 'Рассылка результатов';
            case 'information':
                return 'Информационная рассылка';
            default:
                return 'Неизвестный тип рассылки';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'draft':
                return 'Черновик';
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

    const festivals = [...new Map(
        publications.filter((pub) => (pub.festival && pub.festival_name)).map((pub) => [pub.festival, pub.festival_name])
    ).entries()];

    const filteredPublications = publications.filter((pub) => {
        const matchesName = String(pub.festival_name || '').toLowerCase().includes(searchFestivalName.trim().toLowerCase());

        const matchesFestival = selectedFestival === '' || String(pub.festival) === selectedFestival;

        const matchesPublicationType = selectedPublicationType === '' || String(pub.type_publication) === selectedPublicationType;

        const matchesStatus = selectedStatus === '' || String(pub.status) === selectedStatus;

        return matchesName && matchesFestival && matchesPublicationType && matchesStatus;
    });

    const resetFilters = () => {
        setSearchFestivalName('');
        setSelectedFestival('');
        setSelectedPublicationType('');
        setSelectedStatus('');
    };

    return (
        <div className="notifications-container">
            <div className="notifications-heading">
                <h2>Массовые рассылки</h2>
                <button type="button" className="notification-create-btn" onClick={() => setIsCreateModalOpen(true)}>Сформировать новую рассылку</button>
            </div>
            <div className="notification-content">
                <div className="notifications-filters">
                    <input type="text" placeholder="Поиск по названию мероприятия" value={searchFestivalName} onChange={(e) => setSearchFestivalName(e.target.value)} />
                    <select value={selectedFestival} onChange={(e) => setSelectedFestival(e.target.value)}>
                        <option value="">Все мероприятия</option>
                        {festivals.map(([id, name]) => (
                            <option key={id} value={id}>{name}</option>
                        ))}
                    </select>
                    <select value={selectedPublicationType} onChange={(e) => setSelectedPublicationType(e.target.value)}>
                        <option value="">Все типы</option>
                        <option value="results">Рассылка результатов</option>
                        <option value="information">Информационная рассылка</option>
                    </select>
                    <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
                        <option value="">Все статусы</option>
                        <option value="draft">Черновик</option>
                        <option value="processing">В обработке</option>
                        <option value="completed">Завершено</option>
                        <option value="partially_failed">Частично неудачно</option>
                        <option value="failed">Ошибка</option>
                    </select>
                    <button type="button" onClick={resetFilters}>Сбросить фильтры</button>
                </div>
                <div className="notifications-table-wrapper">
                    <table className="notifications-table">
                        <thead>
                            <tr>
                                <th>№</th>
                                <th>Мероприятие</th>
                                <th>Тип рассылки</th>
                                <th>Дата формирования</th>
                                <th>Отправитель</th>
                                <th>Статус</th>
                                <th>Статистика</th>
                                <th>Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={8}>Загрузка рассылок...</td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={8}>Не удалось загрузить рассылки</td>
                                </tr>
                            ) : filteredPublications.length > 0 ? (
                                filteredPublications.map((pub) => (
                                    <tr key={pub.id}>
                                        <td>#{pub.id}</td>
                                        <td>{pub.festival_name || '—'}</td>
                                        <td>{getPublicationTypeLabel(pub.type_publication)}</td>
                                        <td>{formatDate(pub.created_at)}</td>
                                        <td>{pub.user_name}</td>
                                        <td>
                                            <span className={`notification-status ${pub.status}`}>
                                                {getStatusLabel(pub.status)}
                                            </span>
                                        </td>
                                        <td>{pub.total_deliveries ? `${pub.sent_count}/${pub.total_deliveries}` : '—'}</td>
                                        <td><Link to={`/notifications/${pub.id}/detail`} className="notification-open-btn">Открыть ⇢</Link></td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={8}>{publications.length > 0 ? 'По выбранным фильтрам рассылок не найдено' : 'Список рассылок пока пуст'}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {error && <div className="message-error">{error}</div>}

            {isCreateModalOpen && <CreatePublicationModal onClose={() => setIsCreateModalOpen(false)} />}
        </div>
    );
}