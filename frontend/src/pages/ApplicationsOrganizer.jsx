import { useState, useEffect } from "react";
import api from "../api/client";
import formatDate from "../utils/formatDate";
import { Link } from "react-router-dom";

export default function Applications(){
    const [listApplications, setListApplications] = useState([]);
    const [error, setError] = useState('');
    const [paymentFilter, setPaymentFilter] = useState('all');
    const [notificationsFilter, setNotificationsFilter] = useState('all');
    const [carStatusFilter, setCarStatusFilter] = useState('all');

    useEffect(() => {
        api.get('/api/applications/list/')
        .then((res) => setListApplications(res.data.results || res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить список заявок')});
    }, [])

    const filteredApplications = listApplications.filter((applicate) => {
        const matchesPayment = paymentFilter === 'all' ||
                              (paymentFilter === 'paid' && applicate.payment_status === 'paid') ||
                              (paymentFilter === 'unpaid' && applicate.payment_status !== 'paid');
        
        const matchesNotification = notificationsFilter === 'all' ||
                                   (notificationsFilter === 'email' && applicate.notify_channel === 'email') ||
                                   (notificationsFilter === 'telegram' && applicate.notify_channel === 'telegram');
        
        const matchesCarStatus = carStatusFilter === 'all' || 
                                (carStatusFilter === 'approved' && applicate.cars_info.some((car) => car.status === 'approved')) ||
                                (carStatusFilter === 'rejected' && applicate.cars_info.some((car) => car.status === 'rejected')) || 
                                (carStatusFilter === 'pending' && applicate.cars_info.some((car) => car.status === 'pending'));

        return matchesPayment && matchesNotification && matchesCarStatus
    });

    return (
        <div className="page-container">
            {error ? <div className="message-error">{error}</div> : (
                <div className="content-card">
                    <h2 className="page-title">Заявки участников</h2>
                    <div className="filters-card">
                        <h3>Фильтр</h3>
                        <label htmlFor="payment-filter">Оплата</label>
                        <select id="payment-filter" value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
                            <option value="all">Все заявки</option>
                            <option value="paid">Оплаченные</option>
                            <option value="unpaid">Неоплаченные</option>
                        </select>
                        <label htmlFor="notification-filter">Способ связи</label>
                        <select id="notification-filter" value={notificationsFilter} onChange={(e) => setNotificationsFilter(e.target.value)}>
                            <option value="all">Все заявки</option>
                            <option value="email">Email</option>
                            <option value="telegram">Telegram</option>
                        </select>
                        <label htmlFor="car-status-filter">Статус автомобиля</label>
                        <select id="car-status-filter" value={carStatusFilter} onChange={(e) => setCarStatusFilter(e.target.value)}>
                            <option value="all">Все заявки</option>
                            <option value="pending">На рассмотрении</option>
                            <option value="approved">Одобрен</option>
                            <option value="rejected">Отклонен</option>
                        </select>
                    </div>
                    <div className="table-wrapper">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>№ заявки</th>
                                    <th>Имя участника</th>
                                    <th>Способ связи</th>
                                    <th>Дата подачи заявки</th>
                                    <th>Дата обновления заявки</th>
                                    <th>Автомобили</th>
                                    <th>Оплата</th>
                                    <th>Дата оплаты</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredApplications.length > 0 ? (
                                    filteredApplications.map((applicate) => (
                                        <tr key={applicate.id}>
                                            <td><Link to={`/applications/${applicate.id}`}>Заявка {applicate.id}</Link></td>
                                            <td>{applicate.user.first_name} {applicate.user.last_name}</td>
                                            {applicate.notify_channel === 'email' ? <td>Email</td> : <td>Telegram</td>}
                                            <td>{formatDate(applicate.created_at)}</td>
                                            <td>{formatDate(applicate.updated_at)}</td>
                                            <td>{applicate.cars_info.length > 0 ? (
                                                applicate.cars_info.map((car) => (
                                                    <div key={car.id}>
                                                        <p>{car.brand} {car.model} - {car.status}</p>
                                                    </div>
                                                ))
                                            ) : (<p>Автомобилей нет</p>)}</td>
                                            {applicate.payment_status === 'paid' ? <td>Оплачено</td>: <td>Не оплачено</td>}
                                            {applicate.paid_at ? <td>{formatDate(applicate.paid_at)}</td> : <td> - </td>}
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={8}>{listApplications.length > 0 ? 'По выбранным фильтрам заявок не найдено' : 'Список заявок пока пуст'}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}