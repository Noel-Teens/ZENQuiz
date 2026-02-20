const db = require('../db/database');

/**
 * GET /api/quizzes/:quizId/questions
 */
function getQuestions(req, res) {
    try {
        const questions = db.prepare(
            'SELECT * FROM questions WHERE quiz_id = ? ORDER BY sort_order, id'
        ).all(req.params.quizId);
        res.json(questions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * POST /api/quizzes/:quizId/questions
 */
function createQuestion(req, res) {
    try {
        const { question_text, option_a, option_b, option_c, option_d, correct_option, time_limit } = req.body;

        if (!question_text || !option_a || !option_b || !correct_option) {
            return res.status(400).json({ error: 'question_text, option_a, option_b, and correct_option are required' });
        }

        if (!['a', 'b', 'c', 'd'].includes(correct_option.toLowerCase())) {
            return res.status(400).json({ error: 'correct_option must be a, b, c, or d' });
        }

        // Get next sort order
        const last = db.prepare(
            'SELECT MAX(sort_order) as max_order FROM questions WHERE quiz_id = ?'
        ).get(req.params.quizId);
        const sortOrder = (last?.max_order ?? -1) + 1;

        const result = db.prepare(`
      INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option, time_limit, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
            req.params.quizId, question_text, option_a, option_b,
            option_c || null, option_d || null,
            correct_option.toLowerCase(), time_limit || 20, sortOrder
        );

        const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(question);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * PUT /api/questions/:id
 */
function updateQuestion(req, res) {
    try {
        const { question_text, option_a, option_b, option_c, option_d, correct_option, time_limit } = req.body;

        const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Question not found' });

        const result = db.prepare(`
      UPDATE questions SET
        question_text = COALESCE(?, question_text),
        option_a = COALESCE(?, option_a),
        option_b = COALESCE(?, option_b),
        option_c = COALESCE(?, option_c),
        option_d = COALESCE(?, option_d),
        correct_option = COALESCE(?, correct_option),
        time_limit = COALESCE(?, time_limit)
      WHERE id = ?
    `).run(
            question_text, option_a, option_b, option_c, option_d,
            correct_option?.toLowerCase(), time_limit, req.params.id
        );

        const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(req.params.id);
        res.json(question);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * DELETE /api/questions/:id
 */
function deleteQuestion(req, res) {
    try {
        const result = db.prepare('DELETE FROM questions WHERE id = ?').run(req.params.id);
        if (result.changes === 0) return res.status(404).json({ error: 'Question not found' });
        res.json({ message: 'Question deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

module.exports = { getQuestions, createQuestion, updateQuestion, deleteQuestion };
