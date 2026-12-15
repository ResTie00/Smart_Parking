import { useState, useEffect } from 'react';
import { getSpots } from '../api';

export function useLotSpots(lotId) {
    const [spots, setSpots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let ignore = false;

        setSpots([]);
        setLoading(true);
        setError(null);

        getSpots(lotId)
            .then((data) => {
                if (ignore) return;

                setSpots((prev) =>
                    data.map((fresh) => {
                        const live = prev.find((s) => s.id === fresh.id);

                        const isLiveNewer =
                            live?.updatedAt &&
                            (!fresh.updatedAt ||
                                new Date(live.updatedAt) > new Date(fresh.updatedAt));

                        return isLiveNewer ? live : fresh;
                    })
                );
            })
            .catch((err) => {
                if (ignore) return;
                setError(err.message);
            })
            .finally(() => {
                if (ignore) return;
                setLoading(false);
            });

        return () => {
            ignore = true;
        };
    }, [lotId]);

    useEffect(() => {
        const es = new EventSource(`/api/v1/lots/${lotId}/stream`);

        const handleSpotUpdate = (e) => {
            const updatedSpot = JSON.parse(e.data);
            setSpots((prev) =>
                prev.some((spot) => spot.id === updatedSpot.id)
                    ? prev.map((spot) =>
                        spot.id === updatedSpot.id ? updatedSpot : spot
                    )
                    : [...prev, updatedSpot]
            );
        };

        es.addEventListener('spot', handleSpotUpdate);

        return () => {
            es.close();
        };
    }, [lotId]);

    return { spots, loading, error };
}
