import { useEffect, useState } from "react";
import api from "../api/client";
import { useParams } from "react-router-dom";
import CarForm from "../components/CarForm";
import CarImages from "../components/CarImages";

export default function CarDetail(){
    const [car, setCar] = useState(null);
    const [error, setError] = useState('');
    const { id } = useParams();
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        if (!id) return;
        api.get(`/api/cars/${id}/`)
        .then((res) => setCar(res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить автомобиль')})
    }, [id])

    const handleEditCar = async (data) => {
        try {
            await api.patch(`/api/cars/${id}/`, data);
            const res = await api.get(`/api/cars/${id}/`);
            setCar(res.data);
            setIsEditing(false);
            setError('');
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

    function handleCancel() {
        setIsEditing(false)
        setError('');
    };

    const refreshCar = async () => {
        const res = await api.get(`/api/cars/${id}/`);
        setCar(res.data);
    };

    if (!car) {
        return <p>{error || 'Загрузка автомобиля...'}</p>;
    }

    return(
        <div className="page-container">
            {isEditing ? (
                <div className="content-card">
                    <h2 className="page-title">Редактирование автомобиля</h2>
                    <CarForm initialData={car} onSubmit={handleEditCar} onCancel={handleCancel} error={error} setError={setError} />
                    <CarImages images={car.images} carId={car.id} error={error} setError={setError} onImagesChange={refreshCar} />
                </div>
            ) : (
                <div className="content-card">
                    <h2 className="page-title">{car.brand} {car.model}</h2>
                    <div className="info-section">
                        <p>Год выпуска: {car.year}</p>
                        <p>Госномер: {car.license_plate}</p>
                        <p>Описание: {car.description}</p>
                    </div>
                    <div className="car-photos">
                        <h3 className="section-title">Фотографии</h3>
                        {car.images.length > 0 ? (
                            car.images.map((image) => (
                                <img className="car-photo" key={image.id} src={image.image} alt={`${car.brand} ${car.model}`} />
                            ))
                        ) : (<p>Фотографий нет</p>)}
                    </div>

                    <button className="btn" onClick={() => setIsEditing(true)}>Редактировать</button>
                </div>
            )}
        </div>
    )
}