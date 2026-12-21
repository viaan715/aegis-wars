export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** weekStartDate is a plain YYYY-MM-DD; read it as a local date so it never shifts a day. */
export function dayDate(weekStartDate, dayIndex) {
  const date = new Date(`${weekStartDate}T00:00:00`);
  date.setDate(date.getDate() + dayIndex);
  return date;
}

export function shortDate(date) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function weekRange(weekStartDate) {
  return `${shortDate(dayDate(weekStartDate, 0))} to ${shortDate(dayDate(weekStartDate, 6))}`;
}

/** Today's position in that week, or 0 when the week isn't the current one. */
export function todayIndex(weekStartDate) {
  const today = new Date().toDateString();
  const index = DAYS.findIndex((_, i) => dayDate(weekStartDate, i).toDateString() === today);
  return Math.max(0, index);
}
