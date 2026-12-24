import { useEffect, useState } from "react";
import api from "../api/client";
import { useParams } from "react-router-dom";
import CarForm from "../components/CarForm";
import CarImages from "../components/CarImages";
import { MdCalendarMonth } from "react-icons/md";
import { IoCarSport } from "react-icons/io5";
import { CiViewList } from "react-icons/ci";

export default function CarDetail(){
    const [car, setCar] = useState(null);
    const [error, setError] = useState('');
    const { id } = useParams();
    const [isEditing, setIsEditing] = useState(false);
    const [newImages, setNewImages] = useState([]);
    const [deletedImages, setDeletedImages] = useState([]);

    useEffect(() => {
        if (!id) return;
        api.get(`/api/cars/${id}/`)
        .then((res) => setCar(res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить автомобиль')})
    }, [id])

    const handleEditCar = async (data) => {
        try {
            await api.patch(`/api/cars/${id}/`, data);

            for (const imageId of deletedImages){
                await api.delete(`/api/cars/${id}/images/${imageId}/`);
            }

            for (const image of newImages){
                const formData = new FormData();
                formData.append('image', image);

                await api.post(`/api/cars/${id}/images/`, formData);
            }

            setNewImages([]);
            setDeletedImages([]);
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
    };

    function handleCancel() {
        setIsEditing(false)
        setNewImages([]);
        setDeletedImages([]);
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
        <div>
            {isEditing ? (
                <div className="car-edit-page">
                    <h2>Редактирование автомобиля</h2>
                    <div className="car-edit-card">
                        <CarForm 
                            initialData={car} 
                            onSubmit={handleEditCar} 
                            error={error} 
                            setError={setError} 
                        />
                        <CarImages 
                            images={car.images} 
                            carId={car.id} 
                            error={error} 
                            setError={setError} 
                            onImagesChange={refreshCar} 
                            onSelectedImagesChange={setNewImages}
                            deletedImages={deletedImages}
                            onDeletedImagesChange={setDeletedImages}
                        />
                        <div className="profile-edit-actions car-edit-actions">
                            <button type="submit" className="profile-save-button" form="car-edit-form">Сохранить</button>
                            <button type="button" className="profile-cancel-button" onClick={handleCancel}>Отмена</button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="car-detail-view">
                    <div className="car-detail-hero">
                        {car.images.length > 0 ? (
                            <img className="car-detail-hero-image" src={car.images[0].image} alt={`${car.brand} ${car.model}`}/>
                        ) : (
                            <div className="car-detail-no-image">Фотографий нет</div>
                        )}
                        <div className="car-detail-hero-overlay">
                            <div className="car-detail-hero-heading">
                                <h2>{car.brand} {car.model}</h2>
                                <button type="button" onClick={() => setIsEditing(true)}>Редактировать</button>
                            </div>
                            <div className="car-detail-characteristics">
                                <div>
                                    <MdCalendarMonth className="car-detail-icon" />
                                    <div>
                                        <span>Год выпуска</span>
                                        <p>{car.year}</p>
                                    </div>
                                </div>
                                <div>
                                    <IoCarSport className="car-detail-icon" />
                                    <div>
                                        <span>Госномер</span>
                                        <p>{car.license_plate}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="car-detail-description">
                        <CiViewList className="car-detail-icon" />
                        <div>
                            <h3>Описание автомобиля</h3>
                            <p>{car.description || 'Не указано'}</p>
                        </div>
                    </div>
                    {car.images.length > 0 && (
                        <div className="car-detail-gallery">
                            <h3>Галерея автомобиля</h3>
                            <div className="car-detail-gallery-grid">
                                {car.images.map((image) => (
                                    <img key={image.id} src={image.image} alt={`${car.brand} ${car.model}`} />
                                ))}
                            </div>
                        </div>
                    )}                     
                </div>
            )}
        </div>
    )
}