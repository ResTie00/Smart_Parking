import { useParams } from 'react-router-dom';
import CameraFrame from '../components/CameraFrame';
import PageHeader from '../components/PageHeader';
import TripPanel from '../components/TripPanel';
import { useLot } from '../hooks/useLot';
import { useLotSpots } from '../hooks/useLotSpots';
import { useNow } from '../hooks/useNow';
import { STATUS_TEXT } from '../status';
import { formatDuration } from '../time';

const STATUS_SINCE = { FREE: 'Свободно уже', OCCUPIED: 'Занято уже', UNKNOWN: 'Не видно уже' };

function SpotPage() {
    const { lotId, spotId } = useParams();
    const lot = useLot(lotId);
    const { spots, loading, error } = useLotSpots(lotId);
    const now = useNow();
    const spot = spots.find((s) => s.id === Number(spotId));
    const since = formatDuration(spot?.statusSince, now);

    const header = (
        <PageHeader backTo={`/lots/${lotId}`} backLabel="Схема парковки">
            <p className="header__lot">{lot?.name ?? `Парковка №${lotId}`}</p>
        </PageHeader>
    );

    if (loading) return <div className="page">{header}<p role="status">Загрузка…</p></div>;
    if (error) return <div className="page">{header}<p role="alert">Ошибка: {error}</p></div>;

    return (
        <div className="page">
            {header}
            {spot ? (
                <>
                    <div>
                        <div className="spot-title">
                            <h1>Место {spot.label}</h1>
                            <span className={`chip chip--${spot.status.toLowerCase()}`}>
                                <span className="chip__text">{STATUS_TEXT[spot.status]}</span>
                            </span>
                        </div>
                        {since && <p className="spot-since">{STATUS_SINCE[spot.status]} {since}</p>}
                    </div>
                    <CameraFrame lotId={lotId} />
                    <div className="page__action">
                        <TripPanel lotId={lotId} spot={spot} spots={spots} />
                    </div>
                </>
            ) : (
                <p>Место не найдено</p>
            )}
        </div>
    );
}

export default SpotPage;
