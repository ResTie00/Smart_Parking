const COLUMNS = 13;       // ширина схемы в плитках
const GAP = 1.1;          // минимальный шаг между центрами, в плитках
const MARGIN = 0.8;       // от края схемы до центра крайней плитки
const MAX_PASSES = 500;

const clamp = (value, max) => Math.min(Math.max(value, MARGIN), max - MARGIN);

// Схема парковки по координатам мест: пустые края кадра обрезаны, а слишком близкие
// плитки раздвинуты, чтобы не перекрывались. Поэтому положение мест приблизительное.
// Возвращает размеры схемы и центры плиток в процентах.
export function layoutSpots(spots) {
    const xs = spots.map((s) => s.posX);
    const ys = spots.map((s) => (s.posY * 9) / 16);   // кадр 16:9, приводим к масштабу ширины
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const spanX = Math.max(...xs) - minX;
    const spanY = Math.max(...ys) - minY;

    const scale = (COLUMNS - 2 * MARGIN) / (Math.max(spanX, spanY) || 1);
    const rows = Math.max(spanY * scale + 2 * MARGIN, Math.ceil(spots.length / COLUMNS) * GAP + 2 * MARGIN);
    const offsetX = (COLUMNS - spanX * scale) / 2;
    const offsetY = (rows - spanY * scale) / 2;
    const points = spots.map((_, i) => ({
        x: (xs[i] - minX) * scale + offsetX,
        y: (ys[i] - minY) * scale + offsetY,
    }));

    for (let pass = 0; pass < MAX_PASSES; pass++) {
        let moved = false;
        for (let i = 0; i < points.length; i++) {
            for (let j = i + 1; j < points.length; j++) {
                const a = points[i];
                const b = points[j];
                const overlapX = GAP - Math.abs(b.x - a.x);
                const overlapY = GAP - Math.abs(b.y - a.y);
                if (overlapX < 0.01 || overlapY < 0.01) continue;

                // раздвигаем по той оси, где сдвиг меньше
                const axis = overlapX < overlapY ? 'x' : 'y';
                const max = axis === 'x' ? COLUMNS : rows;
                const shift = (Math.min(overlapX, overlapY) / 2) * (b[axis] >= a[axis] ? 1 : -1);
                a[axis] = clamp(a[axis] - shift, max);
                b[axis] = clamp(b[axis] + shift, max);
                moved = true;
            }
        }
        if (!moved) break;
    }

    return {
        aspectRatio: COLUMNS / rows,
        tileWidth: 100 / COLUMNS,
        positions: points.map((p) => ({ left: (p.x / COLUMNS) * 100, top: (p.y / rows) * 100 })),
    };
}
