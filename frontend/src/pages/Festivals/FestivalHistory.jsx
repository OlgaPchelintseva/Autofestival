import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import formatDate from "../../utils/formatDate";

export default function FestivalHistory() {
    const [listFestivals, setListFestivals] = useState([]);
    const [error, setError] = useState(null);
    const [searchName, setSearchName] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');

    useEffect(() => {
        api.get('/api/festivals/history/')
            .then((res) => setListFestivals(res.data))
            .catch((err) => { if (err.response?.status !== 404) { setError(err.response?.data?.detail || 'Не удалось загрузить список фестивалей') } });
    }, [])

    const locations = [...new Set(listFestivals.map(fest => fest.location).filter(Boolean))];

    const filteredFestivals = listFestivals.filter((fest) => {
        const matchesName = fest.name.toLowerCase().includes(searchName.toLowerCase());
        const matchesLocation = !selectedLocation || fest.location === selectedLocation;
        const matchesDateFrom = !dateFrom || fest.event_date >= dateFrom;
        const matchesDateTo = !dateTo || fest.event_date <= dateTo;

        return matchesName && matchesLocation && matchesDateFrom && matchesDateTo;
    });

    const resetFilters = () => {
        setSearchName('');
        setDateFrom('');
        setDateTo('');
        setSelectedLocation('');
    };

    return (
        <div className="history-container">
            {error ? <div className="message-error">{error}</div> : (
                <div className="history-card">
                    <h2>История фестивалей</h2>
                    <p>Архив ранее проведённых автомобильных мероприятий</p>
                    <div className="festival-history-content">
                        <div className="festival-history-filters">
                            <div>
                                <label>
                                    Название мероприятия
                                    <input type="text" placeholder="Поиск по названию..." value={searchName} onChange={(e) => setSearchName(e.target.value)} />
                                </label>
                            </div>
                            <div>
                                <label>
                                    Локация
                                    <select value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)}>
                                        <option value="">Все локации</option>
                                        {locations.map((location) => (
                                            <option key={location} value={location}>
                                                {location}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                            <div>
                                <label>
                                    Дата проведения с
                                    <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                                </label>
                            </div>
                            <div>
                                <label>
                                    Дата проведения по
                                    <input type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} />
                                </label>
                            </div>
                            <button type="button" className="festival-history-reset" onClick={resetFilters}>Сбросить фильтры</button>
                        </div>
                        <div className="festival-history-count">
                            Найдено мероприятий: <strong>{filteredFestivals.length}</strong>
                        </div>
                        <div className="festival-history-table-wrapper">
                            <table className="festival-history-table">
                                <thead>
                                    <tr>
                                        <th>Дата проведения</th>
                                        <th>Название</th>
                                        <th>Локация</th>
                                        <th>Начало регистрации</th>
                                        <th>Конец регистрации</th>
                                        <th>Стоимость билета</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredFestivals.length > 0 ? (
                                        filteredFestivals.map((fest) => (
                                            <tr key={fest.id}>
                                                <td>{formatDate(fest.event_date)}</td>
                                                <td><Link to={`/festivals/${fest.id}`}>{fest.name}</Link></td>
                                                <td>{fest.location}</td>
                                                <td>{formatDate(fest.registration_start)}</td>
                                                <td>{formatDate(fest.registration_end)}</td>
                                                <td>{fest.ticket_price} руб.</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={6}>
                                                {listFestivals.length === 0
                                                    ? 'История фестивалей пока пуста.'
                                                    : 'По заданным параметрам ничего не найдено.'}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}