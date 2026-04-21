import { LogOut, Images, UploadCloud, BookOpen, Star, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function Sidebar({ onLogout }) {
  const { user, isAdmin } = useAuth();

  const mainNavItems = [
    { to: '/gallery', label: 'Gallery', icon: Images },
    { to: '/upload', label: 'Upload', icon: UploadCloud },
    { to: '/albums', label: 'Albums', icon: BookOpen },
    { to: '/favourites', label: 'Favourites', icon: Star }
  ];

  return (
    <aside className="hidden h-screen w-72 shrink-0 border-r border-slate-800 bg-slate-950/80 px-4 py-5 backdrop-blur md:flex md:flex-col">
      {/* Header */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 px-4 py-5 shadow-glow">
        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Telegram Vault</p>
        <h1 className="mt-2 text-xl font-semibold text-white">Media Storage</h1>
        {user && (
          <div className="mt-3 border-t border-slate-700 pt-3">
            <p className="text-xs text-slate-500">Logged in as</p>
            <p className="mt-1 font-medium text-white">{user.name}</p>
            {user.group_name && <p className="text-xs text-slate-400">{user.group_name}</p>}
          </div>
        )}
      </div>

      {/* Main Navigation */}
      <nav className="mt-6 space-y-2 flex-1">
        <p className="px-4 text-xs uppercase tracking-[0.2em] text-slate-600 font-semibold">Library</p>
        {mainNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition',
                  isActive
                    ? 'border-blue-500/40 bg-blue-500/10 text-white'
                    : 'border-transparent text-slate-400 hover:border-slate-700 hover:bg-slate-900 hover:text-white'
                ].join(' ')
              }
            >
              <Icon size={18} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* Admin Section */}
      {isAdmin && (
        <div className="space-y-2 border-t border-slate-700 py-4">
          <p className="px-4 text-xs uppercase tracking-[0.2em] text-slate-600 font-semibold">Administration</p>
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              [
                'flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition',
                isActive
                  ? 'border-amber-500/40 bg-amber-500/10 text-white'
                  : 'border-transparent text-slate-400 hover:border-slate-700 hover:bg-slate-900 hover:text-white'
              ].join(' ')
            }
          >
            <Settings size={18} />
            Admin Panel
          </NavLink>
        </div>
      )}

      {/* Logout Button */}
      <button
        type="button"
        onClick={onLogout}
        className="flex items-center gap-3 rounded-2xl border border-slate-800 px-4 py-3 text-sm font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-white w-full"
      >
        <LogOut size={18} />
        Logout
      </button>
    </aside>
  );
}
