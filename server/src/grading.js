// Auto-grading for tests. A question counts toward the score only if the teacher set an answer key.
export const GRADABLE_TYPES = new Set(['multiple_choice', 'dropdown', 'checkboxes', 'short_text', 'number']);

const clean = (v) => String(v).trim().replace(/\s+/g, ' ').toLowerCase();

export function hasKey(q) {
  if (!GRADABLE_TYPES.has(q.type)) return false;
  const key = q.answerKey;
  if (q.type === 'checkboxes') return Array.isArray(key) && key.length > 0 && key.every((k) => q.options.includes(k));
  if (typeof key !== 'string' || key.trim() === '') return false;
  if (q.type === 'multiple_choice' || q.type === 'dropdown') return q.options.includes(key);
  if (q.type === 'number') return !Number.isNaN(Number(key));
  return true;
}

function isCorrect(q, answer) {
  if (answer === undefined || answer === null || answer === '') return false;
  if (q.type === 'checkboxes') {
    const picked = new Set(answer);
    return picked.size === q.answerKey.length && q.answerKey.every((k) => picked.has(k));
  }
  if (q.type === 'number') return Number(answer) === Number(q.answerKey);
  if (q.type === 'short_text') return q.answerKey.split('|').some((k) => clean(k) !== '' && clean(k) === clean(answer));
  return answer === q.answerKey;
}

export function gradeSubmission(questions, answers) {
  let score = 0;
  let maxScore = 0;
  for (const q of questions.filter(hasKey)) {
    maxScore += q.points;
    if (isCorrect(q, answers[q.id])) score += q.points;
  }
  return { score, maxScore };
}
