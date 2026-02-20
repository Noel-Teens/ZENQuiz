import { useState, useEffect } from 'react';
import JoinPage from './pages/JoinPage';
import WaitingRoom from './pages/WaitingRoom';
import QuestionPage from './pages/QuestionPage';
import ResultsPage from './pages/ResultsPage';
import socket, { SOCKET_EVENTS } from './socket';

// Game screens
const SCREENS = {
    JOIN: 'JOIN',
    WAITING: 'WAITING',
    QUESTION: 'QUESTION',
    ANSWER_RESULT: 'ANSWER_RESULT',
    RESULTS: 'RESULTS'
};

// Session persistence keys
const STORAGE_KEY = 'zenquiz_session';

function saveSession(data) {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
}
function loadSession() {
    try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)); } catch (e) { return null; }
}
function clearSession() {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
}

export default function App() {
    const [screen, setScreen] = useState(SCREENS.JOIN);
    const [playerName, setPlayerName] = useState('');
    const [sessionId, setSessionId] = useState(null);
    const [quizTitle, setQuizTitle] = useState('');
    const [questionData, setQuestionData] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [totalTime, setTotalTime] = useState(20);
    const [answerResult, setAnswerResult] = useState(null);
    const [leaderboard, setLeaderboard] = useState([]);
    const [hasAnswered, setHasAnswered] = useState(false);
    const [finalLeaderboard, setFinalLeaderboard] = useState([]);
    const [reconnecting, setReconnecting] = useState(false);

    // On mount, check for existing session and rejoin
    useEffect(() => {
        const saved = loadSession();
        if (saved && saved.sessionId && saved.playerName) {
            setReconnecting(true);
            setPlayerName(saved.playerName);
            setSessionId(saved.sessionId);
            setQuizTitle(saved.quizTitle || '');

            if (!socket.connected) {
                socket.connect();
            }

            const attemptRejoin = () => {
                socket.emit(SOCKET_EVENTS.REJOIN_SESSION, {
                    sessionId: saved.sessionId,
                    playerName: saved.playerName
                }, (response) => {
                    setReconnecting(false);
                    if (response?.error) {
                        console.log('Rejoin failed:', response.error);
                        clearSession();
                        setScreen(SCREENS.JOIN);
                        return;
                    }

                    // Restore state based on game state
                    setQuizTitle(response.quizTitle || saved.quizTitle || '');
                    setupListeners();

                    if (response.gameState === 'waiting') {
                        setScreen(SCREENS.WAITING);
                    } else if (response.gameState === 'live') {
                        if (response.currentQuestion) {
                            setQuestionData(response.currentQuestion);
                            setTotalTime(response.currentQuestion.question.time_limit);
                        }
                        if (response.hasAnswered) {
                            setHasAnswered(true);
                            setAnswerResult(response.answerResult || null);
                            setScreen(SCREENS.ANSWER_RESULT);
                        } else {
                            setScreen(SCREENS.QUESTION);
                        }
                    } else if (response.gameState === 'ended') {
                        setFinalLeaderboard(response.leaderboard || []);
                        setScreen(SCREENS.RESULTS);
                    }
                });
            };

            if (socket.connected) {
                attemptRejoin();
            } else {
                socket.once('connect', attemptRejoin);
            }
        }
    }, []);

    // Connect and set up listeners
    const handleJoin = (name, pin) => {
        setPlayerName(name);

        if (!socket.connected) {
            socket.connect();
        }

        socket.emit(SOCKET_EVENTS.JOIN_SESSION, { pin, playerName: name }, (response) => {
            if (response.error) {
                alert(response.error);
                return;
            }
            setSessionId(response.sessionId);
            setQuizTitle(response.quizTitle);
            setScreen(SCREENS.WAITING);
            setupListeners();

            // Save session for reconnection
            saveSession({
                sessionId: response.sessionId,
                playerName: name,
                quizTitle: response.quizTitle
            });
        });
    };

    const setupListeners = () => {
        // Remove old listeners first to avoid duplicates
        socket.off(SOCKET_EVENTS.QUESTION_BROADCAST);
        socket.off(SOCKET_EVENTS.TIMER_UPDATE);
        socket.off(SOCKET_EVENTS.ANSWER_RESULT);
        socket.off(SOCKET_EVENTS.LEADERBOARD_UPDATE);
        socket.off(SOCKET_EVENTS.SESSION_END);

        // Incoming question
        socket.on(SOCKET_EVENTS.QUESTION_BROADCAST, (data) => {
            setQuestionData(data);
            setTimeRemaining(data.question.time_limit);
            setTotalTime(data.question.time_limit);
            setHasAnswered(false);
            setAnswerResult(null);
            setScreen(SCREENS.QUESTION);
        });

        // Timer tick
        socket.on(SOCKET_EVENTS.TIMER_UPDATE, ({ timeRemaining: t }) => {
            setTimeRemaining(t);
        });

        // Answer result (personal feedback)
        socket.on(SOCKET_EVENTS.ANSWER_RESULT, (result) => {
            setAnswerResult(result);
            setScreen(SCREENS.ANSWER_RESULT);
        });

        // Leaderboard update
        socket.on(SOCKET_EVENTS.LEADERBOARD_UPDATE, ({ leaderboard: lb }) => {
            setLeaderboard(lb);
        });

        // Game ended
        socket.on(SOCKET_EVENTS.SESSION_END, ({ leaderboard: lb }) => {
            setFinalLeaderboard(lb);
            setScreen(SCREENS.RESULTS);
            clearSession();
            socket.disconnect();
        });
    };

    const handleSubmitAnswer = (answer) => {
        if (hasAnswered) return;
        setHasAnswered(true);
        socket.emit(SOCKET_EVENTS.SUBMIT_ANSWER, {
            sessionId,
            answer
        }, (response) => {
            if (response?.error) {
                console.error('Answer error:', response.error);
            }
        });
    };

    const handlePlayAgain = () => {
        setScreen(SCREENS.JOIN);
        setPlayerName('');
        setSessionId(null);
        setQuestionData(null);
        setAnswerResult(null);
        setLeaderboard([]);
        setFinalLeaderboard([]);
        setHasAnswered(false);
        clearSession();
    };

    // Show reconnecting state
    if (reconnecting) {
        return (
            <div className="app">
                <div className="app-container">
                    <div className="waiting-room">
                        <div className="dots-loader">
                            <span></span><span></span><span></span>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>
                            Reconnecting...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="app">
            <div className="app-container">
                {screen === SCREENS.JOIN && (
                    <JoinPage onJoin={handleJoin} />
                )}
                {screen === SCREENS.WAITING && (
                    <WaitingRoom
                        playerName={playerName}
                        quizTitle={quizTitle}
                    />
                )}
                {screen === SCREENS.QUESTION && (
                    <QuestionPage
                        question={questionData}
                        timeRemaining={timeRemaining}
                        totalTime={totalTime}
                        onAnswer={handleSubmitAnswer}
                        hasAnswered={hasAnswered}
                    />
                )}
                {screen === SCREENS.ANSWER_RESULT && (
                    <QuestionPage
                        question={questionData}
                        timeRemaining={timeRemaining}
                        totalTime={totalTime}
                        onAnswer={handleSubmitAnswer}
                        hasAnswered={true}
                        answerResult={answerResult}
                    />
                )}
                {screen === SCREENS.RESULTS && (
                    <ResultsPage
                        playerName={playerName}
                        leaderboard={finalLeaderboard}
                        onPlayAgain={handlePlayAgain}
                    />
                )}
            </div>
        </div>
    );
}
