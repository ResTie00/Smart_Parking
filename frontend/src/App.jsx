import {useState, useEffect} from "react";

function App() {
    const [lots, setLots] = useState([])

    useEffect(() =>{
        fetch('/api/v1/lots')
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`Error HTTP: ${response.status}`)
                }
                return response.json()
            })
            .then((data) => {
                setLots(data);
            })
            .catch((error) => {
                console.error('could not load lots', error);
            });
    }, []);
    return (
        <div>
            <h1>Список парковок</h1>
            <ul>
                {lots.map((lot) => (
                    <li key={lot.id}>{lot.name}</li>
                ))}
            </ul>
        </div>
    )
}

export default App;