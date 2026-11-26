import { NavLink } from 'react-router';
import { useLogSheet } from '../state/ui';

const tab = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold tracking-wide ${
    isActive ? 'text-primary' : 'text-ink-2'
  }`;

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function BottomNav() {
  const openNew = useLogSheet((s) => s.openNew);
  return (
    <nav
      aria-label="Main"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/92 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-lg items-end px-2">
        <NavLink to="/" end className={tab}>
          <Icon d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10" />
          Today
        </NavLink>
        <NavLink to="/atlas" className={tab}>
          <Icon d="M4 5.5 9 4l6 2 5-1.5v14L15 20l-6-2-5 1.5zM9 4v14M15 6v14" />
          Atlas
        </NavLink>
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => openNew()}
            aria-label="Log a fruit"
            className="-mt-6 grid size-16 place-items-center rounded-full bg-primary text-primary-ink shadow-card ring-4 ring-bg active:scale-95"
          >
            <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
        <NavLink to="/badges" className={tab}>
          <Icon d="M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14 7 21l5-3 5 3-1.5-7" />
          Badges
        </NavLink>
        <NavLink to="/me" className={tab}>
          <Icon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0" />
          Me
        </NavLink>
      </div>
    </nav>
  );
}
