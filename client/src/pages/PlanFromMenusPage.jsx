import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import ConnectGemini from '../components/ConnectGemini.jsx';
import PhotoCamera from '../components/PhotoCamera.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useKnownIngredients from '../hooks/useKnownIngredients.js';
import { mealTypeColor } from '../theme/colors.js';
import { geminiKey, planFromMenus, toJpeg, writeRecipes } from '../utils/gemini.js';
import { savedMenus, saveMenus } from '../utils/menuPhotos.js';
import { dishKey } from '../utils/menuPlan.js';
import { DAYS } from '../utils/week.js';

const MOST_PHOTOS = 8;

/** One line with the dish. Tapping it opens the other dishes on the menu for that day, and a field to type another. */
function Meal({ day, meal, onChange }) {
  const { mealType, dish, choices } = meal;
  const others = choices.filter((c) => dishKey(c) !== dishKey(dish));

  return (
    <li data-meal={mealType}>
      <details name="meal" className="group">
        <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
          <span className="swatch" style={{ backgroundColor: mealTypeColor(mealType).dot }} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm capitalize text-muted">{mealType}</span>
            <span className={`block break-words ${dish.trim() ? 'toned font-bold' : 'text-muted'}`}>{dish.trim() || 'Nothing to cook'}</span>
          </span>
          <svg viewBox="0 0 12 8" aria-hidden="true" className="h-2 w-3 flex-none fill-none stroke-current stroke-2 text-muted group-open:rotate-180">
            <path d="M1 1.5 6 6.5 11 1.5" />
          </svg>
        </summary>
        <div className="space-y-3 pb-4">
          {others.length > 0 && (
            <div role="group" aria-label={`Also on your menu for ${day} ${mealType}`} className="flex flex-wrap gap-2">
              {others.map((other) => (
                <button
                  key={other}
                  type="button"
                  onClick={() => onChange(other)}
                  className="min-h-[44px] rounded-full border border-control px-4 py-1 text-left text-sm font-semibold hover:bg-ground"
                >
                  {other}
                </button>
              ))}
            </div>
          )}
          <label className="label block">
            {others.length > 0 ? 'Or type a dish' : 'Type a dish'}
            <input
              value={dish}
              maxLength={80}
              aria-label={`Dish for ${day} ${mealType}`}
              onChange={(e) => onChange(e.target.value)}
              className="field mt-1 w-full font-normal"
            />
          </label>
        </div>
      </details>
    </li>
  );
}

