export function groupByCategory(items) {
  const groups = {};
  for (const item of items) {
    if (!groups[item.category]) groups[item.category] = [];
    groups[item.category].push(item);
  }
  return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
}

/** What is still to buy, one thing a line, for copying or emailing. */
export function listText(items, extras) {
  return [
    ...items.filter((i) => !i.checked).map((i) => `${i.name}: ${formatAmount(i.quantity, i.unit)}`),
    ...extras.filter((e) => !e.checked).map((e) => e.name),
  ].join('\n');
}

const FRACTIONS = [
  [0, ''],
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
  [1, ''],
];
const PLURALS = {
  cup: 'cups', can: 'cans', head: 'heads', bunch: 'bunches', scoop: 'scoops', package: 'packages', pack: 'packs', bag: 'bags', box: 'boxes',
  bottle: 'bottles', carton: 'cartons', jar: 'jars', tub: 'tubs', container: 'containers', stick: 'sticks', loaf: 'loaves', slice: 'slices',
  pint: 'pints', quart: 'quarts', gallon: 'gallons',
};

/** 1.5 + "cup" -> "1½ cups"; "each" is dropped because the count says it all. */
export function formatAmount(quantity, unit) {
  let whole = Math.floor(quantity);
  const rest = quantity - whole;
  const [value, glyph] = FRACTIONS.reduce((best, f) => (Math.abs(f[0] - rest) < Math.abs(best[0] - rest) ? f : best));
  let number;
  if (Math.abs(value - rest) > 0.04 || (whole === 0 && value === 0)) {
    number = String(Math.round(quantity * 100) / 100);
  } else {
    if (value === 1) whole += 1;
    number = `${whole || ''}${glyph}`;
  }
  if (unit === 'each') return number;
  return `${number} ${quantity > 1 ? PLURALS[unit] ?? unit : unit}`;
}
