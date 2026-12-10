import { Link } from "react-router-dom"

export default function ManagerRoom(){

    return (
        <div>
            <h2>Кабинет организатора</h2>
            <p>Управление автофестивалями и заявками участников</p>
            <Link to='/festivals/history'>История фестивалей</Link>
            <Link to='/festivals/create'>Добавить фестиваль</Link>
            <Link to='/applications'>Список заявок</Link>
        </div>
    )
}