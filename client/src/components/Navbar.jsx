import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeButton from './ThemeButton.jsx';
import { tone } from '../theme/colors.js';

const MAIN = [
  { to: '/plan', label: 'Plan', icon: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5' },
  { to: '/recipes', label: 'Recipes', icon: 'M5 4h10a4 4 0 0 1 4 4v12H8a3 3 0 0 1-3-3zM9 9h6M9 13h6' },
  { to: '/grocery', label: 'Groceries', icon: 'M3 5h3l2.5 10h9.5l2-7H7M10 20h.01M17 20h.01' },
  { to: '/receipts', label: 'Receipts', icon: 'M4 8h4l1.5-3h5L16 8h4v11H4zM12 16.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6' },
  { to: '/pantry', label: 'Fridge', icon: 'M6 3h12v18H6zM6 10h12M9 6v1.5M9 13v3' },
];
const MORE = [
  { to: '/favorites', label: 'Favorites', icon: 'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z' },
  { to: '/profile', label: 'Profile', icon: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.5 20.5a7.5 7.5 0 0 1 15 0' },
];

function Icon({ path, className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-6 w-6 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/** Computers get every section in the top bar; phones and tablets get tabs along the bottom. */
export default function Navbar() {
  const { user } = useAuth();
  if (!user) return null;

  const topLink = ({ isActive }) =>
    `toned flex min-h-[60px] items-center border-b-4 px-2.5 pt-1 font-semibold ${
      isActive ? 'border-mark' : 'border-transparent hover:border-glass'
    }`;

  return (
    <>
      <header className="border-b border-line bg-bar text-on-bar">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4">
          <Link to="/plan" className="flex items-center gap-2 font-display text-[1.35rem] font-extrabold tracking-tight text-mark dark:text-[#7fd4c8] max-[359px]:text-lg">
            <img src={`${import.meta.env.BASE_URL}jug.svg`} alt="" className="h-8 w-8 max-[359px]:hidden" />
            NutriMetric
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            {MAIN.map((link, i) => (
              <NavLink key={link.to} to={link.to} data-tone={tone(i)} className={(s) => `${topLink(s)} max-lg:hidden`}>
                {link.label}
              </NavLink>
            ))}
            {MORE.map((link, i) => (
              <NavLink key={link.to} to={link.to} data-tone={tone(MAIN.length + i)} className={topLink}>
                <Icon path={link.icon} className="lg:hidden" />
                <span className="max-lg:sr-only">{link.label}</span>
              </NavLink>
            ))}
            <ThemeButton />
          </nav>
        </div>
      </header>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {MAIN.map((link, i) => (
          <NavLink
            key={link.to}
            to={link.to}
            data-tone={tone(i)}
            className={({ isActive }) =>
              `toned flex flex-col items-center gap-1 border-t-4 pb-2 pt-1.5 text-[13px] font-semibold ${isActive ? 'border-mark text-ink' : 'border-transparent text-muted'}`
            }
          >
            <Icon path={link.icon} />
            {link.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
