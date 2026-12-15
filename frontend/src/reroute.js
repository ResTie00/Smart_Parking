const hasPosition = (spot) => spot.posX != null && spot.posY != null;

// posX и posY — доли ширины и высоты кадра 16:9, поэтому вертикаль приводим к масштабу ширины.
// Без координат расстояние — разница индексов в ряду
function distanceBetween(spots, i, j) {
    const a = spots[i];
    const b = spots[j];
    if (!hasPosition(a) || !hasPosition(b)) return Math.abs(i - j);

    const dx = a.posX - b.posX;
    const dy = ((a.posY - b.posY) * 9) / 16;
    return Math.hypot(dx, dy);
}

export function findNearestFree(spots, currentId) {
    const currentIndex = spots.findIndex((s) => s.id === currentId);
    if (currentIndex === -1) return null;

    let nearest = null;
    let minDistance = Infinity;

    spots.forEach((spot, i) => {
        if (spot.id === currentId || spot.status !== 'FREE') return;

        const distance = distanceBetween(spots, i, currentIndex);
        if (distance < minDistance) {
            nearest = spot;
            minDistance = distance;
        }
    });

    return nearest;
}
