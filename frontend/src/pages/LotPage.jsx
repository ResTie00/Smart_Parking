import { useParams, Link } from 'react-router-dom';
import { useLotSpots } from '../hooks/useLotSpots';
import { STATUS_TEXT } from '../status';

function SpotTile({ lotId, spot }) {
    return (
        <Link
            to={`/lots/${lotId}/spots/${spot.id}`}
            className={`spot spot--${spot.status.toLowerCase()}`}
        >
            <span className="spot__label">{spot.label}</span>
            <span className="spot__status">{STATUS_TEXT[spot.status]}</span>
        </Link>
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
                    <SpotTile key={spot.id} lotId={lotId} spot={spot} />
                ))}
            </div>
        </div>
    );
}

export default LotPage;
