export function formatAgo(iso, now) {
    if (!iso) return 'нет данных';

    // Часы клиента и сервера могут расходиться, поэтому не уходим ниже нуля
    const s = Math.max(0, Math.floor((now - new Date(iso)) / 1000));

    if (Number.isNaN(s)) return 'нет данных';
    if (s < 5) return 'только что';
    if (s < 60) return `${s} с назад`;
    if (s < 3600) return `${Math.floor(s / 60)} мин назад`;
    return `${Math.floor(s / 3600)} ч назад`;
}

export function formatDuration(iso, now) {
    if (!iso) return null;

    const s = Math.max(0, Math.floor((now - new Date(iso)) / 1000));

    if (Number.isNaN(s)) return null;
    if (s < 60) return 'меньше минуты';
    if (s < 3600) return `${Math.floor(s / 60)} мин`;
    return `${Math.floor(s / 3600)} ч ${Math.floor((s % 3600) / 60)} мин`;
}
