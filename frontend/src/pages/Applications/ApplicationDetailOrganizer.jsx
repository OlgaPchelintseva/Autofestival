import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api, { MEDIA_URL } from "../../api/client";
import formatDate from "../../utils/formatDate";


export default function ApplicationDetail(){
    const { id } = useParams();
    const [application, setApplication] = useState(null);
    const [error, setError] = useState('');
    const [lightbox, setLightbox] = useState(null);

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

    function openLightbox(carId, imageIndex) {setLightbox({ carId, imageIndex });}

    function closeLightbox() {setLightbox(null);}

    function showPreviousImage() {
        setLightbox((prev) => {
            if (!prev) return null;
            const car = application.cars_info.find((item) => item.id === prev.carId);
            if (!car || !car.images.length) return null;
            const lastIndex = car.images.length - 1;

            return {
                ...prev,
                imageIndex: prev.imageIndex === 0 ? lastIndex : prev.imageIndex - 1
            };
        });
    }

    function showNextImage() {
        setLightbox((prev) => {
            if (!prev) return null;
            const car = application.cars_info.find((item) => item.id === prev.carId);
            if (!car || !car.images.length) return null;

            return {
                ...prev,
                imageIndex: (prev.imageIndex + 1) % car.images.length
            };
        });
    }

    const activeCar = lightbox ? application?.cars_info.find((car) => car.id === lightbox.carId) : null;
    const activeImage = activeCar?.images[lightbox?.imageIndex];

    useEffect(() => {
        if (!lightbox) return;

        function handleKeyDown(e) {
            if (e.key === 'Escape') {closeLightbox();}
            if (e.key === 'ArrowLeft') {showPreviousImage();}
            if (e.key === 'ArrowRight') {showNextImage();}
        }

        document.addEventListener('keydown', handleKeyDown);

        return () => {document.removeEventListener('keydown', handleKeyDown);};
    }, [lightbox]);

    return(
        <div className="application-detail-page">
            {application && (
                <div className="application-detail-card">
                    <h2 className="application-detail-title">Детали заявки №{application.id}</h2>
                    <div className="application-info">
                        <p><strong>Участник:</strong> {application.user.first_name} {application.user.last_name}</p>
                        <p><strong>Канал связи:</strong> {application.notify_channel === 'email' ? 'Email' : 'Telegram'}</p>
                        <p><strong>Дата подачи заявки:</strong> {formatDate(application.created_at)}</p>
                        {application.updated_at && <p><strong>Время обновления заявки:</strong> {formatDate(application.updated_at)}</p>}
                        <p><strong>Статус оплаты:</strong> {application.payment_status === 'paid' ? 'Оплачено' : 'Не оплачено'}</p>
                        {application.paid_at && <p><strong>Дата оплаты:</strong> {formatDate(application.paid_at)}</p>}
                    </div>
                    {application.cars_info.length > 0 ? (
                        <div>
                            {application.cars_info.map((car) => (
                                <div key={car.id} className="application-car-card">
                                    <div className="application-car-header">
                                        <div className="application-car-info">
                                            <p>{car.model} {car.brand}</p>
                                            <p><strong>Год выпуска:</strong> {car.year}</p>
                                            <p><strong>Гос. номер:</strong> {car.license_plate}</p>
                                            {car.description && <p><strong>Описание:</strong> {car.description}</p>}
                                        </div>
                                        <div className="application-car-status">
                                            <h3>Статус автомобиля</h3>
                                            <div className={`car-status-control car-status-${car.status}`}>
                                                <select value={car.status} onChange={(e) => handleStatusChange(car.id, e.target.value)} className={`car-status-select car-status-${car.status}`}>
                                                    <option value="pending">На рассмотрении</option>
                                                    <option value="approved">Одобрен</option>
                                                    <option value="rejected">Отклонен</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="car-images-section">
                                        <p>Фотографии:</p> 
                                        <div className="car-images-gallery">
                                            {car.images.length > 0 ? (
                                                car.images.map((image, index) => (
                                                    <button type="button" key={image.id} className="car-image-button" onClick={() => openLightbox(car.id, index)}>
                                                        <img src={`${MEDIA_URL}${image.image}`} alt={`Фотография автомобиля ${index + 1}`} />
                                                    </button>
                                                ))
                                            ) : (<p>фотографий нет</p>)}
                                        </div>
                                    </div>

                                </div>
                            ))}
                        </div>
                    ) : (<p>Автомобилей нет</p>)}
                    
                </div>
            )}
            
            {activeImage && (
                <div className="photo-lightbox" onClick={closeLightbox}>
                    <div className="photo-lightbox-content" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="photo-lightbox-close" onClick={closeLightbox}>
                            &times;
                        </button>
                        <button type="button" className="photo-lightbox-prev" onClick={showPreviousImage} >
                            &#10094;
                        </button>
                        <img src={`${MEDIA_URL}${activeImage.image}`} alt="Увеличенная фотография автомобиля" />
                        <button type="button" className="photo-lightbox-next" onClick={showNextImage}>
                            &#10095;
                        </button>
                        <p className="photo-lightbox-counter">
                            {lightbox.imageIndex + 1} / {activeCar.images.length}
                        </p>
                    </div>
                </div>
            )}

            {error && (<div className="message-error">{error}</div>)}
        </div>
    )
}