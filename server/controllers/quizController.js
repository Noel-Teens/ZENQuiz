const db = require('../db/database');

/**
 * GET /api/quizzes
 */
function getAllQuizzes(req, res) {
    try {
        const quizzes = db.prepare(`
      SELECT q.*, COUNT(qu.id) as question_count
      FROM quizzes q
      LEFT JOIN questions qu ON qu.quiz_id = q.id
      GROUP BY q.id
      ORDER BY q.created_at DESC
    `).all();
        res.json(quizzes);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * GET /api/quizzes/:id
 */
function getQuizById(req, res) {
    try {
        const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(req.params.id);
        if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

        const questions = db.prepare(
            'SELECT * FROM questions WHERE quiz_id = ? ORDER BY sort_order, id'
        ).all(req.params.id);

        res.json({ ...quiz, questions });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * POST /api/quizzes
 */
function createQuiz(req, res) {
    try {
        const { title } = req.body;
        if (!title || !title.trim()) {
            return res.status(400).json({ error: 'Title is required' });
        }

        const result = db.prepare('INSERT INTO quizzes (title) VALUES (?)').run(title.trim());
        const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json(quiz);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * PUT /api/quizzes/:id
 */
function updateQuiz(req, res) {
    try {
        const { title } = req.body;
        if (!title || !title.trim()) {
            return res.status(400).json({ error: 'Title is required' });
        }

        const result = db.prepare(
            "UPDATE quizzes SET title = ?, updated_at = datetime('now') WHERE id = ?"
        ).run(title.trim(), req.params.id);

        if (result.changes === 0) return res.status(404).json({ error: 'Quiz not found' });

        const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(req.params.id);
        res.json(quiz);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * DELETE /api/quizzes/:id
 */
function deleteQuiz(req, res) {
    try {
        const result = db.prepare('DELETE FROM quizzes WHERE id = ?').run(req.params.id);
        if (result.changes === 0) return res.status(404).json({ error: 'Quiz not found' });
        res.json({ message: 'Quiz deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

/**
 * POST /api/quizzes/:id/duplicate
 */
function duplicateQuiz(req, res) {
    try {
        const original = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(req.params.id);
        if (!original) return res.status(404).json({ error: 'Quiz not found' });

        const duplicateTitle = `${original.title} (Copy)`;

        const insertQuiz = db.prepare('INSERT INTO quizzes (title) VALUES (?)');
        const insertQuestion = db.prepare(`
      INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option, time_limit, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        const transaction = db.transaction(() => {
            const result = insertQuiz.run(duplicateTitle);
            const newQuizId = result.lastInsertRowid;

            const questions = db.prepare(
                'SELECT * FROM questions WHERE quiz_id = ? ORDER BY sort_order, id'
            ).all(req.params.id);

            for (const q of questions) {
                insertQuestion.run(
                    newQuizId, q.question_text, q.option_a, q.option_b,
                    q.option_c, q.option_d, q.correct_option, q.time_limit, q.sort_order
                );
            }

            return newQuizId;
        });

        const newQuizId = transaction();
        const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(newQuizId);
        res.status(201).json(quiz);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

module.exports = {
    getAllQuizzes,
    getQuizById,
    createQuiz,
    updateQuiz,
    deleteQuiz,
    duplicateQuiz
};
