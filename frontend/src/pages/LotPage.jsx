import { useParams, Link } from 'react-router-dom';
import { useLotSpots } from '../hooks/useLotSpots';

const STATUS_TEXT = {
    FREE: 'свободно',
    OCCUPIED: 'занято',
    UNKNOWN: 'не видно',
};

function SpotTile({ spot }) {
    return (
        <div className={`spot spot--${spot.status.toLowerCase()}`}>
            <span className="spot__label">{spot.label}</span>
            <span className="spot__status">{STATUS_TEXT[spot.status]}</span>
        </div>
    );
}

function LotPage() {
    const { lotId } = useParams();
    const { spots, loading, error } = useLotSpots(lotId);

    if (loading) return <p>Загрузка…</p>;
    if (error) return <p>Ошибка: {error}</p>;

    return (
        <div className="page">
            <Link to="/">← Все парковки</Link>
            <h1>Парковка №{lotId}</h1>
            <div className="spots">
                {spots.map((spot) => (
                    <SpotTile key={spot.id} spot={spot} />
                ))}
            </div>
        </div>
    );
}

export default LotPage;
