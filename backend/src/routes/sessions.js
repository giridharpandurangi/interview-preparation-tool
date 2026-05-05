const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { createSession, getSessions, getSessionById, completeSession } = require('../controllers/sessionController');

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
    body('job_title').trim().notEmpty().withMessage('Job title is required').isLength({ max: 255 }),
    body('experience_level')
      .isIn(['Junior', 'Mid', 'Senior'])
      .withMessage('Experience level must be Junior, Mid, or Senior'),
    body('skills').optional().trim().isLength({ max: 1000 }),
  ],
  validate,
  createSession
);

router.get('/', getSessions);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid session ID')],
  validate,
  getSessionById
);

router.put(
  '/:id/complete',
  [param('id').isInt({ min: 1 }).withMessage('Invalid session ID')],
  validate,
  completeSession
);

module.exports = router;
