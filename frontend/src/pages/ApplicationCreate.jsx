import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import api from "../api/client"

export default function ApplicationCreate(){
    const [cars, setCars] = useState([]);
    const [selectedCars, setSelectedCars] = useState([]);
    const [notifyChannel, setNotifyChannel] = useState('email');
    const [error, setError] = useState('');
    const [festival, setFestival] = useState(null);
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
            await api.post('/api/applications/create/', data);
            setError('');
            setSelectedCars([]);

            navigate('/my-profile');
        } catch (err){
            const data = err.response?.data;
            if (data) {
                const messages = Object.values(data).flat().join('; ');
                setError(messages || 'Ошибка сохранения');
            } else {
                setError('Нет связи с сервером');
            }
        }

    }

    return (
        <>
            {festival && (
                <form onSubmit={handleSubmit}>
                    <h2>Регистрация заявки на участие в {festival.name}</h2>
                    <div>
                        <h3>Выберите автомобили</h3>
                        {cars.length > 0 ? (
                            cars.map((car) => (
                                <div key={car.id}>
                                    <input type="checkbox" onChange={() => handleCarChange(car.id)} checked={selectedCars.includes(car.id)} />
                                    <p>{car.brand} {car.model} {car.year}</p>
                                    <p>{car.license_plate}</p>
                                </div>
                            ))
                        ) : (<p>Автомобилей нет</p>)}
                    </div>
                    <h3>Выберите способ доставки уведомления</h3>
                    <p>После рассмотрения звявки вам придет уведомление о результатах в выбранный канал связи </p>
                    <div>
                        <input type="radio" name="notifyChannel" value={'telegram'} onChange={(e) => setNotifyChannel(e.target.value)} checked={notifyChannel === 'telegram'} />Телеграмм
                        <input type="radio" name="notifyChannel" value={'email'} onChange={(e) => setNotifyChannel(e.target.value)} checked={notifyChannel === 'email'} />Email
                    </div>
                    <button type="submit">Отправить заявку</button>

                    {error && <div className="message-error">{error}</div>}
                </form>
            )}
        </>
    )
}