    import { useState, useEffect } from 'react';
    import { useNow } from '../hooks/useNow';
    import { formatAgo } from '../time';
    import { isFrameFresh } from '../camera';
    import { InfoIcon } from './Icons';

    const REFRESH_MS = 3000;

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

        const isStale = !isFrameFresh(capturedAt, now);

        return (
            <>
                <div className="camera">
                    <img className="frame" src={src} alt="Кадр с камеры" />
                    <p className={`camera__badge ${isStale ? '' : 'camera__badge--live'}`}>
                        {isStale ? 'Камера не на связи' : `Кадр ${formatAgo(capturedAt, now)}`}
                    </p>
                </div>
                <div className="card info">
                    <span className="info__icon"><InfoIcon /></span>
                    <div>
                        <p>Синим — свободно, оранжевым — занято, серым — не видно.</p>
                        <p className="info__source">
                            Источник кадра:{' '}
                            <a href="https://web.inf.ufpr.br/vri/databases/parking-lot-database/" target="_blank" rel="noreferrer">
                                датасет PKLot, UFPR
                            </a>{' '}
                            (
                            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                                CC BY 4.0
                            </a>
                            )
                        </p>
                    </div>
                </div>
            </>
        );
    }

    export default CameraFrame;
