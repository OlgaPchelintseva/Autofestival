import { useEffect, useState } from "react";
import api from "../api/client";
import { MdCloudUpload } from "react-icons/md";

export default function CarImages({
    images=[], 
    carId, 
    onImagesChange, 
    error, 
    setError, 
    onSelectedImagesChange, 
    deletedImages = [],
    onDeletedImagesChange
}){
    const [selectedImages, setSelectedImages] = useState([]);
    const [imageUrls, setImageUrls] = useState([]);
    const [draggedImage, setDraggedImage] = useState(null);
    const [dragOverImage, setDragOverImage] = useState(null);
    const [orderedImages, setOrderedImages] = useState(images);

    const visibleImage = orderedImages.filter((image) => !deletedImages.includes(image.id));
    const totalImages = visibleImage.length + selectedImages.length;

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
        const totalImages = visibleImage.length + selectedImages.length + files.length;
        
        if (totalImages > 10) {
            setError('Нельзя добавить более 10 фотографий');
            e.target.value = '';
            return;
        }

        setSelectedImages((prev) => {
            const updatedImages = [...prev, ...files];
            onSelectedImagesChange?.(updatedImages);
            return updatedImages;
        });
        
        e.target.value = '';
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
        onDeletedImagesChange?.((prev) => [...prev, imageId]);
        setError('');
    };

    const handleDeleteSelectedImage = (index) => {
        setSelectedImages((prev) => {
            const updatedImages = prev.filter((_, i) => i !== index);
            onSelectedImagesChange?.(updatedImages);
            return updatedImages;
        });

        setError('');
    };

    return (
        <div className="car-images-section">
            <div className="car-image-header">
                <h3>Фотографии автомобиля</h3>
                <span className="car-image-counter">{totalImages} / 10</span>
            </div>
            {totalImages > 1 && (
                <p className="car-image-hint">
                    Перетаскивайте фотографии, чтобы изменить порядок
                </p>
            )}
            {totalImages < 10 && (
                <label className="car-image-upload">
                    <span className="car-image-upload-content">
                        <MdCloudUpload className="car-image-icon" />
                        Добавить фотографии
                    </span>
                    <input type="file" multiple onChange={handleImageChange} accept="image/jpeg,image/png,image/webp" />
                </label>
            )}            
            {totalImages > 0 ? (
                <div className="car-image-grid">
                    {visibleImage.map((image) => (
                        <div 
                            className={`car-image-item 
                                        ${dragOverImage?.id === image.id ? 'drag-over' : ''}
                                        ${draggedImage?.id === image.id ? 'dragging' : ''}
                            `}
                            key={image.id} 
                            draggable='true' 
                            onDragStart={() => handleDragStart(image)} 
                            onDragOver={(e) => handleDragOver(image, e)} 
                            onDrop={(e) => handleDrop(e)}
                            onDragLeave={() => setDragOverImage(null)}
                        >
                            <img src={image.image} alt="Фотография автомобиля" />
                            {image.is_main && <p className="car-image-main-badge">Главная фотография</p>}
                            <button type="button" className="car-image-delete" onClick={() => handleDeleteImage(image.id)}>✕</button>
                        </div>
                    ))}
                    {imageUrls.map((image, index) => (
                        <div className="car-image-item" key={image}>
                            <img src={image} alt="Предварительный просмотр фотографии" />
                            <button type="button" className="car-image-delete" onClick={() => handleDeleteSelectedImage(index)}>✕</button>
                        </div>
                    ))}
                </div>
            ) : (<p>Фотографий пока нет</p>)}

            

            {error && <p className="message-error">{error}</p>}
        </div>
    )
}