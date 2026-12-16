import { useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { api, ApiError } from '../lib/api.js';
import { CREDIT_COSTS } from '../lib/credits.js';
import { CHOICE_TYPES, questionMeta } from '../lib/questionTypes.js';
import './QuestionEditorCard.css';

export default function QuestionEditorCard({
  question,
  isTest,
  index,
  total,
  onChange,
  onRemove,
  onMove,
  onDuplicate,
  dragHandleProps,
}) {
  const { token, refreshUser } = useAuth();
  const meta = questionMeta(question.type);
  const isChoice = CHOICE_TYPES.has(question.type);
  const [improving, setImproving] = useState(false);
  const [improveError, setImproveError] = useState('');

  function update(patch) {
    onChange({ ...question, ...patch });
  }

  async function handleImprove() {
    if (!question.label.trim() || improving) return;
    setImproving(true);
    setImproveError('');
    try {
      const result = await api.improveQuestionWithAi(token, question);
      update({ label: result.label, description: result.description });
      await refreshUser();
    } catch (err) {
      setImproveError(err instanceof ApiError ? err.message : 'Could not improve this question');
    } finally {
      setImproving(false);
    }
  }

  function updateOption(i, value) {
    const options = [...question.options];
    const old = options[i];
    options[i] = value;
    const key = question.answerKey;
    const answerKey = Array.isArray(key) ? key.map((k) => (k === old ? value : k)) : key === old ? value : key;
    update({ options, answerKey });
  }

  function addOption() {
    update({ options: [...question.options, `Option ${question.options.length + 1}`] });
  }

  function removeOption(i) {
    update({ options: question.options.filter((_, idx) => idx !== i) });
  }

  return (
    <div className="card question-card" {...dragHandleProps}>
      <div className="question-card-top">
        <span className="tag-mono question-type-tag">{meta?.tag ?? question.type}</span>
        <span className="question-card-index tag-mono">
          {index + 1} / {total}
        </span>
        <div className="question-card-move">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up">
            ↑
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label="Move down"
          >
            ↓
          </button>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={handleImprove}
          disabled={improving || !question.label.trim()}
          title={`Costs ${CREDIT_COSTS.improveQuestion} credit`}
        >
          {improving ? 'Improving…' : 'Improve with AI'}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDuplicate}>
          Duplicate
        </button>
        <button type="button" className="btn btn-ghost btn-sm question-card-remove" onClick={onRemove}>
          Remove
        </button>
      </div>

      <input
        className="input question-label-input"
        placeholder="Type your question"
        value={question.label}
        onChange={(e) => update({ label: e.target.value })}
      />
      {improveError && <p className="error-text question-improve-error">{improveError}</p>}
      <input
        className="input question-desc-input"
        placeholder="Description (optional)"
        value={question.description}
        onChange={(e) => update({ description: e.target.value })}
      />

      {isChoice && (
        <div className="option-list">
          {question.options.map((opt, i) => (
            <div key={i} className="option-row">
              <input className="input" value={opt} onChange={(e) => updateOption(i, e.target.value)} />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => removeOption(i)}
                disabled={question.options.length <= 1}
                aria-label="Remove option"
              >
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={addOption}>
            + Add option
          </button>
        </div>
      )}

      {question.type === 'rating' && <p className="hint-text">Respondents pick a rating from 1 to 5.</p>}
      {question.type === 'scale' && <p className="hint-text">Respondents pick a number from 0 to 10.</p>}
      {question.type === 'file_upload' && <p className="hint-text">Respondents attach one file, up to 10MB.</p>}

      {isTest && <AnswerKey question={question} update={update} />}

      <label className="required-toggle">
        <input type="checkbox" checked={question.required} onChange={(e) => update({ required: e.target.checked })} />
        Required
      </label>
    </div>
  );
}

const GRADABLE = new Set(['multiple_choice', 'dropdown', 'checkboxes', 'short_text', 'number']);

function AnswerKey({ question, update }) {
  if (!GRADABLE.has(question.type)) return <p className="hint-text">This question type isn’t auto-graded.</p>;
  const key = question.answerKey ?? '';
  const picked = Array.isArray(key) ? key : [];

  return (
    <div className="field">
      <label>Correct answer (leave empty if not graded)</label>
      {question.type === 'checkboxes' ? (
        question.options.map((opt, i) => (
          <label key={i} className="required-toggle">
            <input
              type="checkbox"
              checked={picked.includes(opt)}
              onChange={(e) => update({ answerKey: e.target.checked ? [...picked, opt] : picked.filter((k) => k !== opt) })}
            />
            {opt}
          </label>
        ))
      ) : question.type === 'multiple_choice' || question.type === 'dropdown' ? (
        <select className="input" value={key} onChange={(e) => update({ answerKey: e.target.value })}>
          <option value="">Not graded</option>
          {question.options.map((opt, i) => (
            <option key={i} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : (
        <input
          className="input"
          type={question.type === 'number' ? 'number' : 'text'}
          value={key}
          onChange={(e) => update({ answerKey: e.target.value })}
          placeholder={question.type === 'number' ? '42' : 'Separate accepted answers with |'}
        />
      )}
      <label>Points</label>
      <input
        className="input"
        type="number"
        min="1"
        max="100"
        value={question.points ?? 1}
        onChange={(e) => update({ points: Math.min(100, Math.max(1, Math.round(Number(e.target.value)) || 1)) })}
      />
    </div>
  );
}
