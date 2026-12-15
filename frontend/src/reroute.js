// Координат у мест нет, поэтому расстояние — разница индексов в ряду
export function findNearestFree(spots, currentId) {
    const currentIndex = spots.findIndex((s) => s.id === currentId);
    if (currentIndex === -1) return null;

    let nearest = null;
    let minDistance = Infinity;

    spots.forEach((spot, i) => {
        if (spot.id === currentId || spot.status !== 'FREE') return;

        const distance = Math.abs(i - currentIndex);
        if (distance < minDistance) {
            nearest = spot;
            minDistance = distance;
        }
    });

    return nearest;
}
