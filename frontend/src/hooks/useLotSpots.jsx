import { useState, useEffect } from 'react';
import { getSpots } from '../api';

export function useLotSpots(lotId) {
    const [spots, setSpots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        getSpots(lotId)
            .then((data) => {
                setSpots(data);
            })
            .catch((err) => {
                setError(err.message);
            })
            .finally(() => {
                setLoading(false);
            });
    }, [lotId]);

    useEffect(() => {
        const es = new EventSource(`/api/v1/lots/${lotId}/stream`);

        const handleSpotUpdate = (e) => {
            const updatedSpot = JSON.parse(e.data);
            setSpots((prev) =>
                prev.map((spot) => (spot.id === updatedSpot.id ? updatedSpot : spot))
            );
        };

        es.addEventListener('spot', handleSpotUpdate);

        return () => {
            es.close();
        };
    }, [lotId]);

    return { spots, loading, error };
}
