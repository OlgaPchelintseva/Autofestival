import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/client";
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

    return(
        <div>
            {error ? <div>{error}</div> : application && (
                <div>
                    <h2>Детали заявки №{application.id}</h2>
                    <p>Участник: {application.user.first_name} {application.user.last_name}</p>
                    <p>Канал связи: {application.notify_channel === 'email' ? 'Email' : 'Telegram'}</p>
                    <p>Дата подачи заявки: {formatDate(application.created_at)}</p>
                    {application.updated_at && <p>Время обновления заявки: {formatDate(application.updated_at)}</p>}
                    <p>{application.payment_status === 'paid' ? 'Оплачено' : 'Не оплачено'}</p>
                    {application.paid_at && <p>Дата оплаты: {formatDate(application.paid_at)}</p>}
                    {application.cars_info.length > 0 ? (
                        application.cars_info.map((car) => (
                            <div key={car.id}>
                                <p>{car.id}. {car.model} {car.brand}</p>
                                <p>Год выпуска: {car.year}</p>
                                <p>Гос. номер: {car.license_plate}</p>
                                {car.description && <p>Описание: {car.description}</p>}
                                <p>Фотографии:</p> 
                                {car.images.length > 0 ? (
                                    car.images.map((image) => (
                                        <img key={image.id} src={image.image} alt="Фотография автомобиля" />
                                    ))
                                ) : (<p>фотографий нет</p>)}
                            </div>
                        ))
                    ) : (<p>Автомобилей нет</p>)}
                </div>
            )}
        </div>
    )
}