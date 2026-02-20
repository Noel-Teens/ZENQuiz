/**
 * Centralized Server Configuration
 */
const CONSTANTS = {
    // Server
    SERVER_PORT: 3000,
    SERVER_HOST: '0.0.0.0',

    // Game
    MAX_PLAYERS: 30,
    PIN_LENGTH: 6,
    DEFAULT_TIME_LIMIT: 20, // seconds

    // Scoring
    BASE_SCORE: 1000,
    MIN_SCORE: 100,

    // Game States
    GAME_STATES: {
        WAITING: 'WAITING',
        LIVE: 'LIVE',
        SHOWING_RESULTS: 'SHOWING_RESULTS',
        ENDED: 'ENDED'
    }
};

module.exports = { CONSTANTS };
