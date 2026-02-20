import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage';
import QuizBuilderPage from './pages/QuizBuilderPage';
import SessionPage from './pages/SessionPage';
import LeaderboardPage from './pages/LeaderboardPage';

const API_BASE = 'http://localhost:3000';

export { API_BASE };

export default function App() {
    return (
        <HashRouter>
            <div className="host-app">
                <Routes>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/quiz/:id" element={<QuizBuilderPage />} />
                    <Route path="/session/:sessionId" element={<SessionPage />} />
                    <Route path="/leaderboard/:sessionId" element={<LeaderboardPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </div>
        </HashRouter>
    );
}
