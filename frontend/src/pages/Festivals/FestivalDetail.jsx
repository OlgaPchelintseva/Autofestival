import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../../api/client";
import formatDate from "../../utils/formatDate";
import { MdCalendarMonth } from "react-icons/md";
import { MdOutlineLocationOn } from "react-icons/md";
import { BiRuble } from "react-icons/bi";

export default function FestivalDetail() {
    const [festival, setFestival] = useState(null);
    const [error, setError] = useState('');
    const { id } = useParams();

    useEffect(() => {
        if (!id) return;
        api.get(`/api/festivals/${id}/update/`)
            .then((res) => setFestival(res.data))
            .catch((err) => { setError(err.response?.data?.detail || 'Не удалось загрузить фестиваль') })
    }, [id]);

    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Novosibirsk' });

    return (
        <div className="page-container">
            {error ? <div className="message-error">{error}</div> : festival && (
                <>
                    <Link to="/festivals/history" className="festival-back">⇠ К истории фестивалей</Link>
                    <div className="festival-banner" style={{ backgroundImage: `url(${festival.poster})` }}>
                        <div className="festival-info">
                            <h1>{festival.name}</h1>
                            <div className="festival-meta">
                                <div className="festival-meta-item">
                                    <MdCalendarMonth className="festival-icon" />
                                    <h3 className="festival-date">{formatDate(festival.event_date)}</h3>
                                </div>

                                <div className="festival-meta-item">
                                    <MdOutlineLocationOn className="festival-icon" />
                                    <p>{festival.location}</p>
                                </div>

                                <div className="festival-meta-item">
                                    <BiRuble className="festival-icon" />
                                    <p>Вход<br />{festival.ticket_price} руб.</p>
                                </div>
                            </div>
                            <div className="festival-registration-period">
                                <p>Регистрация заявок</p>
                                <span>
                                    С {formatDate(festival.registration_start)} до {formatDate(festival.registration_end)}
                                </span>
                            </div>
                            <div className="festival-description">
                                <p>{festival.description}</p>
                            </div>
                        </div>
                    </div>
                    <div className="festival-detail-actions">
                        {festival.event_date > today && (
                            <Link className="festival-edit" to={`/festivals/edit/${festival.id}`}>
                                Редактировать
                            </Link>
                        )}
                        <span className={`festival-publication-status ${festival.is_published ? 'published' : 'unpublished'}`}>
                            {festival.is_published ? 'Фестиваль опубликован' : 'Фестиваль не опубликован'}
                        </span>
                    </div>
                </>
            )}
        </div>
    );
}