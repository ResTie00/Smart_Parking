import { useState, useEffect } from 'react';

const REFRESH_MS = 3000;

function CameraFrame({ lotId }) {
    const [tick, setTick] = useState(() => Date.now());
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const id = setInterval(() => setTick(Date.now()), REFRESH_MS);

        return () => clearInterval(id);
    }, []);

    return (
        <>
            {/* img остаётся в DOM и при ошибке, иначе onLoad не сработает, когда кадр появится */}
            <img
                className="frame"
                style={{ display: failed ? 'none' : 'block' }}
                src={`/api/v1/lots/${lotId}/frame?t=${tick}`}
                alt="Кадр с камеры"
                onError={() => setFailed(true)}
                onLoad={() => setFailed(false)}
            />
            {failed && <div className="frame frame--empty">Кадра пока нет</div>}
        </>
    );
}

export default CameraFrame;
