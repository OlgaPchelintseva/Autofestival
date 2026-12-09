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
        <div>
            {error ? <div>{error}</div> : festival && (
                <div>
                    <h2>Детали мероприятия {festival.name}:</h2>
                    <p>Дата проведения: {formatDate(festival.event_date)}</p>
                    <p>Регистрация заявок открыта с {formatDate(festival.registration_start)} до {formatDate(festival.registration_end)}</p>
                    <p>Место проведения: {festival.location}</p>
                    <p>Описание: {festival.description}</p>
                    <p>Цена билета: {festival.ticket_price} руб.</p>
                    {festival.is_published ? 'Фестиваль опубликован' : 'Фестиваль не опубликован'}
                    {festival.event_date > today && <Link to={`/festivals/edit/${festival.id}`}>Редактировать</Link>}
                </div>
            )}
        </div>
    )
}