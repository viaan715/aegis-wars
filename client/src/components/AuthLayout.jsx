import Plate from './Plate.jsx';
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
      <div className="relative flex items-center overflow-hidden bg-banner px-6 py-6 text-white lg:items-start lg:p-14">
        <div className="relative z-10 max-w-[15rem] sm:max-w-sm lg:max-w-md">
          <p className="font-display text-2xl font-bold">NutriMetric</p>
          <p className="mt-2 font-display text-2xl font-bold leading-tight lg:mt-6 lg:text-5xl">
            A week of meals, and the grocery list to match.
          </p>
        </div>
        <Plate
          meals={SAMPLE}
          className="!absolute -right-16 top-1/2 w-48 -translate-y-1/2 lg:-bottom-40 lg:-right-24 lg:top-auto lg:w-[34rem] lg:translate-y-0"
        />
      </div>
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
