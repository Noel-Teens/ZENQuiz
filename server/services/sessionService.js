const { CONSTANTS } = require('../config/constants');
const { buildLeaderboard } = require('./scoringService');

/**
 * In-memory game state manager
 * Each active session has its own game state object.
 */
const activeGames = new Map();

/**
 * Create a new game state for a session
 */
function createGameState(sessionId, quiz, questions) {
    const state = {
        sessionId,
        quiz,
        questions,
        currentQuestionIndex: -1,
        gameState: CONSTANTS.GAME_STATES.WAITING,
        players: {},          // socketId -> { name, score, answers: [] }
        questionStartTime: null,
        timer: null
    };
    activeGames.set(sessionId, state);
    return state;
}

/**
 * Get game state by session ID
 */
function getGameState(sessionId) {
    return activeGames.get(sessionId);
}

/**
 * Get game state by PIN
 */
function getGameStateByPin(pin) {
    for (const [, state] of activeGames) {
        if (state.quiz.pin === pin) return state;
    }
    return null;
}

/**
 * Add a player to a game session
 */
function addPlayer(sessionId, socketId, playerName) {
    const state = activeGames.get(sessionId);
    if (!state) return null;

    if (Object.keys(state.players).length >= CONSTANTS.MAX_PLAYERS) {
        return { error: 'Session is full' };
    }

    // Check for duplicate names
    const existingNames = Object.values(state.players).map(p => p.name.toLowerCase());
    if (existingNames.includes(playerName.toLowerCase())) {
        return { error: 'Name already taken' };
    }

    state.players[socketId] = {
        name: playerName,
        score: 0,
        answers: [],
        connected: true
    };

    return state.players[socketId];
}

/**
 * Remove a player from a game session
 */
function removePlayer(sessionId, socketId) {
    const state = activeGames.get(sessionId);
    if (!state || !state.players[socketId]) return;
    state.players[socketId].connected = false;
}

/**
 * Advance to the next question
 * @returns {{ question, questionIndex, isLast }} or null if no more questions
 */
function advanceQuestion(sessionId) {
    const state = activeGames.get(sessionId);
    if (!state) return null;

    state.currentQuestionIndex++;

    if (state.currentQuestionIndex >= state.questions.length) {
        state.gameState = CONSTANTS.GAME_STATES.ENDED;
        return null;
    }

    state.gameState = CONSTANTS.GAME_STATES.LIVE;
    state.questionStartTime = Date.now();

    const question = state.questions[state.currentQuestionIndex];

    return {
        question: {
            id: question.id,
            question_text: question.question_text,
            option_a: question.option_a,
            option_b: question.option_b,
            option_c: question.option_c,
            option_d: question.option_d,
            time_limit: question.time_limit
        },
        questionIndex: state.currentQuestionIndex,
        totalQuestions: state.questions.length,
        isLast: state.currentQuestionIndex === state.questions.length - 1
    };
}

/**
 * Record a player's answer for the current question
 */
function recordAnswer(sessionId, socketId, answer) {
    const state = activeGames.get(sessionId);
    if (!state || !state.players[socketId]) return null;
    if (state.gameState !== CONSTANTS.GAME_STATES.LIVE) return null;

    const player = state.players[socketId];
    const currentQ = state.questions[state.currentQuestionIndex];

    // Prevent duplicate answers for the same question
    if (player.answers[state.currentQuestionIndex] !== undefined) {
        return { error: 'Already answered' };
    }

    const responseTimeMs = Date.now() - state.questionStartTime;
    const timeLimitMs = (currentQ.time_limit || CONSTANTS.DEFAULT_TIME_LIMIT) * 1000;
    const isCorrect = answer.toLowerCase() === currentQ.correct_option.toLowerCase();

    const { calculateScore } = require('./scoringService');
    const points = calculateScore(isCorrect, responseTimeMs, timeLimitMs);

    player.score += points;
    player.answers[state.currentQuestionIndex] = {
        answer,
        isCorrect,
        points,
        responseTimeMs
    };

    return {
        isCorrect,
        points,
        totalScore: player.score,
        correctOption: currentQ.correct_option
    };
}

/**
 * Get the current leaderboard
 */
function getLeaderboard(sessionId) {
    const state = activeGames.get(sessionId);
    if (!state) return [];
    return buildLeaderboard(state.players);
}

/**
 * Get count of answers submitted for current question
 */
function getAnswerCount(sessionId) {
    const state = activeGames.get(sessionId);
    if (!state) return 0;
    const idx = state.currentQuestionIndex;
    return Object.values(state.players)
        .filter(p => p.connected && p.answers[idx] !== undefined)
        .length;
}

/**
 * Get count of connected players
 */
function getConnectedPlayerCount(sessionId) {
    const state = activeGames.get(sessionId);
    if (!state) return 0;
    return Object.values(state.players).filter(p => p.connected).length;
}

/**
 * End a game and clean up
 */
function endGame(sessionId) {
    const state = activeGames.get(sessionId);
    if (!state) return null;

    state.gameState = CONSTANTS.GAME_STATES.ENDED;
    if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
    }

    const leaderboard = buildLeaderboard(state.players);

    // Keep state around briefly for final results, then clean up
    setTimeout(() => {
        activeGames.delete(sessionId);
    }, 60000); // Clean up after 1 minute

    return leaderboard;
}

/**
 * Get list of player names in a session
 */
function getPlayerList(sessionId) {
    const state = activeGames.get(sessionId);
    if (!state) return [];
    return Object.values(state.players)
        .filter(p => p.connected)
        .map(p => ({ name: p.name, score: p.score }));
}

/**
 * Reconnect a player with a new socket ID, preserving their state
 */
function reconnectPlayer(sessionId, oldSocketId, newSocketId, playerName) {
    const state = activeGames.get(sessionId);
    if (!state) return null;

    // Find the player by name (old socket ID may be gone)
    let playerEntry = null;
    let oldKey = null;

    for (const [sid, player] of Object.entries(state.players)) {
        if (player.name.toLowerCase() === playerName.toLowerCase()) {
            playerEntry = player;
            oldKey = sid;
            break;
        }
    }

    if (!playerEntry) return null;

    // Move to new socket ID
    if (oldKey !== newSocketId) {
        delete state.players[oldKey];
        state.players[newSocketId] = playerEntry;
    }
    playerEntry.connected = true;

    return playerEntry;
}

/**
 * Find a player by name in a session
 */
function getPlayerByName(sessionId, playerName) {
    const state = activeGames.get(sessionId);
    if (!state) return null;

    for (const [socketId, player] of Object.entries(state.players)) {
        if (player.name.toLowerCase() === playerName.toLowerCase()) {
            return { socketId, ...player };
        }
    }
    return null;
}

/**
 * Check if all connected players have answered the current question
 */
function allPlayersAnswered(sessionId) {
    const state = activeGames.get(sessionId);
    if (!state) return false;
    const idx = state.currentQuestionIndex;
    const connected = Object.values(state.players).filter(p => p.connected);
    if (connected.length === 0) return false;
    return connected.every(p => p.answers[idx] !== undefined);
}

module.exports = {
    createGameState,
    getGameState,
    getGameStateByPin,
    addPlayer,
    removePlayer,
    advanceQuestion,
    recordAnswer,
    getLeaderboard,
    getAnswerCount,
    getConnectedPlayerCount,
    endGame,
    getPlayerList,
    reconnectPlayer,
    getPlayerByName,
    allPlayersAnswered
};
