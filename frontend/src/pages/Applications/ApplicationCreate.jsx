import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import api from "../../api/client"
import { FaTelegram } from "react-icons/fa";
import { TbMailCheck } from "react-icons/tb";

export default function ApplicationCreate(){
    const [cars, setCars] = useState([]);
    const [selectedCars, setSelectedCars] = useState([]);
    const [notifyChannel, setNotifyChannel] = useState('email');
    const [error, setError] = useState('');
    const [festival, setFestival] = useState(null);
    const [telegramLink, setTelegramLink] = useState('');
    const [showTelegramModal, setShowTelegramModal] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        api.get('/api/cars/')
        .then((res) => setCars(res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить список автомобилей')})
    }, []);

    useEffect(() => {
        api.get('/api/festivals/current/')
        .then((res) => setFestival(res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить фестиваль')})
    }, [])

    const handleCarChange = (carId) => {
        if (selectedCars.includes(carId)){
            setSelectedCars(selectedCars.filter((id) => id !== carId))
        } else {
            const newSelectedCars = [...selectedCars, carId];
            setSelectedCars(newSelectedCars);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (selectedCars.length === 0) {
            setError('Выберите хотя бы один автомобиль');
            return;
        }

        if (!festival) {
            setError('Не удалось загрузить текущий фестиваль');
            return;
        }

        const data = {
            festival: festival.id,
            cars: selectedCars,
            notify_channel: notifyChannel
        };

        try {
            const res = await api.post('/api/applications/create/', data);

                setError('');
                setSelectedCars([]);

            if (res.data.telegram_link){
                setTelegramLink(res.data.telegram_link);
                setShowTelegramModal(true);

            } else {
                navigate('/my-profile');
            }
        } catch (err){
            const data = err.response?.data;
            if (data) {
                const messages = Object.values(data).flat().join('; ');
                setError(messages || 'Ошибка сохранения');
            } else {
                setError('Нет связи с сервером');
            }
        }

    };

    function handleCancel() {
        setShowTelegramModal(false);
        setTelegramLink('');
        setError('');
    };

    return (
        <div className="application-page">
            {festival && !showTelegramModal && (
                <form className="application-form" onSubmit={handleSubmit}>
                    <div className="application-header">
                        <p>Регистрация на фестиваль</p>
                        <h1>{festival.name}</h1>
                        <p className="application-description">
                            Твой автомобиль достоин главной сцены — стань частью фестиваля!
                        </p>
                    </div>
                    <div className="application-section">
                        <h2>Выберите автомобили</h2>
                        {cars.length > 0 ? (
                            <div className="application-cars">
                                {cars.map((car) => {
                                    const mainImage = car.images?.find((image) => image.is_main === true);
                                    const isSelected = selectedCars.includes(car.id);
                                    return (
                                        <label key={car.id} className={`application-car-card ${isSelected ? 'selected' : ''}`}>
                                            <input type="checkbox" onChange={() => handleCarChange(car.id)} checked={isSelected} />
                                            {isSelected && (<span className="application-car-check">✓</span>)}
                                            <div className="application-car-image">
                                                {mainImage ? <img src={mainImage.image} alt={`${car.brand} ${car.model}`} /> : <p>Нет фотографии</p>}
                                            </div>
                                            <div className="application-car-info">
                                                <h3>{car.brand} {car.model}</h3>
                                                <p>{car.year} · {car.license_plate}</p>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="application-empty">Автомобилей нет. Добавьте автомобиль в свой гараж.</p>
                        )}
                    </div>
                    <div className="application-section">
                        <h2>Выберите способ доставки уведомления</h2>
                        <p>После рассмотрения заявки вам придет уведомление о результатах в выбранный канал связи </p>
                        <div className="application-notifications">
                            <label className={`application-notification-card ${notifyChannel === 'telegram' ? 'selected' : ''}`}>
                                <input type="radio" name="notifyChannel" value='telegram' onChange={(e) => setNotifyChannel(e.target.value)} checked={notifyChannel === 'telegram'} />
                                <FaTelegram className="application-notification-icon" />
                                <span className="application-notification-info">
                                    <strong>Telegram</strong>
                                    <small>Уведомление придет в ваш Telegram</small>
                                </span>
                            </label>
                            <label className={`application-notification-card ${notifyChannel === 'email' ? 'selected' : ''}`}>
                                <input type="radio" name="notifyChannel" value='email' onChange={(e) => setNotifyChannel(e.target.value)} checked={notifyChannel === 'email'} />
                                <TbMailCheck className="application-notification-icon" />
                                <span className="application-notification-info">
                                    <strong>Email</strong>
                                    <small>Уведомление придет на вашу почту</small>
                                </span>
                            </label>
                        </div>
                    </div>
                    <div className="application-actions">
                        <button type="submit" className="application-submit">Отправить заявку</button>
                        {error && <div className="message-error">{error}</div>}
                    </div>  
                </form>
            )}

            {showTelegramModal && (
                <div className="application-modal-overlay" onClick={handleCancel}>
                    <div className="application-modal" onClick={(e) => e.stopPropagation()}>
                        <FaTelegram className="application-modal-icon" />
                        <p>Для получения уведомлений о результате рассмотрения заявки подключите Telegram</p>
                        <a href={telegramLink} target="_blank" rel="noopener noreferrer" className="application-telegram-link">Перейдите в Telegram</a>
                        <span className="application-modal-divider">или</span>
                        <button type="button" onClick={() => navigate('/')} className="application-email-button" >Получить ответ на почту</button>
                    </div>
                </div>
            )}
        </div>
    );
}