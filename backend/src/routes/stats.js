const express = require('express');
const { getOverallStats, getScoreHistory, getTopics } = require('../controllers/statsController');

const router = express.Router();

router.get('/', getOverallStats);
router.get('/history', getScoreHistory);
router.get('/topics', getTopics);

module.exports = router;
