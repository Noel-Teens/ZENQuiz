import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function LeaderboardPage() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const [isFullscreen, setIsFullscreen] = useState(false);

    // The leaderboard data comes from sessionService on the server.
    // For the host, we read it from the session state passed via navigation or refetch.
    // We'll use the socket leaderboard stored in sessionStorage for simplicity.
    const [leaderboard, setLeaderboard] = useState([]);

    useEffect(() => {
        // Try to get leaderboard from sessionStorage (set by SessionPage before navigating)
        const stored = sessionStorage.getItem(`leaderboard_${sessionId}`);
        if (stored) {
            setLeaderboard(JSON.parse(stored));
        }
    }, [sessionId]);

    const toggleFullscreen = async () => {
        if (window.electronAPI) {
            const fs = await window.electronAPI.toggleFullscreen();
            setIsFullscreen(fs);
        } else {
            // Browser fallscreen API
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
                setIsFullscreen(true);
            } else {
                document.exitFullscreen();
                setIsFullscreen(false);
            }
        }
    };

    const getMedalEmoji = (rank) => {
        if (rank === 1) return '🥇';
        if (rank === 2) return '🥈';
        if (rank === 3) return '🥉';
        return '';
    };

    return (
        <div className="page leaderboard-page">
            <header className="lb-page-header">
                <button className="btn btn-ghost btn-icon" onClick={() => navigate('/')}>
                    ← Dashboard
                </button>
                <h1 className="lb-page-title">🏆 Final Results</h1>
                <button className="btn btn-ghost btn-icon" onClick={toggleFullscreen}>
                    {isFullscreen ? '⬜' : '⛶'} Fullscreen
                </button>
            </header>

            <div className="lb-podium">
                {/* Top 3 Podium */}
                {leaderboard.length >= 3 && (
                    <div className="podium-row">
                        <div className="podium-item podium-2">
                            <div className="podium-medal">🥈</div>
                            <div className="podium-name">{leaderboard[1]?.name}</div>
                            <div className="podium-score">{leaderboard[1]?.score.toLocaleString()}</div>
                            <div className="podium-bar bar-2"></div>
                        </div>
                        <div className="podium-item podium-1">
                            <div className="podium-crown">👑</div>
                            <div className="podium-medal">🥇</div>
                            <div className="podium-name">{leaderboard[0]?.name}</div>
                            <div className="podium-score">{leaderboard[0]?.score.toLocaleString()}</div>
                            <div className="podium-bar bar-1"></div>
                        </div>
                        <div className="podium-item podium-3">
                            <div className="podium-medal">🥉</div>
                            <div className="podium-name">{leaderboard[2]?.name}</div>
                            <div className="podium-score">{leaderboard[2]?.score.toLocaleString()}</div>
                            <div className="podium-bar bar-3"></div>
                        </div>
                    </div>
                )}
            </div>

            {/* Full Rankings */}
            <div className="lb-full-list">
                {leaderboard.map((entry, i) => (
                    <div
                        key={i}
                        className={`lb-full-row ${entry.rank <= 3 ? 'top-three' : ''}`}
                        style={{ animationDelay: `${i * 0.08}s` }}
                    >
                        <div className="lb-full-rank">
                            {getMedalEmoji(entry.rank) || `#${entry.rank}`}
                        </div>
                        <div className="lb-full-name">{entry.name}</div>
                        <div className="lb-full-score">{entry.score.toLocaleString()} pts</div>
                    </div>
                ))}

                {leaderboard.length === 0 && (
                    <div className="empty-state">
                        <p>No results available</p>
                    </div>
                )}
            </div>

            <div className="lb-footer">
                <button className="btn btn-primary btn-lg" onClick={() => navigate('/')}>
                    Back to Dashboard
                </button>
            </div>
        </div>
    );
}
