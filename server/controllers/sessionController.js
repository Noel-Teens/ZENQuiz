const db = require('../db/database');
const { generateUniquePin } = require('../services/pinService');

/**
 * POST /api/sessions
 */
function createSession(req, res) {
    try {
        const { quiz_id } = req.body;
        if (!quiz_id) return res.status(400).json({ error: 'quiz_id is required' });

        const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(quiz_id);
        if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

        const questions = db.prepare(
            'SELECT * FROM questions WHERE quiz_id = ? ORDER BY sort_order, id'
        ).all(quiz_id);

        if (questions.length === 0) {
            return res.status(400).json({ error: 'Quiz has no questions' });
        }

        // Generate unique PIN (check against active sessions)
        const isActivePin = (pin) => {
            const session = db.prepare(
                'SELECT id FROM sessions WHERE pin = ? AND ended_at IS NULL'
            ).get(pin);
            return !!session;
        };

        const pin = generateUniquePin(isActivePin);

        const result = db.prepare(
            'INSERT INTO sessions (quiz_id, pin) VALUES (?, ?)'
        ).run(quiz_id, pin);

        const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(result.lastInsertRowid);

        res.status(201).json({
            ...session,
            quiz_title: quiz.title,
            question_count: questions.length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * GET /api/sessions/:id
 */
function getSession(req, res) {
    try {
        const session = db.prepare(`
      SELECT s.*, q.title as quiz_title
      FROM sessions s
      JOIN quizzes q ON q.id = s.quiz_id
      WHERE s.id = ?
    `).get(req.params.id);

        if (!session) return res.status(404).json({ error: 'Session not found' });
        res.json(session);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * PUT /api/sessions/:id/end
 */
function endSession(req, res) {
    try {
        const result = db.prepare(
            "UPDATE sessions SET ended_at = datetime('now') WHERE id = ? AND ended_at IS NULL"
        ).run(req.params.id);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Session not found or already ended' });
        }

        const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id);
        res.json(session);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

module.exports = { createSession, getSession, endSession };
