import { useEffect, useState } from "react";

const defaultData = {
    brand: '',
    model: '',
    year: '',
    license_plate: '',
    description: ''
}

export default function CarForm({initialData, onSubmit, error, setError, onCancel}){
    const [formData, setFormData] = useState(defaultData);

    useEffect(() => {
        const updatedData ={
            ...defaultData,
            ...initialData
        };
        setFormData(updatedData);
    }, [initialData])

    const handleChange = (e) => {
        setError('');
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        }))
    }

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(formData);
    }

    return (
        <div className="form-card">
            <form className="app-form" onSubmit={handleSubmit}>
                <label>
                    Марка:
                    <input type="text" name="brand" value={formData.brand} onChange={handleChange} required />
                </label>
                <label>
                    Модель:
                    <input type="text" name="model" value={formData.model} onChange={handleChange} required />
                </label>
                <label>
                    Год выпуска:
                    <input type="number" name="year" value={formData.year} onChange={handleChange} required />
                </label>
                <label>
                    Госномер:
                    <input type="text" name="license_plate" value={formData.license_plate} onChange={handleChange} required/>
                </label>
                <label>
                    Описание:
                    <textarea name="description" value={formData.description} onChange={handleChange} />
                </label>
                <div className="form-buttons">
                    <button className="btn" type="submit">Сохранить</button>
                    <button className="btn btn-secondary" type="button" onClick={onCancel}>Отмена</button>
                </div>

                {error && <p className="message-error">{error}</p>}
            </form>
        </div>
    )
}