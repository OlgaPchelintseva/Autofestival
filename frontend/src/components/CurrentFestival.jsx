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

    const isRegistrationOpen = festival && 
                            festival.registration_start <= today &&
                            festival.registration_end >= today &&
                            festival.event_date > today &&
                            festival.is_published;

    return(
        <div className="page-container">
            {error ? <div className="message-error">{error}</div> : festival && (
                <div className="festival-card">
                    <h2 className="page-title">{festival.name}</h2>
                    <h3 className="festival-date">{formatDate(festival.event_date)}</h3>

                    {isRegistrationOpen && (
                        <div className="registration-block">
                            <p>Регистрация открыта до {formatDate(festival.registration_end)}</p>
                            {user ? (
                                <Link to='/application/create' className="btn">Подать заявку на участие</Link>
                            ) : (
                                <Link to='/login' className="btn">Подать заявку на участие</Link>
                            )}
                        </div>
                    )}
                    <p><strong>Место проведения: </strong>{festival.location}</p>
                    <p>{festival.description}</p>
                    <p><strong>Цена билета: </strong>{festival.ticket_price} руб.</p>

                    {user && user.is_organizer && (<Link className="btn btn-secondary" to={`/festivals/edit/${festival.id}`}>Редактировать</Link>)}
                </div>

            )}

        </div>
    )
}