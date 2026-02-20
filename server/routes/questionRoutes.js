const express = require('express');
const router = express.Router({ mergeParams: true });
const {
    getQuestions,
    createQuestion,
    updateQuestion,
    deleteQuestion
} = require('../controllers/questionController');

router.get('/', getQuestions);
router.post('/', createQuestion);

// These use direct question ID (not nested under quiz)
router.put('/:id', updateQuestion);
router.delete('/:id', deleteQuestion);

module.exports = router;
