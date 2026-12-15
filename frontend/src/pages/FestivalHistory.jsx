import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import formatDate from "../utils/formatDate";

export default function FestivalHistory(){
    const [listFestivals, setListFestivals] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        api.get('/api/festivals/history/')
        .then((res) => setListFestivals(res.data))
        .catch((err) => {if (err.response?.status !== 404){setError(err.response?.data?.detail || 'Не удалось загрузить список фестивалей')}});
    }, [])

    return (
        <div className="page-container">
            {error ? <div className="message-error">{error}</div> : (
                <div className="content-card">
                    <h2 className="page-title">История проведения мероприятий</h2>
                    <div className="table-wrapper">
                        <table className="data-table">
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
                                {listFestivals.length > 0 ? (
                                    listFestivals.map((fest) => (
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
                                        <td colSpan={6}>История фестивалей пока пуста. Добавь первый фестиваль!</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}