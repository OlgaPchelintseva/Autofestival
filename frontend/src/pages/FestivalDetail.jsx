import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../api/client";
import formatDate from "../utils/formatDate";

export default function FestivalDetail(){
    const [festival, setFestival] = useState(null);
    const [error, setError] = useState('');
    const { id } = useParams();

    useEffect(() => {
        if (!id) return;
        api.get(`/api/festivals/${id}/update/`)
        .then((res) => setFestival(res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить фестиваль')})
    }, [id])

    const today = new Date().toLocaleDateString('en-CA', {timeZone: 'Asia/Novosibirsk'})

    return(
        <div className="page-container">
            {error ? <div className="message-error">{error}</div> : festival && (
                <div className="content-card">
                        <h2 className="page-title">Детали мероприятия {festival.name}:</h2>
                        <div className="info-section">
                            <p>Дата проведения: {formatDate(festival.event_date)}</p>
                            <p>Регистрация заявок открыта с {formatDate(festival.registration_start)} до {formatDate(festival.registration_end)}</p>
                            <p>Место проведения: {festival.location}</p>
                            <p>Описание: {festival.description}</p>
                            <p>Цена билета: {festival.ticket_price} руб.</p>
                            {festival.is_published ? 'Фестиваль опубликован' : 'Фестиваль не опубликован'}
                        </div>
                    {festival.event_date > today && <Link className="btn" to={`/festivals/edit/${festival.id}`}>Редактировать</Link>}
                </div>
            )}
        </div>
    )
}