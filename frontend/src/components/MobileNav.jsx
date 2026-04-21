import { LogOut, UploadCloud, Images, Settings, BookOpen, Star } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const navItems = [
  { to: '/gallery', label: 'Gallery', icon: Images },
  { to: '/upload', label: 'Upload', icon: UploadCloud },
  { to: '/albums', label: 'Albums', icon: BookOpen },
  { to: '/favourites', label: 'Favs', icon: Star }
];

export function MobileNav({ onLogout }) {
  const { isAdmin } = useAuth();

  const items = isAdmin ? [...navItems, { to: '/admin', label: 'Admin', icon: Settings }] : navItems;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 px-2 py-2 backdrop-blur md:hidden">
      <div className={`grid gap-2 ${items.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-medium transition',
                  isActive ? 'bg-blue-500/15 text-white' : 'text-slate-500'
                ].join(' ')
              }
            >
              <Icon size={18} />
              {item.label}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={onLogout}
          className="flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-medium text-slate-500 transition hover:bg-slate-900 hover:text-white"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </div>
  );
}
