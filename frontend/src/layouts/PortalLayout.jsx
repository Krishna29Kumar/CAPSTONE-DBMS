import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, CalendarDays, LogOut, Menu, Users, Bell, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

const names = {
  user: 'Family Health Portal',
  doctor: 'Doctor Portal',
  manager: 'Block Manager / Village Head Portal',
  hospital: 'Hospital Authority Portal'
};

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();

  const links = [
    ['Overview', '', Activity],
    ...(user?.role !== 'manager' ? [['Family members', 'members', Users]] : []),
    ['Camps & visits', 'camps', CalendarDays],
    ...(user?.role === 'hospital' ? [['Vaccine & Bed Analytics', 'analytics', Building2]] : [])
  ];

  return (
    <div className="min-h-screen md:flex">
      <aside className={`${open ? 'block' : 'hidden'} fixed inset-y-0 z-20 w-64 border-r border-emerald-100 bg-white p-5 md:block`}>
        <div className="mb-9 flex items-center gap-3">
          <div className="rounded-xl bg-health-600 p-2 text-white">
            <Activity />
          </div>
          <div>
            <div className="font-bold">Village Health</div>
            <div className="text-xs text-slate-500">Vaccination tracker</div>
          </div>
        </div>
        <div className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          {names[user?.role] || 'Portal'}
        </div>
        <nav className="space-y-1">
          {links.map(([label, to, I]) => (
            <NavLink
              key={label}
              end
              to={`/${user?.role}/${to}`}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${
                  isActive ? 'bg-health-50 font-semibold text-health-700' : 'text-slate-600 hover:bg-slate-50'
                }`
              }
            >
              <I size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-5 left-5 right-5">
          <button
            onClick={() => {
              logout();
              nav('/');
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-600 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 md:ml-64">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-emerald-100 bg-white/90 px-4 backdrop-blur md:px-8">
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            <Menu />
          </button>
          <div>
            <div className="font-semibold">{names[user?.role] || 'Portal'}</div>
            <div className="text-xs text-slate-500">Good day, {user?.name}</div>
          </div>
          <button className="relative rounded-xl p-2 text-slate-500" aria-label="Notifications">
            <Bell size={20} />
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-orange-500" />
          </button>
        </header>

        <section className="mx-auto max-w-7xl p-4 md:p-8">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
