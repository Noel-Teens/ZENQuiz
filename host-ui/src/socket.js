import { io } from 'socket.io-client';

const SERVER_URL = 'http://localhost:3000';

const socket = io(SERVER_URL, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000
});

export const SOCKET_EVENTS = {
    JOIN_SESSION: 'join_session',
    SUBMIT_ANSWER: 'submit_answer',
    PLAYER_JOINED: 'player_joined',
    QUESTION_BROADCAST: 'question_broadcast',
    TIMER_UPDATE: 'timer_update',
    LEADERBOARD_UPDATE: 'leaderboard_update',
    SESSION_END: 'session_end',
    HOST_JOIN_SESSION: 'host_join_session',
    START_GAME: 'start_game',
    NEXT_QUESTION: 'next_question',
    ANSWER_RESULT: 'answer_result',
    PLAYER_DISCONNECTED: 'player_disconnected',
    PLAYER_RECONNECTED: 'player_reconnected',
    ERROR: 'error_event'
};

export default socket;
