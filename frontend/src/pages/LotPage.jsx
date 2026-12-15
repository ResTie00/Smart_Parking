import { useParams, Link } from 'react-router-dom';
import { useLotSpots } from '../hooks/useLotSpots';
import { layoutSpots } from '../lotLayout';
import { STATUS_TEXT } from '../status';

function SpotTile({ lotId, spot, style }) {
    return (
        <Link
            to={`/lots/${lotId}/spots/${spot.id}`}
            className={`spot spot--${spot.status.toLowerCase()}`}
            style={style}
            aria-label={`Место ${spot.label}, ${STATUS_TEXT[spot.status]}`}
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

    const positioned = spots.length > 0 && spots.every((s) => s.posX != null && s.posY != null);
    const layout = positioned ? layoutSpots(spots) : null;

    return (
        <div className="page">
            <Link to="/">← Все парковки</Link>
            <h1>Парковка №{lotId}</h1>
            {layout ? (
                <div className="lotmap" style={{ aspectRatio: layout.aspectRatio }}>
                    {spots.map((spot, i) => (
                        <SpotTile
                            key={spot.id}
                            lotId={lotId}
                            spot={spot}
                            style={{
                                left: `${layout.positions[i].left}%`,
                                top: `${layout.positions[i].top}%`,
                                width: `${layout.tileWidth}%`,
                            }}
                        />
                    ))}
                </div>
            ) : (
                <div className="spots">
                    {spots.map((spot) => (
                        <SpotTile key={spot.id} lotId={lotId} spot={spot} />
                    ))}
                </div>
            )}
        </div>
    );
}

export default LotPage;
