import { useParams, Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { ArrowIcon, CarIcon, CheckIcon, EyeOffIcon } from '../components/Icons';
import { useCameraStatus } from '../hooks/useCameraStatus';
import { useLot } from '../hooks/useLot';
import { useLotSpots } from '../hooks/useLotSpots';
import { useNow } from '../hooks/useNow';
import { layoutSpots } from '../lotLayout';
import { STATUS_TEXT } from '../status';
import { formatAgo } from '../time';

const STATUS_ICON = { FREE: CheckIcon, OCCUPIED: CarIcon, UNKNOWN: EyeOffIcon };

function CameraStatus({ lotId }) {
    const { online, capturedAt } = useCameraStatus(lotId);
    const now = useNow();

    if (online === null) return <p className="online">Проверяем камеру…</p>;
    if (!online) return <p className="online">Камера не на связи</p>;
    return <p className="online online--on">Онлайн · обновлено {formatAgo(capturedAt, now)}</p>;
}

function SpotTile({ lotId, spot, style }) {
    const StatusIcon = STATUS_ICON[spot.status];

    return (
        <Link
            to={`/lots/${lotId}/spots/${spot.id}`}
            className={`spot spot--${spot.status.toLowerCase()}`}
            style={style}
            aria-label={`Место ${spot.label}, ${STATUS_TEXT[spot.status]}`}
        >
            <span className="spot__label">{spot.label}</span>
            <span className="spot__icon"><StatusIcon /></span>
            <span className="spot__status">{STATUS_TEXT[spot.status]}</span>
        </Link>
    );
}

function LotPage() {
    const { lotId } = useParams();
    const lot = useLot(lotId);
    const { spots, loading, error } = useLotSpots(lotId);

    const header = (
        <PageHeader backTo="/" backLabel="Все парковки">
            <h1 className="header__title">{lot?.name ?? `Парковка №${lotId}`}</h1>
            <CameraStatus lotId={lotId} />
        </PageHeader>
    );

    if (loading) return <div className="page">{header}<p role="status">Загрузка…</p></div>;
    if (error) return <div className="page">{header}<p role="alert">Ошибка: {error}</p></div>;

    const positioned = spots.length > 0 && spots.every((s) => s.posX != null && s.posY != null);
    const layout = positioned ? layoutSpots(spots) : null;
    const freeSpots = spots.filter((s) => s.status === 'FREE');

    return (
        <div className="page">
            {header}

            <div className="summary">
                <p className="summary__text">
                    <span className="summary__count">{freeSpots.length}</span> свободно из {spots.length}
                </p>
                <div className="summary__bar" aria-hidden="true">
                    <div style={{ width: `${(freeSpots.length / (spots.length || 1)) * 100}%` }} />
                </div>
            </div>

            <ul className="legend" aria-label="Обозначения">
                <li className="legend__item legend__item--free">Свободно</li>
                <li className="legend__item legend__item--occupied">Занято</li>
                <li className="legend__item legend__item--unknown">Не видно</li>
            </ul>

            <div className="card card--map">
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
                                    // left и top — центр плитки; она квадратная, а % в margin считаются от ширины схемы
                                    marginLeft: `${-layout.tileWidth / 2}%`,
                                    marginTop: `${-layout.tileWidth / 2}%`,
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

            <p className="hint">Нажмите на место, чтобы увидеть снимок парковки.</p>

            <div className="page__action">
                {freeSpots.length > 0 ? (
                    <Link
                        className="btn btn--primary btn--block"
                        to={`/lots/${lotId}/spots/${freeSpots[0].id}`}
                    >
                        Показать свободное место <ArrowIcon />
                    </Link>
                ) : (
                    <button type="button" className="btn btn--primary btn--block" disabled>
                        Свободных мест нет
                    </button>
                )}
            </div>
        </div>
    );
}

export default LotPage;
