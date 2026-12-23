import { useEffect, useState, useCallback } from "react";
import api from '../api/client';
import NotificationTemplateModal from "../components/NotificationTemplateModal";
import { MdEdit } from "react-icons/md";
import { TiDeleteOutline } from "react-icons/ti";

export default function NotificationTemplates() {
    const [templates, setTemplates] = useState([]);
    const [error, setError] = useState('');
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState(null);

    const fetchTemplates = useCallback(async () => {
        try{
            const res = await api.get('/api/notifications/template/');
                setTemplates(res.data.results || res.data)
                setError('');
        } catch (err) {
            setError(err.response?.data?.detail || 'Не удалось загрузить шаблоны')
        }
    }, []);

    useEffect(() => {
        fetchTemplates();
    }, [fetchTemplates]);

    const resultTemplates = templates.filter((temp) => ['approved', 'rejected'].includes(temp.type_template));
    const infoTemplates = templates.filter((temp) => temp.type_template === 'info');

    const approvedTemplate = resultTemplates.find((temp) => temp.type_template === 'approved');
    const rejectedTemplate = resultTemplates.find((temp) => temp.type_template === 'rejected');

    const openTemplateModal = (template = null) => {
        setSelectedTemplate(template);
        setIsTemplateModalOpen(true);
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm('Вы действительно хотите удалить этот шаблон?');
        if (!confirmed) return;

        try {
            await api.delete(`/api/notifications/template/${id}/`);
            await fetchTemplates();
        } catch (err) {
            setError(err.response?.data?.detail || 'Не удалось удалить шаблон');
        }
    };

    return (
        <div className="templates-page">
            <div className="templates-header">
                <h2>Шаблоны уведомлений</h2>
                <p>Управление сообщениями для участников фестиваля</p>
            </div>
            <section className="templates-section">
                <h3>Шаблоны результатов</h3>
                <div className="templates-grid">
                    <div className="template-card">
                        <h4>{approvedTemplate?.name}</h4>
                        <p>{approvedTemplate?.text}</p>
                        <div className="template-card-actions">
                            <button type="button" onClick={() => openTemplateModal(approvedTemplate)} aria-label="Редактировать шаблон" title="Редактировать шаблон">
                                <MdEdit />
                            </button>
                        </div>
                    </div>
                    <div className="template-card">
                        <h4>{rejectedTemplate?.name}</h4>
                        <p>{rejectedTemplate?.text}</p>
                        <div className="template-card-actions">
                            <button type="button" onClick={() => openTemplateModal(rejectedTemplate)} aria-label="Редактировать шаблон" title="Редактировать шаблон">
                                <MdEdit />
                            </button>
                        </div>
                    </div>
                </div>
            </section>
            <section className="templates-section">
                <h3>Информационные шаблоны</h3>
                <button type="button" className="template-create-btn" onClick={() => openTemplateModal()}>Создать новый информационный шаблон</button>
                <div className="templates-grid">
                    {infoTemplates.length > 0 ? (
                        infoTemplates.map((temp) => (
                            <div className="template-card" key={temp.id}>
                                <h4>{temp.name}</h4>
                                <p>{temp.text}</p>
                                <div className="template-card-actions">
                                    <button  type="button" onClick={() => openTemplateModal(temp)} aria-label="Редактировать шаблон" title="Редактировать шаблон">
                                        <MdEdit />
                                    </button>
                                    <button  type="button" onClick={() => handleDelete(temp.id)} aria-label="Удалить шаблон" title="Удалить шаблон">
                                        <TiDeleteOutline />
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="templates-empty">
                            Информационных шаблонов пока нет
                        </p>
                    )}
                </div>
            </section>
            {error && <div className="message-error">{error}</div>}

            {isTemplateModalOpen && <NotificationTemplateModal onClose={() => setIsTemplateModalOpen(false)} template={selectedTemplate} onSave={fetchTemplates}/>}
        </div>
    );
}