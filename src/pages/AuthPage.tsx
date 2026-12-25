import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { BrandWordmark } from '../components/Brand';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@talentiq.io', pass: 'TalentIQ@2026', name: 'Elena Vance' },
  { role: 'Recruiter', email: 'recruiter@talentiq.io', pass: 'Recruit@2026', name: 'Marcus Sterling' },
  { role: 'Analyst', email: 'analyst@talentiq.io', pass: 'Analyst@2026', name: 'Priya Nair' },
];

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    if (mode === 'register' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        notify('Welcome back', 'Signed into TalentIQ Analytics.');
      } else {
        await register({ name: name.trim(), email: email.trim(), password, title: title.trim() });
        notify('Account created', 'Your TalentIQ workspace is ready.');
      }
      navigate('/app/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const applyDemo = (acct: (typeof DEMO_ACCOUNTS)[number]) => {
    setMode('login');
    setEmail(acct.email);
    setPassword(acct.pass);
    setError('');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Charcoal Editorial Panel */}
      <div className="lg:col-span-5 grain-surface text-[#F6F5F0] p-8 sm:p-12 flex flex-col justify-between min-h-[300px] lg:min-h-screen relative overflow-hidden">
        <svg
          className="absolute -bottom-12 -right-12 w-72 h-72 opacity-15 pointer-events-none"
          viewBox="0 0 300 300"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="150" cy="150" r="115" stroke="#F6F5F0" strokeWidth="1" strokeDasharray="3 5" />
          <circle cx="150" cy="150" r="70" stroke="#83BD99" strokeWidth="1" />
          <path d="M40 210 L110 140 L165 170 L245 75" stroke="#83BD99" strokeWidth="1.2" />
        </svg>

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" aria-label="Back to landing">
            <BrandWordmark variant="light" size="md" />
          </Link>
          <Link
            to="/"
            className="text-xs text-[#C0C0B9] hover:text-[#F6F5F0] inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Home
          </Link>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-md">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#83BD99] mb-4">
            TalentIQ Workspace
          </p>
          <h1 className="font-serif text-[40px] sm:text-[48px] leading-[1.06] font-normal text-[#F6F5F0]">
            Turning talent data into meaningful decisions.
          </h1>
          <p className="text-sm text-[#C0C0B9] mt-5 leading-relaxed">
            Access recruitment pipelines, skill-gap diagnostics, compensation benchmarks, and grounded analytics inside one calm workspace.
          </p>
        </div>

        <div className="relative z-10 text-xs text-[#A0A09A] border-t border-[#F6F5F0]/15 pt-5">
          Recruitment &amp; Workforce Intelligence
        </div>
      </div>

      {/* Right Warm Ivory Form Panel */}
      <div className="lg:col-span-7 bg-[#F6F5F0] text-[#252628] flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-8">
            <h2 className="font-serif text-[34px] font-medium leading-tight text-[#252628]">
              {mode === 'login' ? 'Sign in.' : 'Create account.'}
            </h2>
            <p className="text-sm text-[#656560] mt-1.5">
              {mode === 'login'
                ? 'Enter your credentials to open the analytics console.'
                : 'Register a new analyst profile backed by the local database.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <Input
                  label="Full Name"
                  placeholder="Clara Lindholm"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-white border-[#D8D8D0] text-[#252628]"
                />
                <Input
                  label="Job Title"
                  placeholder="Workforce Analyst"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-white border-[#D8D8D0] text-[#252628]"
                />
              </>
            )}

            <Input
              label="Email Address"
              type="email"
              placeholder="name@talentiq.io"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-white border-[#D8D8D0] text-[#252628]"
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPass ? 'text' : 'password'}
                placeholder="Enter password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-white border-[#D8D8D0] text-[#252628] pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 bottom-2.5 text-[#858580] hover:text-[#252628] transition-colors"
                aria-label={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <div className="rounded-[5px] border border-[#B96F59]/40 bg-[#B96F59]/10 px-3 py-2 text-xs text-[#8f4935]">
                {error}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              className="w-full h-10 mt-2"
            >
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-5 text-center text-xs text-[#656560]">
            {mode === 'login' ? (
              <>
                New to TalentIQ?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); }}
                  className="font-medium text-[#252628] underline underline-offset-4 hover:text-[#24543A]"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); }}
                  className="font-medium text-[#252628] underline underline-offset-4 hover:text-[#24543A]"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          {/* Understated Demo Account Selector */}
          <div className="mt-8 pt-6 border-t border-[#D8D8D0]">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#858580] mb-3">
              Seeded Demo Accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.role}
                  type="button"
                  onClick={() => applyDemo(acct)}
                  className="text-left rounded-[5px] border border-[#D8D8D0] bg-white px-2.5 py-2 hover:border-[#252628] transition-colors"
                >
                  <p className="text-xs font-medium text-[#252628]">{acct.role}</p>
                  <p className="text-[10px] text-[#858580] truncate">{acct.email}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
