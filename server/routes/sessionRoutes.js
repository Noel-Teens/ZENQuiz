const express = require('express');
const router = express.Router();
const {
    createSession,
    getSession,
    endSession
} = require('../controllers/sessionController');

router.post('/', createSession);
router.get('/:id', getSession);
router.put('/:id/end', endSession);

module.exports = router;
