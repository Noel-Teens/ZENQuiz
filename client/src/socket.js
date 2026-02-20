import { io } from 'socket.io-client';

/**
 * Socket.IO client instance
 * In dev mode, connects via Vite proxy
 * In production, connects to the same host that served the page
 */
const SERVER_URL = import.meta.env.DEV
    ? 'http://localhost:3000'
    : window.location.origin;

const socket = io(SERVER_URL, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000
});

// Shared event constants (mirroring server's socketEvents.js)
export const SOCKET_EVENTS = {
    JOIN_SESSION: 'join_session',
    SUBMIT_ANSWER: 'submit_answer',
    PLAYER_JOINED: 'player_joined',
    QUESTION_BROADCAST: 'question_broadcast',
    TIMER_UPDATE: 'timer_update',
    LEADERBOARD_UPDATE: 'leaderboard_update',
    SESSION_END: 'session_end',
    START_GAME: 'start_game',
    NEXT_QUESTION: 'next_question',
    ANSWER_RESULT: 'answer_result',
    PLAYER_DISCONNECTED: 'player_disconnected',
    PLAYER_RECONNECTED: 'player_reconnected',
    REJOIN_SESSION: 'rejoin_session',
    ERROR: 'error_event'
};

export default socket;
