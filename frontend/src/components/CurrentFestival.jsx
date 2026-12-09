import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";
import formatDate from "../utils/formatDate";

export default function CurrentFestival(){
    const [festival, setFestival] = useState(null);
    const [error, setError] = useState('');
    const {user} = useAuth();

    useEffect(() => {
        api.get('/api/festivals/current/')
        .then((res) => setFestival(res.data))
        .catch((err) => {if (err.response?.status !== 404){setError(err.response?.data?.detail || 'Не удалось загрузить фестиваль')}});
    }, [])
    
    const today = new Date().toLocaleDateString('en-CA', {timeZone: 'Asia/Novosibirsk'})

    return(
        <div>
            {error ? <div>{error}</div> : festival && (
                <div>
                    <h3>{festival.name}</h3>
                    <h4>{formatDate(festival.event_date)}</h4>
                    {festival.registration_end >= today && today >= festival.registration_start && (
                        <div>
                            <p>Регистрация открыта до {formatDate(festival.registration_end)}</p>
                            {user ? (<Link to="">Подать заявку</Link>) : (<Link to="/login">Подать заявку</Link>)}
                        </div>
                    )}
                    <p>Место проведения: {festival.location}</p>
                    <p>{festival.description}</p>
                    <p>Цена билета: {festival.ticket_price} руб.</p>
                    {user && user.is_organizer && (<Link to={`/festivals/edit/${festival.id}`}>Редактировать</Link>)}
                </div>

            )}

        </div>
    )
}