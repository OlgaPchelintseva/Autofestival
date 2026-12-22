import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";

export default function CreatePublicationModal({ onClose }) {
    const [step,setStep] = useState(1);
    const [publicationType, setPublicationType] = useState('');
    const [templates, setTemplates] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const navigate = useNavigate();
    const [isCreating, setIsCreating] = useState(false);

    const fetchTemplates = () => {
        setError('');
        setIsLoading(true);

        api.get('/api/notifications/template/')
            .then((res) => setTemplates(res.data.results || res.data))
            .catch((err) => setError(err.response?.data?.detail || 'Не удалось загрузить шаблоны'))
            .finally(() => setIsLoading(false));
    };

    useEffect(() => {
        fetchTemplates();

    }, []);

    const createPublication = () => {
        setError('');
        setIsCreating(true);

        const request = publicationType === 'results' ? api.post('/api/notifications/publish/') : api.post('/api/notifications/information/', {template_id: selectedTemplate});
        request.then((res) => {navigate(`/notifications/${res.data.publication_id}/detail`);})
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось сформировать рассылку');})
        .finally(() => setIsCreating(false));
    };

    const resultTemplates = templates.filter((temp) => ['approved', 'rejected'].includes(temp.type_template));
    const infoTemplates = templates.filter((temp) => temp.type_template === 'info');

    const approvedTemplate = resultTemplates.find((temp) => temp.type_template === 'approved');
    const rejectedTemplate = resultTemplates.find((temp) => temp.type_template === 'rejected');

    const canContinue = publicationType === 'results' || selectedTemplate !== null;

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <h2>Новая рассылка</h2>
                <div className="publication-steps">
                    <div className={step === 1 ? 'publication-step active' : 'publication-step'}>
                        <span>1</span>
                        <p>Тип рассылки</p>
                    </div>
                    <div className="publication-step-line"></div>
                    <div className={step === 2 ? 'publication-step active' : 'publication-step'}>
                        <span>2</span>
                        <p>Шаблон</p>
                    </div>  
                </div>  
                <div className="publication-content">
                    {step === 1 && (
                        <>
                            <div className="publication-type-list">
                                <button 
                                    type="button" 
                                    onClick={() => {
                                        setPublicationType('results'); 
                                        setSelectedTemplate(null);
                                    }}
                                    className={publicationType === 'results' ? 'publication-type-card selected' : 'publication-type-card'}
                                >
                                    <h3>Рассылка результатов</h3>
                                    <p>Уведомления об одобрении и отклонении заявок</p>
                                </button>
                                <button 
                                    type="button" 
                                    onClick={() => {
                                        setPublicationType('information'); 
                                        setSelectedTemplate(null);
                                    }}
                                    className={publicationType === 'information' ? 'publication-type-card selected' : 'publication-type-card'}
                                >
                                    <h3>Информационная рассылка</h3>
                                    <p>Отправка участникам важной информации о фестивале</p>
                                </button>
                            </div>
                            <button type="button" disabled={!publicationType} onClick={() => setStep(2)} className="publication-next">Далее</button>
                        </>
                    )}
                    {step === 2 && (isLoading ? (<p>Загрузка шаблона...</p>) : (
                        <>
                            {publicationType === 'results' ? (
                                <div className="publication-template-list">
                                    <div className="publication-template-card">
                                        <h4>Одобрение заявки</h4>
                                        <p>{approvedTemplate?.name}</p>
                                    </div>
                                    <div className="publication-template-card">
                                        <h4>Отклонение заявки</h4>
                                        <p>{rejectedTemplate?.name}</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="publication-info-list">
                                    {infoTemplates.map((temp) => (
                                        <button
                                            type="button" 
                                            key={temp.id} 
                                            onClick={() => setSelectedTemplate(temp.id)} 
                                            className={selectedTemplate === temp.id ? 'publication-info-card selected' : 'publication-info-card'}>
                                            <h4>{temp.name}</h4>
                                        </button>
                                    ))}
                                </div>
                            )}
                            <div className="publication-actions">
                                <button type="button" disabled={!publicationType} onClick={() => setStep(1)} className="publication-back">Назад</button>
                                <button type="button" disabled={!canContinue || isCreating} onClick={createPublication} className="publication-submit">{isCreating ? 'Формирование...' : 'Сформировать рассылку'}</button>
                            </div>
                        </>
                    ))}
                </div>
                <button type="button" onClick={onClose} className="publication-close">Закрыть</button>
            </div>
            {error && <div className="message-error">{error}</div>}
        </div>
    );
}