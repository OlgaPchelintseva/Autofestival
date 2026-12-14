import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api, { MEDIA_URL } from "../api/client";
import formatDate from "../utils/formatDate";


export default function ApplicationDetail(){
    const { id } = useParams();
    const [application, setApplication] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!id) return;
        api.get(`/api/applications/${id}/detail/`)
        .then((res) => setApplication(res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить заявку')});
    }, [id])

    async function handleStatusChange(carId, newStatus){
        try{
            await api.patch(`/api/applications/${carId}/car-status/`, {'status': newStatus})
            setApplication((prevApplication) =>({
                ...prevApplication,
                cars_info: prevApplication.cars_info.map((car) => {
                    if (car.id === carId) {
                        return {...car, status: newStatus}
                    }
                    return car;
                })
            }));
        } catch (err){
            setError(err.response?.data?.detail || 'Не удалось обновить статус');
        }
    }

    console.log('MEDIA_URL:', MEDIA_URL);
    console.log('Image path:', application?.cars_info[0]?.images[0]?.image);
    console.log('Full image URL:', `${MEDIA_URL}${application?.cars_info[0]?.images[0]?.image}`);

    return(
        <div className="page-container">
            {application && (
                <div className="content-card">
                    <h2 className="page-title">Детали заявки №{application.id}</h2>
                    <div className="info-section">
                        <p>Участник: {application.user.first_name} {application.user.last_name}</p>
                        <p>Канал связи: {application.notify_channel === 'email' ? 'Email' : 'Telegram'}</p>
                        <p>Дата подачи заявки: {formatDate(application.created_at)}</p>
                        {application.updated_at && <p>Время обновления заявки: {formatDate(application.updated_at)}</p>}
                        <p>{application.payment_status === 'paid' ? 'Оплачено' : 'Не оплачено'}</p>
                        {application.paid_at && <p>Дата оплаты: {formatDate(application.paid_at)}</p>}
                    </div>
                    {application.cars_info.length > 0 ? (
                        <div className="cars-list">
                            {application.cars_info.map((car) => (
                                <div className="car-card" key={car.id}>
                                    <div className="car-info">
                                        <p>{car.model} {car.brand}</p>
                                        <p>Год выпуска: {car.year}</p>
                                        <p>Гос. номер: {car.license_plate}</p>
                                        {car.description && <p>Описание: {car.description}</p>}
                                    </div>
                                    <div className="car-photos">
                                        <p>Фотографии:</p> 
                                        {car.images.length > 0 ? (
                                            car.images.map((image) => (
                                                <img key={image.id} src={`${MEDIA_URL}${image.image}`} alt="Фотография автомобиля" />
                                            ))
                                        ) : (<p>фотографий нет</p>)}
                                    </div>
                                    <div className="status-section">
                                        <h3>Статус автомобиля</h3>
                                        <select value={car.status} onChange={(e) => handleStatusChange(car.id, e.target.value)}>
                                            <option value="pending">На рассмотрении</option>
                                            <option value="approved">Одобрен</option>
                                            <option value="rejected">Отклонен</option>
                                        </select>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (<p>Автомобилей нет</p>)}
                    
                </div>
            )}
            
            {error && (<div className="message-error">{error}</div>)}
        </div>
    )
}