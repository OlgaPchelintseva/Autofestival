import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";
import formatDate from "../utils/formatDate";
import { MdOutlineLocationOn, MdCalendarMonth } from "react-icons/md";
import { BiRuble } from "react-icons/bi";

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
                <div className="festival-banner" style={{backgroundImage: `url(${festival.poster})`}}>
                    <div className="festival-info">

                        <div className="festival-meta">
                            <div className="festival-meta-item">
                                <MdCalendarMonth className="festival-icon" />
                                <h3 className="festival-date">{formatDate(festival.event_date)}</h3>
                            </div>
                            <div className="festival-meta-item">
                                <MdOutlineLocationOn className="festival-icon"/>
                                <p>{festival.location}</p>
                            </div>
                            <div className="festival-meta-item">
                                <BiRuble className="festival-icon" />
                                <p>Вход <br/> {festival.ticket_price}руб.</p>
                            </div>
                        </div>
                        
                        <p>{festival.description}</p>

                        {isRegistrationOpen && (
                            <div className="festival-registration">
                                <p>Регистрация открыта до {formatDate(festival.registration_end)}</p>
                                <div className="festival-registration-btn">
                                    {user ? (
                                        <Link to='/application/create' className="festival-application">Подать заявку на участие</Link>
                                    ) : (
                                        <Link to='/login'className="festival-application">Подать заявку на участие</Link>
                                    )}
                                    {user && user.is_organizer && (<Link className="festival-edit" to={`/festivals/edit/${festival.id}`}>Редактировать</Link>)}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

            )}

        </div>
    )
}