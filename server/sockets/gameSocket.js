const { SOCKET_EVENTS } = require('../../shared/socketEvents');
const { CONSTANTS } = require('../config/constants');
const db = require('../db/database');
const sessionService = require('../services/sessionService');

// Delay (ms) to show leaderboard between questions
const LEADERBOARD_DELAY = 4000;

/**
 * Initialize Socket.IO event handlers
 * @param {import('socket.io').Server} io
 */
function initializeSocket(io) {
    io.on('connection', (socket) => {
        console.log(`[Socket] Client connected: ${socket.id}`);

        let currentSessionId = null;

        /**
         * Player joins a session with name and PIN
         */
        socket.on(SOCKET_EVENTS.JOIN_SESSION, ({ pin, playerName }, callback) => {
            try {
                if (!pin || !playerName || !playerName.trim()) {
                    return callback?.({ error: 'Name and PIN are required' });
                }

                // Find session by PIN
                const session = db.prepare(
                    'SELECT * FROM sessions WHERE pin = ? AND ended_at IS NULL'
                ).get(pin);

                if (!session) {
                    return callback?.({ error: 'Invalid PIN or session has ended' });
                }

                // Get or create game state
                let gameState = sessionService.getGameState(session.id);
                if (!gameState) {
                    const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(session.quiz_id);
                    const questions = db.prepare(
                        'SELECT * FROM questions WHERE quiz_id = ? ORDER BY sort_order, id'
                    ).all(session.quiz_id);

                    gameState = sessionService.createGameState(session.id, {
                        ...quiz,
                        pin: session.pin
                    }, questions);
                }

                // Check if game already started
                if (gameState.gameState !== CONSTANTS.GAME_STATES.WAITING) {
                    return callback?.({ error: 'Game has already started' });
                }

                // Add player
                const result = sessionService.addPlayer(session.id, socket.id, playerName.trim());
                if (result?.error) {
                    return callback?.({ error: result.error });
                }

                currentSessionId = session.id;
                socket.join(`session:${session.id}`);

                // Notify all in session (host + players)
                io.to(`session:${session.id}`).emit(SOCKET_EVENTS.PLAYER_JOINED, {
                    players: sessionService.getPlayerList(session.id),
                    playerCount: sessionService.getConnectedPlayerCount(session.id)
                });

                callback?.({
                    success: true,
                    sessionId: session.id,
                    quizTitle: gameState.quiz.title
                });

                console.log(`[Socket] ${playerName} joined session ${session.id}`);
            } catch (err) {
                console.error('[Socket] Join error:', err);
                callback?.({ error: 'Failed to join session' });
            }
        });

        /**
         * Player rejoins after a page reload
         */
        socket.on(SOCKET_EVENTS.REJOIN_SESSION, ({ sessionId, playerName }, callback) => {
            try {
                if (!sessionId || !playerName) {
                    return callback?.({ error: 'Session ID and player name are required' });
                }

                const gameState = sessionService.getGameState(sessionId);
                if (!gameState) {
                    return callback?.({ error: 'Session no longer active' });
                }

                // Reconnect player (maps old socket ID to new one)
                const player = sessionService.reconnectPlayer(sessionId, null, socket.id, playerName);
                if (!player) {
                    return callback?.({ error: 'Player not found in session' });
                }

                currentSessionId = sessionId;
                socket.join(`session:${sessionId}`);

                // Determine current state to send back
                const currentState = gameState.gameState;
                const responseData = {
                    success: true,
                    gameState: currentState,
                    quizTitle: gameState.quiz.title,
                    score: player.score
                };

                // If game is live, send current question info
                if (currentState === CONSTANTS.GAME_STATES.LIVE && gameState.currentQuestionIndex >= 0) {
                    const q = gameState.questions[gameState.currentQuestionIndex];
                    const hasAnswered = player.answers[gameState.currentQuestionIndex] !== undefined;
                    responseData.currentQuestion = {
                        question: {
                            id: q.id,
                            question_text: q.question_text,
                            option_a: q.option_a,
                            option_b: q.option_b,
                            option_c: q.option_c,
                            option_d: q.option_d,
                            time_limit: q.time_limit
                        },
                        questionIndex: gameState.currentQuestionIndex,
                        totalQuestions: gameState.questions.length,
                        isLast: gameState.currentQuestionIndex === gameState.questions.length - 1
                    };
                    responseData.hasAnswered = hasAnswered;
                    if (hasAnswered) {
                        responseData.answerResult = player.answers[gameState.currentQuestionIndex];
                    }
                }

                // If game ended, send leaderboard
                if (currentState === CONSTANTS.GAME_STATES.ENDED) {
                    responseData.leaderboard = sessionService.getLeaderboard(sessionId);
                }

                // Notify room of reconnection
                io.to(`session:${sessionId}`).emit(SOCKET_EVENTS.PLAYER_RECONNECTED, {
                    playerName,
                    players: sessionService.getPlayerList(sessionId),
                    playerCount: sessionService.getConnectedPlayerCount(sessionId)
                });

                callback?.(responseData);
                console.log(`[Socket] ${playerName} reconnected to session ${sessionId}`);
            } catch (err) {
                console.error('[Socket] Rejoin error:', err);
                callback?.({ error: 'Failed to rejoin session' });
            }
        });

        /**
         * Host joins session room (to receive broadcasts without being a player)
         */
        socket.on(SOCKET_EVENTS.HOST_JOIN_SESSION, ({ sessionId }, callback) => {
            try {
                let gameState = sessionService.getGameState(sessionId);
                if (!gameState) {
                    const session = db.prepare('SELECT * FROM sessions WHERE id = ? AND ended_at IS NULL').get(sessionId);
                    if (!session) {
                        return callback?.({ error: 'Session not found' });
                    }
                    const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(session.quiz_id);
                    const questions = db.prepare(
                        'SELECT * FROM questions WHERE quiz_id = ? ORDER BY sort_order, id'
                    ).all(session.quiz_id);

                    gameState = sessionService.createGameState(session.id, {
                        ...quiz,
                        pin: session.pin
                    }, questions);
                }

                socket.join(`session:${sessionId}`);
                console.log(`[Socket] Host joined session room: ${sessionId}`);

                callback?.({
                    success: true,
                    players: sessionService.getPlayerList(sessionId),
                    playerCount: sessionService.getConnectedPlayerCount(sessionId)
                });
            } catch (err) {
                console.error('[Socket] Host join error:', err);
                callback?.({ error: 'Failed to join session' });
            }
        });

        /**
         * Host starts the game
         */
        socket.on(SOCKET_EVENTS.START_GAME, ({ sessionId }, callback) => {
            try {
                const gameState = sessionService.getGameState(sessionId);
                if (!gameState) return callback?.({ error: 'Session not found' });

                if (Object.keys(gameState.players).length === 0) {
                    return callback?.({ error: 'No players have joined' });
                }

                // Advance to first question
                const questionData = sessionService.advanceQuestion(sessionId);
                if (!questionData) return callback?.({ error: 'No questions available' });

                // Broadcast question to all
                io.to(`session:${sessionId}`).emit(SOCKET_EVENTS.QUESTION_BROADCAST, questionData);

                // Start countdown timer
                startTimer(io, sessionId, questionData.question.time_limit);

                callback?.({ success: true });
                console.log(`[Socket] Game started for session ${sessionId}`);
            } catch (err) {
                console.error('[Socket] Start game error:', err);
                callback?.({ error: 'Failed to start game' });
            }
        });

        /**
         * Host manually advances to next question (backup control)
         */
        socket.on(SOCKET_EVENTS.NEXT_QUESTION, ({ sessionId }, callback) => {
            try {
                const gameState = sessionService.getGameState(sessionId);
                if (!gameState) return callback?.({ error: 'Session not found' });

                // Clear any existing timers
                clearTimers(gameState);

                autoAdvance(io, sessionId, callback);
            } catch (err) {
                console.error('[Socket] Next question error:', err);
                callback?.({ error: 'Failed to advance question' });
            }
        });

        /**
         * Player submits an answer
         */
        socket.on(SOCKET_EVENTS.SUBMIT_ANSWER, ({ sessionId, answer }, callback) => {
            try {
                const sid = sessionId || currentSessionId;
                if (!sid) return callback?.({ error: 'Not in a session' });

                const result = sessionService.recordAnswer(sid, socket.id, answer);
                if (!result) return callback?.({ error: 'Cannot submit answer right now' });
                if (result.error) return callback?.({ error: result.error });

                // Send result back to the player
                socket.emit(SOCKET_EVENTS.ANSWER_RESULT, result);

                // Update leaderboard for everyone
                const leaderboard = sessionService.getLeaderboard(sid);
                const answerCount = sessionService.getAnswerCount(sid);
                const playerCount = sessionService.getConnectedPlayerCount(sid);

                io.to(`session:${sid}`).emit(SOCKET_EVENTS.LEADERBOARD_UPDATE, {
                    leaderboard,
                    answerCount,
                    playerCount
                });

                // Check if ALL players have answered → auto-advance
                if (sessionService.allPlayersAnswered(sid)) {
                    console.log(`[Socket] All players answered in session ${sid}, auto-advancing...`);
                    const gameState = sessionService.getGameState(sid);
                    if (gameState) {
                        clearTimers(gameState);

                        // Show leaderboard briefly, then advance
                        io.to(`session:${sid}`).emit(SOCKET_EVENTS.LEADERBOARD_UPDATE, {
                            leaderboard,
                            answerCount,
                            playerCount,
                            timeExpired: true
                        });

                        gameState.autoAdvanceTimer = setTimeout(() => {
                            autoAdvance(io, sid);
                        }, LEADERBOARD_DELAY);
                    }
                }

                callback?.({ success: true, ...result });
            } catch (err) {
                console.error('[Socket] Submit answer error:', err);
                callback?.({ error: 'Failed to submit answer' });
            }
        });

        /**
         * Handle disconnection
         */
        socket.on('disconnect', () => {
            if (currentSessionId) {
                sessionService.removePlayer(currentSessionId, socket.id);

                io.to(`session:${currentSessionId}`).emit(SOCKET_EVENTS.PLAYER_DISCONNECTED, {
                    players: sessionService.getPlayerList(currentSessionId),
                    playerCount: sessionService.getConnectedPlayerCount(currentSessionId)
                });

                console.log(`[Socket] Client disconnected: ${socket.id} from session ${currentSessionId}`);
            }
        });
    });
}

