const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { generateAndSaveQuestions, getQuestionsBySession } = require('../controllers/questionController');

const router = express.Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }
  next();
}

router.post(
  '/generate',
  [
    body('session_id').isInt({ min: 1 }).withMessage('Valid session ID is required'),
    body('job_title').trim().notEmpty().withMessage('Job title is required').isLength({ max: 255 }),
    body('experience_level')
      .isIn(['Junior', 'Mid', 'Senior'])
      .withMessage('Experience level must be Junior, Mid, or Senior'),
    body('skills').optional().trim().isLength({ max: 1000 }),
    body('provider').optional().isIn(['claude', 'gemini']).withMessage('Provider must be claude or gemini'),
  ],
  validate,
  generateAndSaveQuestions
);

router.get(
  '/session/:sessionId',
  [param('sessionId').isInt({ min: 1 }).withMessage('Invalid session ID')],
  validate,
  getQuestionsBySession
);

module.exports = router;
