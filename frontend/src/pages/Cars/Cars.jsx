import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import CarForm from "../../components/CarForm";
import CarImages from "../../components/CarImages";

export default function Cars() {
    const [error, setError] = useState('');
    const [listCars, setListCars] = useState([]);
    const [isCreating, setIsCreating] = useState(false);
    const [images, setImages] = useState([]);

    useEffect(() => {
        api.get('/api/cars/')
            .then((res) => setListCars(res.data))
            .catch((err) => { setError(err.response?.data?.detail || 'Не удалось загрузить список автомобилей') })
    }, [])

    const handleCreateCar = async (data) => {
        try {
            const carResponse = await api.post('/api/cars/', data);
            const carId = carResponse.data.id;
            for (const file of images) {
                const formData = new FormData();
                formData.append('image', file);
                await api.post(`/api/cars/${carId}/images/`, formData);
            }

            const res = await api.get('/api/cars/');
            setListCars(res.data);
            setImages([]);
            setIsCreating(false);
            setError('');
        } catch (err) {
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
        setIsCreating(false);
        setImages([]);
        setError('');
    };

    return (
        <div className="cars-page">
            <div className="cars-header">
                <h1>Мой гараж</h1>
                <button className="cars-add-button" onClick={() => setIsCreating(true)}>Добавить автомобиль</button>
            </div>
            <div className="cars-list">
                {listCars.length > 0 ? (
                    listCars.map((car) => {
                        const mainImage = car.images.find((image) => image.is_main === true);

                        return (
                            <Link to={`/cars/${car.id}`} className="car-card" key={car.id}>
                                <div className="car-card-image">
                                    {mainImage ? (<img src={mainImage.image} alt={`${car.brand} ${car.model}`} />) : (<p>Фотографий нет</p>)}
                                </div>
                                <div className="car-card-info">
                                    <p className="car-card-title" >{car.brand} {car.model}</p>
                                    <p>{car.year}</p>
                                    <p>{car.license_plate}</p>
                                </div>
                            </Link>
                        );
                    })
                ) : (<p className="cars-empty">Автомобилей нет</p>)}
            </div>


            {isCreating && (
                <div className="car-modal-overlay" onClick={handleCancel}>
                    <div className="car-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="car-modal-header">
                            <h2>Добавление автомобиля</h2>
                        </div>
                        <div className="car-modal-body">
                            <CarForm onSubmit={handleCreateCar} error={error} setError={setError} />
                            <CarImages onSelectedImagesChange={setImages} error={error} setError={setError} />
                        </div>
                        <div className="car-modal-actions">
                            <button type="submit" form="car-edit-form" className="profile-save-button">Сохранить</button>
                            <button type="button" onClick={handleCancel} className="profile-cancel-button">Отмена</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}