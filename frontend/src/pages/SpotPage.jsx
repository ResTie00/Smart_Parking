import { useParams, Link } from 'react-router-dom';
import CameraFrame from '../components/CameraFrame';
import TripPanel from '../components/TripPanel';
import { useLotSpots } from '../hooks/useLotSpots';
import { useNow } from '../hooks/useNow';
import { STATUS_TEXT } from '../status';
import { formatDuration } from '../time';

const STATUS_SINCE = { FREE: 'Свободно уже', OCCUPIED: 'Занято уже', UNKNOWN: 'Не видно уже' };

function SpotPage() {
    const { lotId, spotId } = useParams();
    const { spots, loading, error } = useLotSpots(lotId);
    const now = useNow();
    const spot = spots.find((s) => s.id === Number(spotId));
    const since = formatDuration(spot?.statusSince, now);

    if (loading) return <p>Загрузка…</p>;
    if (error) return <p>Ошибка: {error}</p>;

    return (
        <div className="page">
            <Link to={`/lots/${lotId}`}>← Схема парковки</Link>
            {spot ? (
                <>
                    <h1>Место {spot.label}</h1>
                    <p>Статус: {STATUS_TEXT[spot.status]}</p>
                    {since && <p>{STATUS_SINCE[spot.status]} {since}</p>}
                    <TripPanel lotId={lotId} spot={spot} spots={spots} />
                    <CameraFrame lotId={lotId} />
                </>
            ) : (
                <p>Место не найдено</p>
            )}
        </div>
    );
}

export default SpotPage;
