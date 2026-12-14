import { Routes, Route } from 'react-router-dom';
import LotsPage from './pages/LotsPage';
import LotPage from './pages/LotPage';

function App() {
    return (
        <Routes>
            <Route path="/" element={<LotsPage />} />
            <Route path="/lots/:lotId" element={<LotPage />} />
        </Routes>
    );
}

export default App;
