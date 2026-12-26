import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  BookMarked,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Settings,
  LogOut,
  Moon,
  Smile,
  Sparkles,
  Sticker,
  Sun,
  Droplet,
  NotebookTabs,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/journal', label: 'My Journal', icon: BookOpen },
  { to: '/book', label: 'Flip-through Book', icon: BookMarked },
  { to: '/mood', label: 'Mood Tracker', icon: Smile },
  { to: '/stickers', label: 'Stickers', icon: Sticker },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/** Places for looking back, tucked under one heading so the main list stays short. */
export const LOOK_BACK_ITEMS = [
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/memories', label: 'Memories', icon: Sparkles },
  { to: '/recap', label: 'Monthly Recap', icon: NotebookTabs },
  { to: '/log', label: 'Sleep & Cry Log', icon: Droplet },
];

/**
 * App navigation. `rail` collapses it to icons on mid-sized screens, which the
 * page editor uses to give the canvas more room; labels stay available to
 * screen readers and as tooltips.
 */
export default function Sidebar({ onNavigate, rail = false }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const [lookBackOpen, setLookBackOpen] = useState(() => LOOK_BACK_ITEMS.some((i) => pathname.startsWith(i.to)));

  const handleLogout = () => {
    logout();
    toast.success('Signed out. See you soon.');
    navigate('/login', { replace: true });
  };

  const word = rail ? 'lg:sr-only xl:not-sr-only' : '';
  const row = `flex w-full items-center gap-3 rounded-full px-3.5 py-2.5 text-[15px] font-medium transition-colors duration-200 ${rail ? 'lg:justify-center lg:px-0 xl:justify-start xl:px-3.5' : ''}`;

  const item = ({ to, label, icon: Icon }) => (
    <NavLink
      key={to}
      to={to}
      title={rail ? label : undefined}
      onClick={onNavigate}
      className={({ isActive }) => `${row} text-[rgb(var(--heading))] ${isActive ? '' : 'hover:bg-[rgb(var(--accent)/0.18)]'}`}
      style={({ isActive }) => ({ backgroundColor: isActive ? 'rgb(var(--accent) / 0.55)' : undefined })}
    >
      <Icon size={19} strokeWidth={1.7} aria-hidden="true" className="shrink-0" />
      <span className={word}>{label}</span>
    </NavLink>
  );

  return (
    <div className="flex h-full flex-col overflow-y-auto overflow-x-hidden" style={{ backgroundColor: 'rgb(var(--sidebar))' }}>
      <div className="flex justify-center px-4 pb-6 pt-7">
        <Logo stacked rail={rail} />
      </div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Main navigation">
        {NAV_ITEMS.map(item)}

        <div className="!mt-4 border-t pt-3" style={{ borderColor: 'rgb(var(--accent) / 0.5)' }}>
          <button
            type="button"
            onClick={() => setLookBackOpen((o) => !o)}
            aria-expanded={lookBackOpen}
            title={rail ? 'Look back' : undefined}
            className={`${row} text-[rgb(var(--heading))] hover:bg-[rgb(var(--accent)/0.18)]`}
          >
            <ChevronDown size={19} strokeWidth={1.7} aria-hidden="true" className={`shrink-0 transition-transform ${lookBackOpen ? '' : '-rotate-90'}`} />
            <span className={word}>Look back</span>
          </button>
          {lookBackOpen && <div className="mt-1 space-y-1">{LOOK_BACK_ITEMS.map(item)}</div>}
        </div>
      </nav>

      <div className={`mt-4 flex items-center gap-1 px-3 pb-5 ${rail ? 'lg:flex-col xl:flex-row' : ''}`}>
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-medium"
          style={{ backgroundColor: '#8A6675', color: '#FFF9F7' }}
          aria-hidden="true"
        >
          {user?.name?.[0]?.toUpperCase() || 'D'}
        </span>
        <span className={`min-w-0 flex-1 truncate px-1.5 text-sm font-medium ${word}`} style={{ color: 'rgb(var(--heading))' }} title={user?.email}>
          {user?.name}
        </span>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-full p-2 text-[rgb(var(--heading))] transition-colors hover:bg-[rgb(var(--accent)/0.3)]"
        >
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
          className="rounded-full p-2 text-[rgb(var(--heading))] transition-colors hover:bg-[rgb(var(--accent)/0.3)]"
        >
          <LogOut size={17} />
        </button>
      </div>
    </div>
  );
}
