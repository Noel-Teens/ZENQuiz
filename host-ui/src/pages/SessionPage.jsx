import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API_BASE } from '../App';
import socket, { SOCKET_EVENTS } from '../socket';
import PlayerList from '../components/PlayerList';
import TimerControl from '../components/TimerControl';

export default function SessionPage() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const [session, setSession] = useState(null);
    const [serverInfo, setServerInfo] = useState({ lanIP: '...', port: 3000 });
    const [players, setPlayers] = useState([]);
    const [gameStarted, setGameStarted] = useState(false);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [totalTime, setTotalTime] = useState(20);
    const [leaderboard, setLeaderboard] = useState([]);
    const [answerCount, setAnswerCount] = useState(0);
    const [playerCount, setPlayerCount] = useState(0);
    const [gameEnded, setGameEnded] = useState(false);
    const [timeExpired, setTimeExpired] = useState(false);
    const listenersSetup = useRef(false);

    useEffect(() => {
        fetchSession();
        fetchServerInfo();

        if (!socket.connected) {
            socket.connect();
        }

        // Join the session room as host (to receive player_joined, etc.)
        const joinRoom = () => {
            socket.emit(SOCKET_EVENTS.HOST_JOIN_SESSION, { sessionId: parseInt(sessionId) }, (response) => {
                if (response?.success) {
                    setPlayers(response.players || []);
                    setPlayerCount(response.playerCount || 0);
                    console.log('[Host] Joined session room, players:', response.playerCount);
                } else {
                    console.error('[Host] Failed to join session room:', response?.error);
                }
            });
        };

        if (socket.connected) {
            joinRoom();
        } else {
            socket.once('connect', joinRoom);
        }

        if (!listenersSetup.current) {
            setupListeners();
            listenersSetup.current = true;
        }

        return () => {
            socket.off(SOCKET_EVENTS.PLAYER_JOINED);
            socket.off(SOCKET_EVENTS.PLAYER_DISCONNECTED);
            socket.off(SOCKET_EVENTS.QUESTION_BROADCAST);
            socket.off(SOCKET_EVENTS.TIMER_UPDATE);
            socket.off(SOCKET_EVENTS.LEADERBOARD_UPDATE);
            socket.off(SOCKET_EVENTS.SESSION_END);
            socket.off('connect', joinRoom);
            listenersSetup.current = false;
        };
    }, []);

    const fetchSession = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/sessions/${sessionId}`);
            const data = await res.json();
            setSession(data);
        } catch (err) {
            console.error('Failed to fetch session');
        }
    };

    const fetchServerInfo = async () => {
        if (window.electronAPI) {
            const info = await window.electronAPI.getServerInfo();
            setServerInfo(info);
        } else {
            try {
                const res = await fetch(`${API_BASE}/api/health`);
                const data = await res.json();
                setServerInfo({ lanIP: data.lanIP, port: data.port });
            } catch (e) {
                console.error('Failed to get server info');
            }
        }
    };

    const setupListeners = () => {
        socket.on(SOCKET_EVENTS.PLAYER_JOINED, (data) => {
            setPlayers(data.players);
            setPlayerCount(data.playerCount);
        });

        socket.on(SOCKET_EVENTS.PLAYER_DISCONNECTED, (data) => {
            setPlayers(data.players);
            setPlayerCount(data.playerCount);
        });

        socket.on(SOCKET_EVENTS.QUESTION_BROADCAST, (data) => {
            setCurrentQuestion(data);
            setTimeRemaining(data.question.time_limit);
            setTotalTime(data.question.time_limit);
            setAnswerCount(0);
            setTimeExpired(false);
        });

        socket.on(SOCKET_EVENTS.TIMER_UPDATE, ({ timeRemaining: t }) => {
            setTimeRemaining(t);
        });

        socket.on(SOCKET_EVENTS.LEADERBOARD_UPDATE, (data) => {
            setLeaderboard(data.leaderboard);
            setAnswerCount(data.answerCount);
            setPlayerCount(data.playerCount);
            if (data.timeExpired) setTimeExpired(true);
        });

        socket.on(SOCKET_EVENTS.SESSION_END, (data) => {
            setLeaderboard(data.leaderboard);
            setGameEnded(true);
        });
    };

    const handleStartGame = () => {
        socket.emit(SOCKET_EVENTS.START_GAME, { sessionId: parseInt(sessionId) }, (response) => {
            if (response?.error) {
                alert(response.error);
                return;
            }
            setGameStarted(true);
        });
    };

    const handleNextQuestion = () => {
        setTimeExpired(false);
        socket.emit(SOCKET_EVENTS.NEXT_QUESTION, { sessionId: parseInt(sessionId) }, (response) => {
            if (response?.error) {
                alert(response.error);
                return;
            }
            if (response?.ended) {
                setGameEnded(true);
                setLeaderboard(response.leaderboard);
            }
        });
    };

    const handleEndSession = async () => {
        if (!confirm('End this session?')) return;
        try {
            await fetch(`${API_BASE}/api/sessions/${sessionId}/end`, { method: 'PUT' });
            sessionStorage.setItem(`leaderboard_${sessionId}`, JSON.stringify(leaderboard));
            navigate(`/leaderboard/${sessionId}`);
        } catch (err) {
            alert('Failed to end session');
        }
    };

    const handleViewLeaderboard = () => {
        sessionStorage.setItem(`leaderboard_${sessionId}`, JSON.stringify(leaderboard));
        navigate(`/leaderboard/${sessionId}`);
    };

    if (!session) {
        return (
            <div className="page loading-state">
                <div className="spinner"></div>
                <p>Loading session...</p>
            </div>
        );
    }

    return (
        <div className="page session-page">
            {/* Header */}
            <header className="session-header">
                <button className="btn btn-ghost btn-icon" onClick={() => navigate('/')}>
                    ← Back
                </button>
                <h1 className="session-title">{session.quiz_title}</h1>
                <button className="btn btn-danger btn-sm" onClick={handleEndSession}>
                    End Session
                </button>
            </header>

            {/* Game PIN Display */}
            {!gameStarted && (
                <div className="pin-display-section">
                    <div className="pin-card">
                        <div className="pin-label">Game PIN</div>
                        <div className="pin-value">{session.pin}</div>
                        <div className="pin-url">
                            Join at: <strong>http://{serverInfo.lanIP}:{serverInfo.port}</strong>
                        </div>
                    </div>

                    <PlayerList players={players} />

                    <div className="start-section">
                        <button
                            className="btn btn-success btn-xl"
                            onClick={handleStartGame}
                            disabled={players.length === 0}
                        >
                            🚀 Start Game ({players.length} Player{players.length !== 1 ? 's' : ''})
                        </button>
                    </div>
                </div>
            )}

            {/* Live Game View */}
            {gameStarted && !gameEnded && currentQuestion && (
                <div className="live-game-section">
                    <div className="game-status-bar">
                        <div className="question-indicator">
                            Q{currentQuestion.questionIndex + 1} / {currentQuestion.totalQuestions}
                        </div>
                        <TimerControl timeRemaining={timeRemaining} totalTime={totalTime} />
                        <div className="answer-counter">
                            {answerCount} / {playerCount} answered
                        </div>
                    </div>

                    <div className="current-question-display">
                        <h2 className="display-question-text">{currentQuestion.question.question_text}</h2>
                        <div className="display-options">
                            {['a', 'b', 'c', 'd'].map(key => {
                                const val = currentQuestion.question[`option_${key}`];
                                if (!val) return null;
                                return (
                                    <div key={key} className={`display-option display-option-${key}`}>
                                        <span className="display-option-label">{key.toUpperCase()}</span>
                                        <span className="display-option-text">{val}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Leaderboard Preview */}
                    {leaderboard.length > 0 && (
                        <div className="live-leaderboard">
                            <h3 className="live-lb-title">Live Standings</h3>
                            {leaderboard.slice(0, 5).map((entry, i) => (
                                <div key={i} className="live-lb-row">
                                    <span className="live-lb-rank">#{entry.rank}</span>
                                    <span className="live-lb-name">{entry.name}</span>
                                    <span className="live-lb-score">{entry.score}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Next Question Button */}
                    <div className="game-controls">
                        {timeExpired && (
                            <button className="btn btn-primary btn-lg" onClick={handleNextQuestion}>
                                {currentQuestion.isLast ? '🏁 Show Final Results' : '➡️ Next Question'}
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Game Ended */}
            {gameEnded && (
                <div className="game-ended-section">
                    <div className="ended-icon">🎉</div>
                    <h2 className="ended-title">Game Over!</h2>
                    <button className="btn btn-primary btn-lg" onClick={handleViewLeaderboard}>
                        🏆 View Full Leaderboard
                    </button>
                </div>
            )}
        </div>
    );
}
