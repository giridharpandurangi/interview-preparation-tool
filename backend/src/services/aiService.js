const claudeService = require('./claudeService');
const geminiService = require('./geminiService');

function getService(provider) {
  if (provider === 'claude') return claudeService;
  if (provider === 'gemini') return geminiService;
  // Default to gemini (user has no Claude API balance)
  return geminiService;
}

async function generateQuestions(params) {
  const service = getService(params.provider);
  return service.generateQuestions(params);
}

async function evaluateAnswer(params) {
  const service = getService(params.provider);
  return service.evaluateAnswer(params);
}

module.exports = { generateQuestions, evaluateAnswer };
