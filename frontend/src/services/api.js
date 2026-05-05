import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.error ||
      err.response?.data?.message ||
      err.message ||
      'Something went wrong';
    return Promise.reject(new Error(message));
  }
);

// Sessions
export const createSession = (data) =>
  api.post('/sessions', data).then((r) => r.data);

export const getSessions = () =>
  api.get('/sessions').then((r) => r.data);

export const getSessionById = (id) =>
  api.get(`/sessions/${id}`).then((r) => r.data);

export const completeSession = (id) =>
  api.put(`/sessions/${id}/complete`).then((r) => r.data);

// Questions
export const generateQuestions = (data) =>
  api.post('/questions/generate', data).then((r) => r.data); // { questions: [...] }

export const getQuestionsBySession = (sessionId) =>
  api.get(`/questions/session/${sessionId}`).then((r) => r.data);

// Answers
export const submitAnswer = (data) =>
  api.post('/answers', data).then((r) => r.data); // { score, feedback_good, feedback_missing, ideal_answer }

// Stats
export const getStats = () =>
  api.get('/stats').then((r) => r.data);

export const getScoreHistory = () =>
  api.get('/stats/history').then((r) => r.data);

export const getTopics = () =>
  api.get('/stats/topics').then((r) => r.data);

export default api;
