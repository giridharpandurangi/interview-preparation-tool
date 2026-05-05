const express = require('express');
const { body, validationResult } = require('express-validator');
const { submitAnswer } = require('../controllers/answerController');

const router = express.Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }
  next();
}

router.post(
  '/',
  [
    body('question_id').isInt({ min: 1 }).withMessage('Valid question ID is required'),
    body('answer_text').optional().trim().isLength({ max: 10000 }),
    body('job_title').trim().notEmpty().withMessage('Job title is required').isLength({ max: 255 }),
    body('experience_level')
      .isIn(['Junior', 'Mid', 'Senior'])
      .withMessage('Experience level must be Junior, Mid, or Senior'),
    body('provider').optional().isIn(['claude', 'gemini']).withMessage('Provider must be claude or gemini'),
  ],
  validate,
  submitAnswer
);

module.exports = router;
