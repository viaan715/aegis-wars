import Vessel from './Vessel.jsx';
import ThemeButton from './ThemeButton.jsx';

const SAMPLE = [
  ['breakfast', 320],
  ['lunch', 420],
  ['dinner', 480],
  ['snack', 180],
].map(([mealType, calories]) => ({ mealType, recipe: { nutrition: { calories } } }));

export default function AuthLayout({ title, children }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <aside aria-label="About NutriMetric" className="relative flex items-center overflow-hidden bg-primary px-6 text-on-primary py-8 lg:items-start lg:p-14">
        <div className="relative z-10 max-w-[13rem] sm:max-w-sm lg:max-w-md">
          <p className="font-display text-2xl font-extrabold tracking-tight">NutriMetric</p>
          <p className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight lg:mt-6 lg:text-5xl">
            A week of meals, and the grocery list to match.
          </p>
        </div>
        <Vessel
          meals={SAMPLE}
          max={1750}
          className="!absolute bottom-6 right-6 h-28 w-20 bg-panel text-ink lg:bottom-14 lg:right-14 lg:h-[46%] lg:w-[17rem]"
        />
      </aside>
      <main id="main" tabIndex={-1} className="relative flex items-center justify-center px-6 py-10 outline-none">
        <ThemeButton className="!absolute right-3 top-3 hover:!bg-tint" />
        <div className="w-full max-w-sm">
          <h1 className="page-title mb-6">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
