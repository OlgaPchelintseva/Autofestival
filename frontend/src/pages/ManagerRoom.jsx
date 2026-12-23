import { Link } from "react-router-dom"
import {FiPlus, FiUsers, FiMail, FiArrowRight, FiFileText} from "react-icons/fi";
import { MdCalendarMonth } from "react-icons/md";

export default function ManagerRoom(){

    return (
        <div className="manager-container">
            <h2 className="page-title">Кабинет организатора</h2>
            <p>Управление автофестивалями и заявками участников</p>
            <div className="manager-links">
                <Link to='/festivals/history'>
                    <MdCalendarMonth className="manager-icon" />
                    <div>
                        <h3>История фестивалей</h3>
                        <p>Просмотр прошедших и текущих мероприятий</p>
                    </div>
                    <FiArrowRight className="manager-arrow" />
                </Link>
                <Link to='/festivals/create'>
                    <FiPlus className="manager-icon" />
                    <div>
                        <h3>Добавить фестиваль</h3>
                        <p>Создание афиши для нового автофестиваля</p>
                    </div>
                    <FiArrowRight className="manager-arrow" />
                </Link>
                <Link to='/applications'>
                    <FiUsers className="manager-icon" />
                    <div>
                        <h3>Список заявок</h3>
                        <p>Управление заявками участников</p>
                    </div>
                    <FiArrowRight className="manager-arrow" />
                </Link>
                <Link to='/notifications'>
                    <FiMail className="manager-icon" />
                    <div>
                        <h3>Массовая рассылка результатов</h3>
                        <p>Отправка результатов участникам</p>
                    </div>
                    <FiArrowRight className="manager-arrow" />
                </Link>
                <Link to='/notifications/templates'>
                    <FiFileText className="manager-icon" />
                    <div>
                        <h3>Шаблоны уведомлений</h3>
                        <p>Создание, редактирование и удаление шаблонов</p>
                    </div>
                    <FiArrowRight className="manager-arrow" />
                </Link>
            </div>
        </div>
    )
}