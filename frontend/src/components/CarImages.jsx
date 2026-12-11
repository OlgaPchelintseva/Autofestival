import { useEffect, useState } from "react";
import api from "../api/client";

export default function CarImages({images=[], carId, onImagesChange, error, setError, onSelectedImagesChange}){
    const [selectedImages, setSelectedImages] = useState([]);
    const [imageUrls, setImageUrls] = useState([]);
    const [draggedImage, setDraggedImage] = useState(null);
    const [dragOverImage, setDragOverImage] = useState(null);
    const [orderedImages, setOrderedImages] = useState(images);

    useEffect(() => {
        const urls = selectedImages.map((img) => URL.createObjectURL(img));
        setImageUrls(urls);

        return () => {
            urls.forEach((url) => {URL.revokeObjectURL(url)});
        }
    }, [selectedImages])

    useEffect(() => {
        setOrderedImages(images);
    }, [images]);

    const handleImageChange = (e) => {
        setError('');

        const files = Array.from(e.target.files);
        
        if (images.length + files.length > 10) {
            setError('Нельзя добавить более 10 фотографий');
            setSelectedImages([]);
            onSelectedImagesChange?.([]);
            e.target.value = '';
            return;
        }
        setSelectedImages(files);
        onSelectedImagesChange?.(files);
    }

    const handleUploadImages = async () => {
        try {
            if (selectedImages.length === 0) return;

            for (const img of selectedImages) {
                const formData = new FormData();
                formData.append('image', img);
                await api.post(`/api/cars/${carId}/images/`, formData);
            }

            setSelectedImages([]);
            onSelectedImagesChange?.([]);
            await onImagesChange?.();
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

    const handleDragStart = (image) => {
        setDraggedImage(image);
    };

    const handleDragOver = (image, e) => {
        e.preventDefault();
        setDragOverImage(image);
    };

    const handleDrop = async (e) => {
        e.preventDefault();

        if (!draggedImage || !dragOverImage) {
            setDraggedImage(null);
            setDragOverImage(null);
            return;
        }

        const previousImages = [...orderedImages];

        try {
            const newImages = [...orderedImages];
            const draggedIndex = newImages.findIndex((img) => img.id === draggedImage.id);
            const targetIndex = newImages.findIndex((img) => img.id === dragOverImage.id);

            if (draggedIndex === -1 || targetIndex === -1 || draggedIndex === targetIndex) return;

            const [movedImage] = newImages.splice(draggedIndex, 1);

            let newIndex = targetIndex;

            newImages.splice(newIndex, 0, movedImage);
            if (!carId) return;
            setError('');

            await api.post(`/api/cars/${carId}/images/reorder/`, {images: newImages.map((image) => image.id)});
            await api.post(`/api/cars/${carId}/images/${newImages[0].id}/main/`);
            await onImagesChange?.();

            setOrderedImages(newImages);

        } catch (err) {
            const data = err.response?.data;

            if (data) {
                const messages = Object.values(data).flat().join('; ');
                setError(messages || 'Ошибка сохранения');
            } else {
                setError('Нет связи с сервером');
            }

            try {
                await onImagesChange?.();
            } catch {
                setOrderedImages(previousImages);
            }

        } finally {
            setDraggedImage(null);
            setDragOverImage(null);
        }
    };

    const handleDeleteImage = async (imageId) => {
    try {
        setError('');
        await api.delete(`/api/cars/${carId}/images/${imageId}/`);
        await onImagesChange?.();

    } catch (err) {
        const data = err.response?.data;
        if (data) {
            const messages = Object.values(data).flat().join('; ');
            setError(messages || 'Ошибка удаления фотографии');
        } else {
            setError('Нет связи с сервером');
        }
    }
};

    return (
        <div className="images-section">
            {selectedImages.length > 0 && carId && (<button className="btn" type="button" onClick={handleUploadImages}>Загрузить фотографии</button>)}
            <label className="file-label">
                Выбрать фотографии:
                <input type="file" multiple onChange={handleImageChange} accept="image/jpeg,image/png,image/webp" />
            </label>

            <h3 className="section-title">Загруженные фотографии</h3>
            {orderedImages.length > 0 ? (
                <div className="image-card">
                    {orderedImages.map((image) => (
                        <div key={image.id} draggable='true' onDragStart={() => handleDragStart(image)} onDragOver={(e) => handleDragOver(image, e)} onDrop={(e) => handleDrop(e)}>
                            <img src={image.image} alt="Фотография автомобиля" />
                            {image.is_main && <p className="main-image-label">Главная фотография</p>}
                            <button className="btn-delete" type="button" onClick={() => handleDeleteImage(image.id)}>❌</button>
                        </div>
                    ))}
                </div>
            ) : (<p>Фотографий пока нет</p>)}

            {imageUrls.length > 0 && ( 
                <>
                    <h3 className="section-title">Предварительный просмотр новых фотографий</h3>
                    <div className="images-list">
                        {imageUrls.map((image) => (
                            <div className="image-card" key={image}>
                                <img src={image} alt="Предварительный просмотр фотографии" />
                            </div>
                        ))}
                    </div>
                </>
            )}

            {error && <p className="message-error">{error}</p>}
        </div>
    )
}