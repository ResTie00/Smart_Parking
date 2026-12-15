import { useState, useEffect } from 'react';
import { useNow } from './useNow';
import { isFrameFresh } from '../camera';

const REFRESH_MS = 5000;

// Связь с камерой по времени последнего кадра. HEAD — чтобы не качать саму картинку.
// Пока первый ответ не пришёл, online === null
export function useCameraStatus(lotId) {
    const [status, setStatus] = useState({ loaded: false, capturedAt: null });
    const now = useNow();

    useEffect(() => {
        let ignore = false;

        setStatus({ loaded: false, capturedAt: null });

        async function check() {
            let capturedAt = null;
            try {
                const res = await fetch(`/api/v1/lots/${lotId}/frame`, { method: 'HEAD', cache: 'no-store' });
                // 404 — кадра ещё нет
                if (res.ok) capturedAt = res.headers.get('X-Frame-Timestamp');
            } catch {
                // нет сети — считаем, что камера не на связи
            }
            if (!ignore) setStatus({ loaded: true, capturedAt });
        }

        check();
        const id = setInterval(check, REFRESH_MS);

        return () => {
            ignore = true;
            clearInterval(id);
        };
    }, [lotId]);

    const { loaded, capturedAt } = status;
    const online = loaded ? capturedAt !== null && isFrameFresh(capturedAt, now) : null;

    return { online, capturedAt };
}
