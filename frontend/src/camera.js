// Кадр старше этого порога — камера не на связи
export const STALE_MS = 30_000;

export function isFrameFresh(capturedAt, now) {
    return now - new Date(capturedAt) <= STALE_MS;
}
