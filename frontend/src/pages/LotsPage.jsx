import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { getLots } from '../api';

const REFRESH_MS = 10_000;
const BISHKEK = [42.8746, 74.6122];

function pinIcon(free) {
    return L.divIcon({
        className: '',   // убрать белый квадрат Leaflet по умолчанию
        html: `<div class="pin ${free > 0 ? 'pin--free' : 'pin--full'}">${free}</div>`,
        iconSize: [44, 44],
        iconAnchor: [22, 22],   // центр круга — в точке парковки
    });
}

// Один раз подгоняет карту, чтобы были видны все парковки. При обновлениях карту не двигает
function FitLots({ lots }) {
    const map = useMap();
    const fitted = useRef(false);

    useEffect(() => {
        if (fitted.current || lots.length === 0) return;
        fitted.current = true;
        map.fitBounds(
            lots.map((lot) => [lot.latitude, lot.longitude]),
            { padding: [40, 40], maxZoom: 14 }
        );
    }, [map, lots]);

    return null;
}

function LotsPage() {
    const [lots, setLots] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        let ignore = false;

        // При ошибке остаются прошлые данные, следующая попытка — через REFRESH_MS
        function loadLots() {
            getLots()
                .then((data) => {
                    if (!ignore) setLots(data);
                })
                .catch((error) => {
                    console.error('Не удалось загрузить парковки:', error);
                });
        }

        loadLots();
        const id = setInterval(loadLots, REFRESH_MS);

        return () => {
            ignore = true;
            clearInterval(id);
        };
    }, []);

    return (
        <div className="page page--map">
            <MapContainer center={BISHKEK} zoom={13} className="map">
                <TileLayer
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    maxZoom={19}
                />
                <FitLots lots={lots} />
                {lots.map((lot) => (
                    <Marker
                        key={lot.id}
                        position={[lot.latitude, lot.longitude]}
                        icon={pinIcon(lot.freeSpots)}
                        title={`${lot.name}: свободно ${lot.freeSpots} из ${lot.totalSpots}`}
                        eventHandlers={{ click: () => navigate(`/lots/${lot.id}`) }}
                    />
                ))}
            </MapContainer>
            <div className="sheet">
                <h1 className="sheet__title">Парковки рядом</h1>
                <ul className="lots">
                    {lots.map((lot) => (
                        <li key={lot.id}>
                            <Link
                                to={`/lots/${lot.id}`}
                                className={`lot ${lot.freeSpots > 0 ? '' : 'lot--full'}`}
                                aria-label={`${lot.name}: свободно ${lot.freeSpots} из ${lot.totalSpots}`}
                            >
                                <span className="lot__icon">P</span>
                                <span className="lot__body">
                                    <span className="lot__name">{lot.name}</span>
                                    <span className="lot__bar">
                                        <span style={{ width: `${(lot.freeSpots / (lot.totalSpots || 1)) * 100}%` }} />
                                    </span>
                                </span>
                                <span className="lot__count">{lot.freeSpots} из {lot.totalSpots}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

export default LotsPage;