/** Gemini reads photos of a family's own menus and picks a week. Once that is checked, it writes the recipes that are missing. */
export default function PlanFromMenusPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const known = useKnownIngredients();
  const [connected, setConnected] = useState(() => Boolean(geminiKey()));
  const [photos, setPhotos] = useState(null); // null until the ones from last time are read
  const kept = useRef(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [week, setWeek] = useState(null);
  const written = useRef([]); // recipes from Gemini that aren't saved yet, so trying again only asks for the rest
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    savedMenus()
      .catch(() => [])
      .then((saved) => {
        kept.current = saved;
        setPhotos(saved);
        setAdding(!saved.length);
      });
  }, []);

  useEffect(() => {
    if (photos === kept.current) return; // nothing has changed, and if reading them failed they may still be there
    saveMenus(photos).catch((err) => {
      console.error('Menus:', err);
      setError("Your photos can't be kept on this device, so you'll have to add them again next time.");
    });
  }, [photos]);

  async function attempt(what, action) {
    setError('');
    setBusy(what);
    window.scrollTo(0, 0);
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
    setBusy('');
  }

  async function addPhoto(photo) {
    setError('');
    try {
      const jpeg = await toJpeg(photo);
      setAdding(true);
      setPhotos((prev) => [...prev, jpeg].slice(0, MOST_PHOTOS));
    } catch (err) {
      setError(err.message);
    }
  }

  const readMenus = () =>
    attempt('Gemini is reading your menus…', async () => {
      const { items } = await api.getCurrentMealPlan();
      const had = [...new Set(items.flatMap((i) => i.recipe?.name ?? []))];
      const meals = await planFromMenus(photos, { message: message.trim(), diets: user.dietRestrictions, had });
      if (!meals.some((m) => m.dish)) throw new Error("Gemini couldn't read any dishes in those photos. Try again from closer, with more light.");
      setWeek(meals);
    });

  const save = () =>
    attempt('Gemini is writing the recipes…', async () => {
      const meals = week.map((m) => ({ ...m, dish: m.dish.trim() })).filter((m) => m.dish);
      if (!meals.length) throw new Error('Pick at least one meal.');
      const dishes = new Map(meals.map((m) => [dishKey(m.dish), { name: m.dish, mealType: m.mealType }]));

      const { recipes } = await api.getRecipes();
      const ours = new Set(recipes.filter((r) => r.isCustom).map((r) => dishKey(r.name)));
      const without = () => [...dishes].filter(([key]) => !ours.has(key) && !written.current.some((r) => dishKey(r.name) === key)).map(([, dish]) => dish);
      if (without().length) {
        const menu = [...new Set(week.flatMap((m) => m.choices))];
        const answer = await writeRecipes({ dishes: without(), menu, people: user.householdSize, diets: user.dietRestrictions, known });
        written.current.push(...answer.recipes);
        if (answer.error) throw answer.error;
        const names = without().map((d) => d.name);
        if (names.length) throw new Error(`Gemini didn't write a recipe for ${names.join(', ')}. Try again, or pick another dish.`);
      }
      await api.saveMealPlan(
        meals.map(({ dayIndex, mealType, dish }) => ({ dayIndex, mealType, dish })),
        written.current.filter((r) => dishes.has(dishKey(r.name)))
      );
      navigate('/plan');
    });

  if (!connected) return <ConnectGemini onDone={() => setConnected(true)} />;
  if (!photos) return null;

  if (busy) {
    return (
      <div role="status" className="panel mx-auto max-w-2xl p-6">
        <p className="font-display text-xl font-bold">{busy}</p>
        <p className="mt-1 text-muted">This can take a minute or two. Keep this page open.</p>
        <progress className="mt-4 h-3 w-full accent-link" />
      </div>
    );
  }

  if (week) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="page-title">Check your week</h1>
          <p className="mt-1 max-w-prose text-muted">
            Gemini can misread handwriting. Tap a meal to pick another dish or fix its name. If you’re eating out, clear the name. Nothing has
            changed yet.
          </p>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DAYS.map((day, dayIndex) => (
            <section key={day} data-tone={dayIndex} className="panel px-5 pb-2 pt-4">
              <h2 className="text-xl font-bold">{day}</h2>
              <ul className="divide-y divide-line">
                {week.map(
                  (meal, i) =>
                    meal.dayIndex === dayIndex && (
                      <Meal
                        key={meal.mealType}
                        day={day}
                        meal={meal}
                        onChange={(dish) => setWeek((prev) => prev.map((m, n) => (n === i ? { ...m, dish } : m)))}
                      />
                    )
                )}
              </ul>
            </section>
          ))}
        </div>
        <div className="space-y-3 border-t border-line pt-5">
          <p className="max-w-prose text-muted">
            Next, Gemini writes a recipe for each new dish, so you get a grocery list and calories. They’re its best guess, so check them if
            anyone has an allergy. This becomes your plan for the week, and the one you have now moves to past weeks.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={save} className="btn-primary">
              Make this my week
            </button>
            <button type="button" onClick={() => setWeek(null)} className="link min-h-[44px]">
              Start again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="page-title">Plan from your menus</h1>
        <p className="mt-1 text-muted">
          Add a photo of each menu you have on paper. Gemini picks a week of meals from them, and you check it before anything changes.
        </p>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {photos.length > 0 && (
        <ul aria-label="Your photos" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((photo, i) => (
            <li key={photo.slice(-40) + i} className="relative">
              <img src={`data:image/jpeg;base64,${photo}`} alt={`Menu ${i + 1}`} className="h-32 w-full rounded-md border border-line object-cover" />
              <button
                type="button"
                onClick={() => setPhotos(photos.filter((_, n) => n !== i))}
                aria-label={`Remove menu ${i + 1}`}
                className="absolute right-1 top-1 h-11 w-11 rounded-full bg-panel text-2xl leading-none text-ink"
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}
      {photos.length > 0 && (
        <p className="text-sm text-muted">
          Your photos stay on this device for next time, until you remove them or log out. If a menu changes, remove its photo and add a new one.
        </p>
      )}
      {!adding && photos.length > 0 && photos.length < MOST_PHOTOS && (
        <button type="button" onClick={() => setAdding(true)} className="btn-secondary">
          Add a photo
        </button>
      )}
      {(adding || !photos.length) && photos.length < MOST_PHOTOS && (
        <PhotoCamera
          multiple
          hint={photos.length ? 'Add the next menu, or carry on below.' : 'Photograph one menu at a time, close enough to read it.'}
          note="On the free plan, Google can keep the photos to improve its products, and people there may look at them."
          onPhoto={addPhoto}
        />
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          readMenus();
        }}
        className="space-y-4"
      >
        <label className="label block">
          Tell Gemini anything it should know (optional)
          <textarea
            rows={2}
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="We eat out on Friday. No eggs on Tuesday."
            className="field mt-1 w-full font-normal"
          />
        </label>
        <button type="submit" disabled={!photos.length} className="btn-primary">
          {photos.length ? `Plan my week from ${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}` : 'Plan my week'}
        </button>
      </form>
    </div>
  );
}
