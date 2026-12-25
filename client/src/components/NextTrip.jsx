import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';
import EmailNow from './EmailNow.jsx';
import RemindMe from './RemindMe.jsx';

const EMAIL_HOUR = 8;
const pad = (n) => String(n).padStart(2, '0');
const morningOf = (date) => new Date(`${date}T${pad(EMAIL_HOUR)}:00:00`);
/** When to remind people, or null if that morning has passed. */
const reminderFor = (date) => (date && morningOf(date) > new Date() ? morningOf(date).toISOString() : null);
const isoToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function NextTrip({ trip, count, text, onChange }) {
  const today = isoToday();
  const upcoming = trip.shopOn && trip.shopOn >= today ? trip.shopOn : '';
  const [date, setDate] = useState(upcoming);
  const [wantsEmail, setWantsEmail] = useState(upcoming ? trip.wantsEmail : trip.emailAvailable);
  const [error, setError] = useState('');

  // Someone else in the kitchen may have picked the date.
  useEffect(() => setDate(upcoming), [upcoming]);

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await api.setTrip(date, wantsEmail && trip.emailAvailable ? morningOf(date).toISOString() : null, reminderFor(date));
      onChange(data.trip);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleClear() {
    setError('');
    try {
      await api.clearTrip();
      setDate('');
      onChange({ ...trip, shopOn: null, wantsEmail: false, emailed: false });
    } catch (err) {
      setError(err.message);
    }
  }

  const savedDay =
    upcoming && new Date(`${upcoming}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <section className="panel p-5 print:hidden sm:p-7">
      <h2 className="text-2xl font-bold">{upcoming ? `Shopping on ${savedDay}` : 'When are you shopping next?'}</h2>
      <p role="status" className="mt-1">
        {upcoming && `${count} ${count === 1 ? 'thing' : 'things'} to buy. `}
        {upcoming && trip.wantsEmail && (trip.emailed ? 'The list has been emailed.' : "We'll email the list that morning.")}
      </p>
      <form onSubmit={handleSave} className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-3">
        <label className="label">
          Shopping date
          <input
            type="date"
            required
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="field mt-1 block font-normal"
          />
        </label>
        {trip.emailAvailable && (
          <label className="flex min-h-[44px] items-center gap-2">
            <input
              type="checkbox"
              checked={wantsEmail}
              onChange={(e) => setWantsEmail(e.target.checked)}
              className="h-5 w-5 accent-link"
            />
            Email everyone the list at {EMAIL_HOUR} AM that day
          </label>
        )}
        <button type="submit" className="btn-secondary">
          {upcoming ? 'Update date' : 'Set date'}
        </button>
        {upcoming && (
          <button type="button" onClick={handleClear} className="min-h-[44px] font-semibold underline">
            Clear
          </button>
        )}
      </form>
      {error && <p role="alert" className="error mt-3">{error}</p>}
      <RemindMe remindAt={reminderFor(upcoming)} />
      {IN_CLAUDE && count > 0 && <EmailNow />}
      {!IN_CLAUDE && count > 0 && (
        <a
          href={`mailto:?subject=${encodeURIComponent('Shopping list')}&body=${encodeURIComponent(text)}`}
          className="mt-3 inline-flex min-h-[44px] items-center font-semibold underline"
        >
          Email the list now
        </a>
      )}
    </section>
  );
}
