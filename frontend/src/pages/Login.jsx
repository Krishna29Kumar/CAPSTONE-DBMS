import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Activity, HeartPulse, Hospital, UserRound, Stethoscope, Building2, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const roles = [
  ['user', 'Family', 'family01@villagehealth.in', UserRound],
  ['doctor', 'Doctor', 'doctor1@villagehealth.in', Stethoscope],
  ['manager', 'Block Manager / Village Head', 'manager1@villagehealth.in', Building2],
  ['hospital', 'Hospital Authority', 'hospital@villagehealth.in', Hospital]
];

export default function Login() {
  const [email, setEmail] = useState('family01@villagehealth.in');
  const [password, setPassword] = useState('Health@2026');
  const [error, setError] = useState('');
  const { login, busy } = useAuth();
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const u = await login(email, password);
      nav(`/${u.role}`);
    } catch (x) {
      setError(x.message || 'Unable to sign in');
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-health-50 via-white to-emerald-100">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-health-600 p-2 text-white">
            <Activity />
          </div>
          <div className="text-xl font-bold text-slate-800">Village Health</div>
        </div>
        <Link
          to="/register"
          className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-health-700 shadow-sm hover:bg-slate-50"
        >
          <UserPlus size={16} /> Register / Sign Up
        </Link>
      </header>

      <main className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-12 pt-7 md:grid-cols-2 md:pt-16">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-health-700 shadow-sm">
            <HeartPulse size={17} /> Care close to home
          </div>
          <h1 className="max-w-xl text-4xl font-extrabold leading-tight text-slate-800 md:text-6xl">
            Healthier villages, <span className="text-health-600">one family</span> at a time.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-slate-600">
            Keep vaccination records close, find local health camps, and help every family stay up to date.
          </p>

          <div className="mt-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick demo account fill:
            </p>
            <div className="grid grid-cols-2 gap-3">
              {roles.map(([role, label, mail, I]) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setEmail(mail)}
                  className={`flex min-h-14 items-center gap-3 rounded-2xl border bg-white px-4 text-left text-sm font-medium hover:border-health-500 ${
                    email === mail ? 'border-health-500 ring-2 ring-health-100' : 'border-slate-200'
                  }`}
                >
                  <I className="text-health-600" size={20} />
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Demo accounts password: <b>Health@2026</b>
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="card mx-auto w-full max-w-md p-6 md:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">Sign in to your health portal</p>
          </div>

          <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="email">
            Email address
          </label>
          <input
            required
            id="email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="mb-4 min-h-12 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
          />

          <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="password">
            Password
          </label>
          <input
            required
            id="password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="min-h-12 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-health-500 focus:ring-2 focus:ring-health-100"
          />

          {error && (
            <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            disabled={busy}
            type="submit"
            className="mt-6 min-h-12 w-full rounded-xl bg-health-600 font-semibold text-white shadow hover:bg-health-700 disabled:opacity-60"
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <p className="text-sm text-slate-600">
              New user?{' '}
              <Link to="/register" className="font-semibold text-health-600 hover:underline">
                Register / Sign up here
              </Link>
            </p>
          </div>
        </form>
      </main>
    </div>
  );
}
