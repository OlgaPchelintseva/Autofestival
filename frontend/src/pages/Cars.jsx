import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import CarForm from "../components/CarForm";
import CarImages from "../components/CarImages";

export default function Cars(){
    const [error, setError] = useState('');    
    const [listCars, setListCars] = useState([]);
    const [isCreating, setIsCreating] = useState(false);
    const [images, setImages] = useState([]);

    useEffect(() => {
        api.get('/api/cars/')
        .then((res) => setListCars(res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить список автомобилей')})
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
        setIsCreating(false);
        setImages([]);
        setError('');
    };

    return (
        <div className="page-container">
            <div className="cars-list">
                {listCars.length > 0 ? (
                    listCars.map((car) => {
                        const mainImage = car.images.find((image) => image.is_main === true);

                        return (
                            <div className="car-card" key={car.id}>
                                <p><Link to={`/cars/${car.id}`}>{car.brand} {car.model}</Link></p>
                                <p>{car.license_plate}</p>
                                
                                {mainImage ? (<img className="car-photo" src={mainImage.image} alt={`${car.brand} ${car.model}`} />) : (<p>Фотографий нет</p>)}
                            </div>
                        )
                    })
                ) : (<p>Автомобилей нет</p>)}
            </div>

            <button className="btn" onClick={() => setIsCreating(true)}>Добавить автомобиль</button>
            {isCreating && (
                <div className="content-card">
                    <CarForm onSubmit={handleCreateCar} error={error} setError={setError} onCancel={handleCancel}/>
                    <CarImages onSelectedImagesChange={setImages} error={error} setError={setError}/>
                </div>
            )}
        </div>
    )
}