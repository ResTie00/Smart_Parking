    import { useState, useEffect } from 'react';
    import { useNow } from '../hooks/useNow';
    import { formatAgo } from '../time';

    const REFRESH_MS = 3000;
    const STALE_MS = 30_000;

    function CameraFrame({ lotId }) {
        const [src, setSrc] = useState(null);
        const [capturedAt, setCapturedAt] = useState(null);
        const [failed, setFailed] = useState(false);
        const now = useNow();

        useEffect(() => {
            let ignore = false;

            async function loadFrame() {
                try {
                    const res = await fetch(`/api/v1/lots/${lotId}/frame`, { cache: 'no-store' });
                    if (!res.ok) throw new Error(`Ошибка HTTP: ${res.status}`);

                    const blob = await res.blob();
                    if (ignore) return;

                    setSrc(URL.createObjectURL(blob));
                    setCapturedAt(res.headers.get('X-Frame-Timestamp'));
                    setFailed(false);
                } catch {
                    if (!ignore) setFailed(true);
                }
            }

            loadFrame();
            const id = setInterval(loadFrame, REFRESH_MS);

            return () => {
                ignore = true;
                clearInterval(id);
            };
        }, [lotId]);

        // Очистка получает старый src и освобождает память предыдущего кадра
        useEffect(() => {
            return () => {
                if (src) URL.revokeObjectURL(src);
            };
        }, [src]);

        if (failed) return <div className="frame frame--empty">Кадра пока нет</div>;
        if (!src) return <div className="frame frame--empty">Загрузка…</div>;

        const isStale = now - new Date(capturedAt) > STALE_MS;

        return (
            <>
                <img className="frame" src={src} alt="Кадр с камеры" />
                <p>{isStale ? 'Камера не на связи' : `Кадр ${formatAgo(capturedAt, now)}`}</p>
                <p>Синим — свободно, оранжевым — занято, серым — не видно</p>
            </>
        );
    }

    export default CameraFrame;
