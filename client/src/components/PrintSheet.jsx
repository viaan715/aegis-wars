import { createPortal } from 'react-dom';
import { CHOICE_TYPES } from '../lib/questionTypes.js';
import './PrintSheet.css';

function answerText(q) {
  const key = Array.isArray(q.answerKey) ? q.answerKey.join(', ') : q.answerKey;
  return key ? String(key).split('|').join(' or ') : 'Not auto-graded';
}

function Blank({ question }) {
  if (CHOICE_TYPES.has(question.type)) {
    return (
      <ul className="print-options">
        {question.options.map((opt, i) => (
          <li key={i}>
            <span className={question.type === 'checkboxes' ? 'print-box' : 'print-box print-circle'} />
            {opt}
          </li>
        ))}
      </ul>
    );
  }
  if (question.type === 'rating') return <p>1&emsp;2&emsp;3&emsp;4&emsp;5</p>;
  if (question.type === 'scale') return <p>0&emsp;1&emsp;2&emsp;3&emsp;4&emsp;5&emsp;6&emsp;7&emsp;8&emsp;9&emsp;10</p>;
  const lines = question.type === 'long_text' ? 5 : 1;
  return Array.from({ length: lines }, (_, i) => <div key={i} className="print-line" />);
}

export default function PrintSheet({ form, questions, showKey }) {
  return createPortal(
    <div className="print-sheet">
      <h1>
        {form.title}
        {showKey && ' (Answer Key)'}
      </h1>
      {form.description && <p>{form.description}</p>}
      <ol>
        {questions.map((q) => (
          <li key={q.id} className="print-question">
            <p className="print-label">{q.label}</p>
            {q.description && <p>{q.description}</p>}
            {showKey ? <p>Answer: {answerText(q)}</p> : <Blank question={q} />}
          </li>
        ))}
      </ol>
    </div>,
    document.body
  );
}
