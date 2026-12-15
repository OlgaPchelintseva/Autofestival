export default function formatDate(isoDate) {
    if (!isoDate) return '';

    const [year, month, day] = isoDate.slice(0, 10).split('-');

    const date = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
    );

    return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).format(date);
}
