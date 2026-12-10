import { useState, useEffect } from "react";
import api from "../api/client";
import formatDate from "../utils/formatDate";

export default function Applications(){
    const [listApplications, setListApplications] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/api/applications/list/')
        .then((res) => setListApplications(res.data.results || res.data))
        .catch((err) => {setError(err.response?.data?.detail || 'Не удалось загрузить список заявок')});
    }, [])

    return (
        <div>
            {error ? <div>{error}</div> : (
                <div>
                    <h2>Заявки участников</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>№ заявки</th>
                                <th>Имя участника</th>
                                <th>Дата подачи заявки</th>
                                <th>Дата обновления заявки</th>
                                <th>Автомобили</th>
                                <th>Оплата</th>
                                <th>Дата оплаты</th>
                            </tr>
                        </thead>
                        <tbody>
                            {listApplications.length > 0 ? (
                                listApplications.map((applicate) => (
                                    <tr key={applicate.id}>
                                        <td>{applicate.id}</td>
                                        <td>{applicate.user.first_name} {applicate.user.last_name}</td>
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
                                    <td colSpan={7}>Список заявок пока пуст.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}