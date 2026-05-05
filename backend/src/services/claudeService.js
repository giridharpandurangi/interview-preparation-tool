const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const MODEL = 'claude-sonnet-4-20250514';

async function generateQuestions({ jobTitle, experienceLevel, skills }) {
  const skillsText = skills ? `Focus on these skills: ${skills}.` : '';

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: `You are an expert technical interviewer with years of experience conducting interviews for technology companies.
Generate realistic, challenging interview questions tailored to the role and experience level.
Always respond with valid JSON only, no markdown or explanation.`,
    messages: [
      {
        role: 'user',
        content: `Generate exactly 10 interview questions for a ${experienceLevel} ${jobTitle} position.
${skillsText}

Requirements:
- 6 technical questions (question_type: "technical")
- 4 behavioral questions (question_type: "behavioral")
- Questions should be appropriate for ${experienceLevel} level
- Technical questions should test real-world problem solving
- Behavioral questions should use STAR format scenarios

Return ONLY a JSON array with this exact structure:
[
  {
    "question_text": "the full question text",
    "question_type": "technical" or "behavioral",
    "order_number": 1
  }
]

Number them 1-10, mixing technical and behavioral throughout.`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude');

  const jsonText = content.text.trim();
  const cleanJson = jsonText.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();

  const questions = JSON.parse(cleanJson);
  if (!Array.isArray(questions) || questions.length !== 10) {
    throw new Error('Invalid questions format from Claude');
  }

  return questions;
}

async function evaluateAnswer({ question, answer, jobTitle, experienceLevel }) {
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: `You are an expert interview coach who evaluates candidate answers objectively and constructively.
Provide specific, actionable feedback. Always respond with valid JSON only, no markdown or explanation.`,
    messages: [
      {
        role: 'user',
        content: `Evaluate this interview answer for a ${experienceLevel} ${jobTitle} position.

Question: ${question}

Candidate's Answer: ${answer || '[No answer provided]'}

Provide a thorough evaluation. Return ONLY a JSON object with this exact structure:
{
  "score": <integer 1-10>,
  "feedback_good": "<specific strengths of the answer, or 'No answer was provided' if blank>",
  "feedback_missing": "<specific gaps, missing concepts, or improvements needed>",
  "ideal_answer": "<a comprehensive model answer that demonstrates excellent understanding>"
}

Scoring guide:
- 1-3: Poor (missing key concepts, incorrect information)
- 4-5: Below average (some understanding but significant gaps)
- 6-7: Average (covers basics but lacks depth)
- 8-9: Good (thorough, well-structured, demonstrates expertise)
- 10: Excellent (exceptional answer, beyond expectations)`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') throw new Error('Unexpected response type from Claude');

  const jsonText = content.text.trim();
  const cleanJson = jsonText.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();

  const feedback = JSON.parse(cleanJson);
  if (!feedback.score || !feedback.feedback_good || !feedback.feedback_missing || !feedback.ideal_answer) {
    throw new Error('Invalid feedback format from Claude');
  }

  return feedback;
}

module.exports = { generateQuestions, evaluateAnswer };
