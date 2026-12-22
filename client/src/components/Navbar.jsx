import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const MAIN = [
  { to: '/plan', label: 'Plan', icon: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5' },
  { to: '/recipes', label: 'Recipes', icon: 'M5 4h10a4 4 0 0 1 4 4v12H8a3 3 0 0 1-3-3zM9 9h6M9 13h6' },
  { to: '/grocery', label: 'Groceries', icon: 'M3 5h3l2.5 10h9.5l2-7H7M10 20h.01M17 20h.01' },
  { to: '/receipts', label: 'Receipts', icon: 'M4 8h4l1.5-3h5L16 8h4v11H4zM12 16.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6' },
  { to: '/pantry', label: 'Fridge', icon: 'M6 3h12v18H6zM6 10h12M9 6v1.5M9 13v3' },
];
const MORE = [
  { to: '/favorites', label: 'Favorites' },
  { to: '/profile', label: 'Profile' },
];

export default function Navbar() {
  const { user } = useAuth();
  if (!user) return null;

  const topLink = ({ isActive }) =>
    `flex min-h-[44px] items-center rounded-full px-3 font-semibold ${
      isActive ? 'bg-yolk text-ink' : 'text-white hover:bg-brand-700'
    }`;

  return (
    <>
      <header className="on-green bg-brand-800 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
          <Link to="/plan" className="flex items-center gap-2 font-display text-2xl font-bold max-[359px]:text-lg">
            <img src={`${import.meta.env.BASE_URL}plate.svg`} alt="" className="h-8 w-8 max-[359px]:hidden" />
            NutriMetric
          </Link>
          <nav aria-label="Main" className="flex gap-1">
            {MAIN.map((link) => (
              <NavLink key={link.to} to={link.to} className={(s) => `${topLink(s)} max-md:hidden`}>
                {link.label}
              </NavLink>
            ))}
            {MORE.map((link) => (
              <NavLink key={link.to} to={link.to} className={topLink}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {MAIN.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2 text-[13px] font-semibold ${isActive ? 'text-ink' : 'text-muted'}`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`rounded-full px-4 py-0.5 ${isActive ? 'bg-yolk' : ''}`}>
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={link.icon} />
                  </svg>
                </span>
                {link.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
