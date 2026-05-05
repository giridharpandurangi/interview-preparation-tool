function errorHandler(err, req, res, next) {
  console.error('Error:', err.message);
  console.error(err.stack);

  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  if (err.message?.includes('Claude API')) {
    return res.status(503).json({
      error: 'AI service temporarily unavailable. Please try again.',
      details: err.message,
    });
  }

  if (err.message?.includes('JSON')) {
    return res.status(502).json({
      error: 'Failed to parse AI response. Please try again.',
    });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
}

module.exports = errorHandler;
