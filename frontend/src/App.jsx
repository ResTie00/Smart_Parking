import { Routes, Route } from 'react-router-dom';
import LotsPage from './pages/LotsPage';
import LotPage from './pages/LotPage';
import SpotPage from './pages/SpotPage';

function App() {
    return (
        <Routes>
            <Route path="/" element={<LotsPage />} />
            <Route path="/lots/:lotId" element={<LotPage />} />
            <Route path="/lots/:lotId/spots/:spotId" element={<SpotPage />} />
        </Routes>
    );
}

export default App;
