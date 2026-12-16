function q(type, label, opts = {}) {
  return {
    type,
    label,
    description: opts.description ?? '',
    options: opts.options ?? [],
    required: opts.required ?? false,
    ...(opts.answerKey !== undefined && { answerKey: opts.answerKey, points: opts.points ?? 1 }),
  };
}

const mc = (label, options, answerKey) => q('multiple_choice', label, { options, answerKey, required: true });
const boxes = (label, options) => q('checkboxes', label, { options });
const studentName = q('short_text', 'Your name', { required: true });

function template(category, id, name, blurb, questions) {
  return { category, id, name, blurb, title: name, description: '', questions };
}

function test(id, name, blurb, questions) {
  return { ...template('Tests', id, name, blurb, [studentName, ...questions]), isTest: true };
}

const blank = (type, label, count) => Array.from({ length: count }, (_, i) => q(type, `${label} ${i + 1}`));
const trueFalse = (count) =>
  Array.from({ length: count }, (_, i) => q('multiple_choice', `True or false statement ${i + 1}`, { options: ['True', 'False'] }));
const choices = (count) =>
  Array.from({ length: count }, (_, i) =>
    q('multiple_choice', `Multiple choice question ${i + 1}`, { options: ['Choice A', 'Choice B', 'Choice C', 'Choice D'] })
  );
const fullLayout = () => [
  ...choices(5),
  ...trueFalse(3),
  ...blank('short_text', 'Vocabulary word', 3),
  ...blank('long_text', 'Short answer question', 2),
  ...blank('long_text', 'Critical thinking question', 1),
  template('Blank sections', 'blank-short', 'Short answer', 'Three blank written questions.', blank('long_text', 'Short answer question', 3)),
  template('Blank sections', 'blank-critical', 'Critical thinking', 'One blank deeper question.', blank('long_text', 'Critical thinking question', 1)),
  template('Blank sections', 'blank-vocab', 'Vocabulary', 'Five blank words to define.', blank('short_text', 'Vocabulary word', 5)),
  template('Blank sections', 'blank-tf', 'True or false', 'Three blank statements.', trueFalse(3)),
  template('Blank sections', 'blank-full', 'Full worksheet', 'All five parts: 14 blank questions.', fullLayout()),
  test('full-test', 'Full test layout', '14 blank questions in five parts.', fullLayout()),
];

