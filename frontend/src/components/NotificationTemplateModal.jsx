import { useEffect, useState } from "react";
import api from "../api/client";
import { MdCloudUpload } from "react-icons/md";

export default function NotificationTemplateModal({ onClose, template, onSave }){
    const [formData, setFormData] = useState({
        name: template?.name || '',
        subject_line: template?.subject_line || '',
        text: template?.text || ''
    });
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [removeImage, setRemoveImage] = useState(false);

    useEffect(() => {
        setFormData({
            name: template?.name || '',
            subject_line: template?.subject_line || '',
            text: template?.text || ''
        });
        setRemoveImage(false);
        setImage(null);
        setImagePreview(template?.image || null);
        setError('');
    }, [template])

    const handleChange = (e) => {
        const {name, value} = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];

        if (file) {
            setImage(file);
            setImagePreview(URL.createObjectURL(file));
            setRemoveImage(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsSaving(true);
        try{
            const data = new FormData();
            Object.entries(formData).forEach(([key, value]) => {
                data.append(key, value);
            });

            if (image) {
                data.append('image', image);
            } else if (removeImage) {
                data.append('image', '');
            }

            if (template){
                await api.patch(`/api/notifications/template/${template.id}/`, data, {
                    headers: {'Content-Type': 'multipart/form-data',},
                });
            } else {
                await api.post('/api/notifications/template/', data, {
                    headers: {'Content-Type': 'multipart/form-data',},
                });
            }
            await onSave();
            onClose();
        } catch (err) {
            const data = err.response?.data;
            if (data) {
                const message = Object.values(data).flat().join('; ');
                setError(message || 'Ошибка сохранения');
            } else{
                setError('Нет связи с сервером')
            }
        } finally {
            setIsSaving(false);
        }
    };

    const handleRemoveImage = () => {
        setImage(null);
        setImagePreview(null);
        setRemoveImage(true);
    };

    return (
        <div className="notification-template-overlay">
            <div className="notification-template-modal">
                <div className="notification-modal-header">
                    <h2>{template ? 'Редактирование шаблона' : 'Новый информационный шаблон'}</h2>
                </div>

                <form onSubmit={handleSubmit} className="notification-modal-form">
                    <label className="notification-modal-field">
                        Название шаблона
                        <input type="text" name="name" value={formData.name} onChange={handleChange} required />
                    </label>
                    <label className="notification-modal-field">
                        Тема письма
                        <input type="text" name="subject_line" value={formData.subject_line} onChange={handleChange} />
                    </label>
                    <label className="notification-modal-field">
                        Текст уведомления
                        <textarea name="text" value={formData.text} onChange={handleChange} required />
                    </label>
                    <div className="notification-image-controls">
                        <label className="notification-modal-field notification-modal-image">
                            <span className="notification-image-upload">
                                <MdCloudUpload className="cloud-upload" />
                                Выбрать фотографию
                            </span>
                            <input type="file" accept="image/*" onChange={handleImageChange} />
                        </label>
                        {imagePreview && (
                                <button type="button" onClick={handleRemoveImage} className="notification-image-remove">Удалить фотографию</button>
                        )}
                    </div>
                    <div className="notification-image-preview">
                        {imagePreview ? (
                            <img src={imagePreview} alt="Предпросмотр изображения"/>
                        ) : (
                            <div>
                                Изображение пока не загружено
                            </div>
                        )}
                    </div>

                    {error && <div className="message-error">{error}</div>}

                    <div className="notification-modal-actions">
                        <button type="button" onClick={onClose}>Отмена</button>
                        <button type="submit" disabled={isSaving}>{isSaving ? 'Сохранение...' : 'Сохранить'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}