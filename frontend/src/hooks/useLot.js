import { useState, useEffect } from 'react';
import { getLots } from '../api';

// Парковка по id из адреса. Пока список не загружен (или при ошибке) — null
export function useLot(lotId) {
    const [lots, setLots] = useState([]);

    useEffect(() => {
        let ignore = false;

        getLots()
            .then((data) => {
                if (!ignore) setLots(data);
            })
            .catch((error) => {
                console.error('Не удалось загрузить парковку:', error);
            });

        return () => {
            ignore = true;
        };
    }, []);

    return lots.find((lot) => lot.id === Number(lotId)) ?? null;
}
