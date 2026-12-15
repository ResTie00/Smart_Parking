import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { findNearestFree } from '../reroute';
import { WarningIcon } from './Icons';

function TripPanel({ lotId, spot, spots }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const going = searchParams.get('going') === '1';
    const [parkedSpotId, setParkedSpotId] = useState(null);
    const alt = findNearestFree(spots, spot.id);

    // replace: кнопка «Назад» не должна возвращать завершённую поездку
    const startTrip = () => {
        setParkedSpotId(null);
        setSearchParams({ going: '1' }, { replace: true });
    };
    const endTrip = () => setSearchParams({}, { replace: true });
    const park = () => {
        setParkedSpotId(spot.id);
        endTrip();
    };

    if (!going) {
        // Статус не проверяем: камера может заметить машину позже нажатия
        if (parkedSpotId === spot.id) {
            return (
                <div className="notice notice--going" role="status">
                    <p className="notice__title">Вы на месте {spot.label}</p>
                    <button
                        type="button"
                        className="btn btn--link"
                        onClick={() => setParkedSpotId(null)}
                    >
                        Я уехал
                    </button>
                </div>
            );
        }

        if (spot.status === 'OCCUPIED') {
            return (
                <div className="notice notice--taken">
                    <div className="notice__head">
                        <span className="notice__icon"><WarningIcon /></span>
                        <p className="notice__title">Место {spot.label} занято</p>
                    </div>
                    {alt ? (
                        <Link className="btn btn--primary" to={`/lots/${lotId}/spots/${alt.id}`}>
                            Ближайшее свободное: {alt.label}
                        </Link>
                    ) : (
                        <span>Свободных мест нет</span>
                    )}
                </div>
            );
        }

        if (spot.status !== 'FREE') return null;

        return (
            <button type="button" className="btn btn--primary btn--block" onClick={startTrip}>
                Еду сюда
            </button>
        );
    }

    if (spot.status === 'FREE') {
        return (
            <div className="notice notice--going notice--sticky" role="status">
                <p className="notice__title">Вы едете к {spot.label}</p>
                <button type="button" className="btn btn--primary" onClick={park}>
                    Я припарковался
                </button>
                <button type="button" className="btn btn--link" onClick={endTrip}>
                    Отменить
                </button>
            </div>
        );
    }

    if (spot.status === 'OCCUPIED') {
        // Камера не знает, кто занял место, поэтому спрашиваем водителя
        return (
            <div className="notice notice--taken notice--sticky" role="alert">
                <div className="notice__head">
                    <span className="notice__icon"><WarningIcon /></span>
                    <div>
                        <p className="notice__title">Место {spot.label} заняли</p>
                        <p className="notice__text">
                            Если это вы — отлично. Если нет —{' '}
                            {alt ? `ближайшее свободное: ${alt.label}.` : 'свободных мест нет.'}
                        </p>
                    </div>
                </div>
                {alt && (
                    <Link
                        className="btn btn--primary"
                        to={`/lots/${lotId}/spots/${alt.id}?going=1`}
                    >
                        Ехать к {alt.label}
                    </Link>
                )}
                <button type="button" className="btn btn--secondary" onClick={park}>
                    Я припарковался
                </button>
            </div>
        );
    }

    return (
        <div className="notice notice--unknown notice--sticky" role="status">
            <p className="notice__title">Вы едете к {spot.label}</p>
            <span>Камера сейчас не видит это место</span>
            <button type="button" className="btn btn--primary" onClick={park}>
                Я припарковался
            </button>
            <button type="button" className="btn btn--link" onClick={endTrip}>
                Отменить
            </button>
        </div>
    );
}

export default TripPanel;
