import { Link } from "react-router-dom"

export default function ManagerRoom(){

    return (
        <div className="page-container">
            <div className="content-card">
                <h2 className="page-title">Кабинет организатора</h2>
                <p>Управление автофестивалями и заявками участников</p>
                <div className="manager-links">
                    <Link to='/festivals/history'>История фестивалей</Link>
                    <Link to='/festivals/create'>Добавить фестиваль</Link>
                    <Link to='/applications'>Список заявок</Link>
                    <Link to='/notifications'>Массовая рассылка результатов</Link>
                </div>
            </div>
        </div>
    )
}