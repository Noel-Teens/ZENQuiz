const { CONSTANTS } = require('../config/constants');

/**
 * Calculate score for a single answer
 * Points are awarded based on correctness and response speed.
 * Faster correct answers earn more points.
 *
 * @param {boolean} isCorrect - whether the answer is correct
 * @param {number} responseTimeMs - time taken to answer in milliseconds
 * @param {number} timeLimitMs - total time allowed in milliseconds
 * @returns {number} score (0 if incorrect)
 */
function calculateScore(isCorrect, responseTimeMs, timeLimitMs) {
    if (!isCorrect) return 0;

    // Clamp response time
    const clampedTime = Math.max(0, Math.min(responseTimeMs, timeLimitMs));

    // Linear interpolation: faster = more points
    // Score ranges from BASE_SCORE (instant) to MIN_SCORE (at time limit)
    const timeRatio = 1 - (clampedTime / timeLimitMs);
    const score = Math.round(
        CONSTANTS.MIN_SCORE + (CONSTANTS.BASE_SCORE - CONSTANTS.MIN_SCORE) * timeRatio
    );

    return score;
}

/**
 * Build a sorted leaderboard from player scores
 * @param {Object} players - map of socketId -> { name, score, answers }
 * @returns {Array} sorted array of { name, score, rank }
 */
function buildLeaderboard(players) {
    const entries = Object.values(players)
        .map(p => ({ name: p.name, score: p.score }))
        .sort((a, b) => b.score - a.score);

    return entries.map((entry, index) => ({
        ...entry,
        rank: index + 1
    }));
}

module.exports = { calculateScore, buildLeaderboard };
