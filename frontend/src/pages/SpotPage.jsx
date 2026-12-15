import { useParams, Link } from 'react-router-dom';
import CameraFrame from '../components/CameraFrame';
import { useLotSpots } from '../hooks/useLotSpots';
import { STATUS_TEXT } from '../status';

function SpotPage() {
    const { lotId, spotId } = useParams();
    const { spots, loading, error } = useLotSpots(lotId);
    const spot = spots.find((s) => s.id === Number(spotId));

    if (loading) return <p>Загрузка…</p>;
    if (error) return <p>Ошибка: {error}</p>;

    return (
        <div className="page">
            <Link to={`/lots/${lotId}`}>← Схема парковки</Link>
            {spot ? (
                <>
                    <h1>Место {spot.label}</h1>
                    <p>Статус: {STATUS_TEXT[spot.status]}</p>
                    <CameraFrame lotId={lotId} />
                </>
            ) : (
                <p>Место не найдено</p>
            )}
        </div>
    );
}

export default SpotPage;
