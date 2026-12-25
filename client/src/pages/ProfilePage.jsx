import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api, forgetSavedAnswers } from '../api/client.js';
import { IN_CLAUDE } from '../claudePage.js';
import InstallApp from '../components/InstallApp.jsx';
import KitchenSection from '../components/KitchenSection.jsx';
import SecuritySection from '../components/SecuritySection.jsx';
import { tone } from '../theme/colors.js';

export default function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [diets, setDiets] = useState([]);
  const [selectedDiets, setSelectedDiets] = useState(user.dietRestrictions);
  const [householdSize, setHouseholdSize] = useState(user.householdSize);
  const [calorieGoal, setCalorieGoal] = useState(user.calorieGoal ?? '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getDiets()
      .then((d) => setDiets(d.diets))
      .catch((err) => setError(err.message));
  }, []);

  async function handleLeave() {
    await forgetSavedAnswers();
    const own = await refreshUser();
    setSelectedDiets(own.dietRestrictions);
    setHouseholdSize(own.householdSize);
  }

  function toggleDiet(diet) {
    setSaved(false);
    setSelectedDiets((prev) => (prev.includes(diet) ? prev.filter((d) => d !== diet) : [...prev, diet]));
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    try {
      await api.updateMe({
        householdSize: Number(householdSize),
        dietRestrictions: selectedDiets,
        calorieGoal: calorieGoal === '' ? null : Number(calorieGoal),
      });
      await refreshUser();
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="page-title">{IN_CLAUDE ? 'Your household' : `Hi, ${user.name}`}</h1>
        <p className="mt-1 break-words text-muted">
          {IN_CLAUDE ? 'Your meals and grocery amounts are planned around this.' : `Signed in as ${user.email}`}
        </p>
      </div>

      <form onSubmit={handleSave} className="panel space-y-7 p-5 sm:p-7">
        <div>
          <label htmlFor="household" className="toned font-display text-xl font-bold">
            How many people are you cooking for?
          </label>
          <input
            id="household"
            type="number"
            required
            min={1}
            max={20}
            value={householdSize}
            onChange={(e) => {
              setSaved(false);
              setHouseholdSize(e.target.value);
            }}
            className="field mt-2 block w-24 text-lg"
          />
        </div>

        <div>
          <label htmlFor="calorie-goal" data-tone="4" className="toned font-display text-xl font-bold">
            Your daily calorie goal
          </label>
          <p id="calorie-goal-help" className="mt-1 text-sm text-muted">
            Leave it empty for no goal. Most adults need between 1,600 and 3,000 calories a day. It’s only for you, and
            shows as a dashed line on each day’s jug.
          </p>
          <input
            id="calorie-goal"
            aria-describedby="calorie-goal-help"
            type="number"
            min={800}
            max={6000}
            value={calorieGoal}
            onChange={(e) => {
              setSaved(false);
              setCalorieGoal(e.target.value);
            }}
            className="field mt-2 block w-28 text-lg"
          />
        </div>

        <fieldset>
          <legend className="font-display text-xl font-bold">What do your meals need to be?</legend>
          <p className="mt-1 text-sm text-muted">
            Every meal will match everything you pick. For allergies, always check the labels too.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {diets.map((diet, i) => {
              const active = selectedDiets.includes(diet);
              return (
                <label
                  key={diet}
                  data-tone={tone(i)}
                  className={`flex min-h-[48px] cursor-pointer items-center gap-2 rounded-b-xl rounded-t-md border px-3 font-semibold ${
                    active ? 'border-link bg-tint' : 'border-control'
                  }`}
                >
                  <input type="checkbox" checked={active} onChange={() => toggleDiet(diet)} className="h-5 w-5 flex-none accent-link" />
                  <span className="toned first-letter:uppercase">{diet}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {error && <p role="alert" className="error">{error}</p>}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn-primary">
            Save changes
          </button>
          <p role="status">
            {saved && (
              <>
                Changes saved.{' '}
                <Link to="/plan" className="link">
                  Plan a week with them
                </Link>
              </>
            )}
          </p>
        </div>
      </form>

      <InstallApp />

      {!IN_CLAUDE && <KitchenSection onLeave={handleLeave} />}
      {!IN_CLAUDE && <SecuritySection />}

      {!IN_CLAUDE && (
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="btn-secondary"
        >
          Log out
        </button>
      )}
    </div>
  );
}
