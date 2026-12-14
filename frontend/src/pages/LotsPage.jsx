import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getLots } from '../api';

function LotsPage() {
    const [lots, setLots] = useState([]);

    useEffect(() => {
        getLots()
            .then((data) => {
                setLots(data);
            })
            .catch((error) => {
                console.error('Не удалось загрузить парковки:', error);
            });
    }, []);

    return (
        <div>
            <h1>Список парковок</h1>
            <ul>
                {lots.map((lot) => (
                    <li key={lot.id}>
                        <Link to={`/lots/${lot.id}`}>{lot.name}</Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default LotsPage;