/**
 * Auto-advance to the next question, or end the game
 */
function autoAdvance(io, sessionId, callback) {
    const questionData = sessionService.advanceQuestion(sessionId);

    if (!questionData) {
        // No more questions — end game
        const leaderboard = sessionService.endGame(sessionId);
        io.to(`session:${sessionId}`).emit(SOCKET_EVENTS.SESSION_END, { leaderboard });
        db.prepare(
            "UPDATE sessions SET ended_at = datetime('now') WHERE id = ?"
        ).run(sessionId);
        callback?.({ success: true, ended: true, leaderboard });
        return;
    }

    // Broadcast next question
    io.to(`session:${sessionId}`).emit(SOCKET_EVENTS.QUESTION_BROADCAST, questionData);

    // Start countdown timer
    startTimer(io, sessionId, questionData.question.time_limit);

    callback?.({ success: true });
}

/**
 * Clear all timers for a game state
 */
function clearTimers(gameState) {
    if (gameState.timer) {
        clearInterval(gameState.timer);
        gameState.timer = null;
    }
    if (gameState.autoAdvanceTimer) {
        clearTimeout(gameState.autoAdvanceTimer);
        gameState.autoAdvanceTimer = null;
    }
}

/**
 * Start a countdown timer for a question
 */
function startTimer(io, sessionId, timeLimitSec) {
    const gameState = sessionService.getGameState(sessionId);
    if (!gameState) return;

    let timeRemaining = timeLimitSec;

    clearTimers(gameState);

    gameState.timer = setInterval(() => {
        timeRemaining--;

        io.to(`session:${sessionId}`).emit(SOCKET_EVENTS.TIMER_UPDATE, {
            timeRemaining,
            totalTime: timeLimitSec
        });

        if (timeRemaining <= 0) {
            clearInterval(gameState.timer);
            gameState.timer = null;

            // Broadcast leaderboard with timeExpired flag
            const leaderboard = sessionService.getLeaderboard(sessionId);
            io.to(`session:${sessionId}`).emit(SOCKET_EVENTS.LEADERBOARD_UPDATE, {
                leaderboard,
                answerCount: sessionService.getAnswerCount(sessionId),
                playerCount: sessionService.getConnectedPlayerCount(sessionId),
                timeExpired: true
            });

            // Auto-advance after leaderboard delay
            gameState.autoAdvanceTimer = setTimeout(() => {
                console.log(`[Socket] Timer expired, auto-advancing session ${sessionId}`);
                autoAdvance(io, sessionId);
            }, LEADERBOARD_DELAY);
        }
    }, 1000);
}

module.exports = { initializeSocket };