export const FORM_TEMPLATES = [
  {
    id: 'customer-feedback',
    category: 'Surveys',
    name: 'Customer feedback',
    blurb: 'Rating, NPS, and an open-ended question.',
    title: 'Customer Feedback',
    description: 'Help us improve — this takes about a minute.',
    questions: [
      q('rating', 'How would you rate your overall experience?', { required: true }),
      q('scale', 'How likely are you to recommend us to a friend or colleague?', { required: true }),
      q('multiple_choice', 'How did you hear about us?', {
        options: ['Search engine', 'Social media', 'Friend or colleague', 'Advertisement', 'Other'],
      }),
      q('long_text', "What's one thing we could do better?"),
    ],
  },
  {
    id: 'event-rsvp',
    category: 'Forms',
    name: 'Event RSVP',
    blurb: 'Attendance, guest count, and dietary notes.',
    title: 'Event RSVP',
    description: 'Let us know if you can make it.',
    questions: [
      q('short_text', 'Full name', { required: true }),
      q('email', 'Email address', { required: true }),
      q('multiple_choice', 'Will you be attending?', {
        options: ["Yes, I'll be there", "No, I can't make it", 'Maybe'],
        required: true,
      }),
      q('number', 'How many guests will you bring?'),
      q('long_text', 'Any dietary restrictions or notes?'),
    ],
  },
  {
    id: 'contact-form',
    category: 'Forms',
    name: 'Contact form',
    blurb: 'Name, email, subject, and message.',
    title: 'Contact Us',
    description: "Send us a message and we'll get back to you.",
    questions: [
      q('short_text', 'Name', { required: true }),
      q('email', 'Email', { required: true }),
      q('short_text', 'Subject', { required: true }),
      q('long_text', 'Message', { required: true }),
    ],
  },
  {
    id: 'employee-pulse',
    category: 'Surveys',
    name: 'Employee pulse check',
    blurb: 'A quick weekly team check-in.',
    title: 'Weekly Pulse Check',
    description: 'A quick, anonymous check-in — takes under a minute.',
    questions: [
      q('scale', 'How satisfied are you with your work this week?', { required: true }),
      q('rating', 'How manageable was your workload?', { required: true }),
      q('multiple_choice', 'Do you feel supported by your team?', {
        options: ['Yes', 'Somewhat', 'No'],
        required: true,
      }),
      q('long_text', "Anything you'd like to share with your manager?"),
    ],
  },
  template('Multiple choice', 'quick-poll', 'Quick poll', 'One question, pick one answer.', [
    mc('Which option do you prefer?', ['Option A', 'Option B', 'Option C', 'Option D']),
  ]),
  template('Multiple choice', 'this-or-that', 'This or that', 'Three fast either-or picks.', [
    mc('Morning or night?', ['Morning', 'Night']),
    mc('Summer or winter?', ['Summer', 'Winter']),
    mc('Books or movies?', ['Books', 'Movies']),
  ]),
  template('Multiple choice', 'select-all', 'Select all that apply', 'Pick as many answers as you like.', [
    boxes('Which days work for you?', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']),
  ]),
  template('Surveys', 'course-feedback', 'Class feedback', 'What students think of a class.', [
    q('rating', 'How would you rate this class?', { required: true }),
    mc('How is the pace?', ['Too slow', 'About right', 'Too fast']),
    q('long_text', 'What would make it better?'),
  ]),
  template('Surveys', 'product-research', 'Product research', 'How people use a product.', [
    mc('How often do you use it?', ['Daily', 'Weekly', 'Monthly', 'Rarely']),
    boxes('Which features matter most?', ['Price', 'Quality', 'Design', 'Speed']),
    q('long_text', 'What is missing?'),
  ]),
  template('Forms', 'sign-up', 'Sign-up sheet', 'Collect names for a club or activity.', [
    q('short_text', 'Full name', { required: true }),
    q('email', 'Email address', { required: true }),
    mc('Which session?', ['Morning', 'Afternoon']),
  ]),
  template('Forms', 'order-form', 'Order form', 'Item, quantity, and pickup date.', [
    q('short_text', 'Name', { required: true }),
    q('dropdown', 'Item', { options: ['Item 1', 'Item 2', 'Item 3'], required: true }),
    q('number', 'Quantity', { required: true }),
    q('date', 'Pickup date'),
  ]),
  test('mc-quiz', 'Multiple choice quiz', 'A starter quiz you can rewrite.', [
    mc('Which planet is closest to the Sun?', ['Venus', 'Mercury', 'Earth', 'Mars'], 'Mercury'),
    mc('How many sides does a hexagon have?', ['5', '6', '7', '8'], '6'),
  ]),
  test('true-false', 'True or false', 'Two-choice questions.', [
    mc('Water boils at 100°C at sea level.', ['True', 'False'], 'True'),
    mc('A triangle can have two right angles.', ['True', 'False'], 'False'),
  ]),
  test('math-check', 'Math check', 'Number answers, graded automatically.', [
    q('number', 'What is 7 × 8?', { answerKey: '56', required: true }),
    q('number', 'Solve for x: 2x + 3 = 11', { answerKey: '4', required: true }),
  ]),
  test('vocab', 'Vocabulary quiz', 'Typed one-word answers.', [
    q('short_text', 'What is the opposite of "ancient"?', { answerKey: 'modern|new', required: true }),
    q('short_text', 'Give a synonym for "happy".', { answerKey: 'glad|joyful|cheerful', required: true }),
  ]),
];

export const TEMPLATE_CATEGORIES = ['Blank sections', 'Multiple choice', 'Surveys', 'Forms', 'Tests'];
