import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { useAuth } from '../hooks/useAuth';

const titles = {
  '/gallery': 'Gallery',
  '/upload': 'Upload Media',
  '/albums': 'Albums',
  '/favourites': 'Favourites',
  '/admin': 'Admin Panel'
};

export function Layout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const title = titles[location.pathname] || 'Telegram Vault';

  return (
    <div className="min-h-screen bg-bg text-slate-100 md:flex">
      <Sidebar onLogout={handleLogout} />
      <main className="flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
          <header className="flex items-center justify-between rounded-3xl border border-slate-800 bg-slate-950/70 px-5 py-4 shadow-glow backdrop-blur">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Personal media storage</p>
              <h2 className="mt-1 text-2xl font-semibold text-white">{title}</h2>
            </div>
            <div className="hidden rounded-full border border-slate-800 bg-slate-900/70 px-4 py-2 text-sm text-slate-400 md:block">
              Telegram backend active
            </div>
          </header>
          <Outlet />
        </div>
      </main>
      <MobileNav onLogout={handleLogout} />
    </div>
  );
}
