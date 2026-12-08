import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Database,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ASSIGNABLE_CATEGORIES, type UserProfile } from '../types.ts';

type AuthMode = 'login' | 'signup' | 'forgot' | 'admin';

interface AuthScreenProps {
  onNavigatePublic?: (view: 'about' | 'blog' | 'contact') => void;
}

export function AuthScreen({ onNavigatePublic }: AuthScreenProps) {
  const { supabase, supabaseConfig, recoveryMode, clearRecoveryMode, refreshProfile } = useAuth();
  const [mode, setMode] = useState<AuthMode>(recoveryMode ? 'forgot' : 'login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [interests, setInterests] = useState<string[]>(['Programming', 'Science']);
  const [newPassword, setNewPassword] = useState('');

  // Admin bootstrap state
  const [adminStatus, setAdminStatus] = useState<{
    hasAdmin: boolean;
    envSecretConfigured: boolean;
    supabaseConfigured?: boolean;
    schemaWarning?: string;
  } | null>(null);
  const [adminAction, setAdminAction] = useState<'signin' | 'claim'>('signin');
  const [adminSecret, setAdminSecret] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (recoveryMode) {
      setMode('forgot');
    }
  }, [recoveryMode]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAdminStatus(data);
        if (!data.hasAdmin) {
          setAdminAction('claim');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setSuccessMsg(null);
  };

  const toggleInterest = (category: string) => {
    setInterests((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category]
    );
  };

  const ensureConfigured = (): boolean => {
    if (!supabase || !supabaseConfig?.configured || !supabaseConfig?.serverConfigured) {
      setError(
        'Supabase connection is not configured yet. Add SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, and SUPABASE_SECRET_KEY in Google AI Studio Secrets.'
      );
      return false;
    }
    return true;
  };

  const handleLogin = async (e: React.FormEvent, requireAdmin = false) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!ensureConfigured()) return;

    setLoading(true);
    try {
      const { data, error: signInErr } = await supabase!.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInErr) {
        throw new Error(signInErr.message);
      }
      if (!data.session) {
        throw new Error('Unable to establish Supabase Auth session.');
      }

      const profile = await refreshProfile(data.session.access_token);
      if (!profile) {
        throw new Error('Signed in, but your profile table is not initialized yet. Run the Supabase SQL migrations.');
      }

      if (requireAdmin && profile.role !== 'admin') {
        await supabase!.auth.signOut();
        throw new Error('This account does not have administrator privileges.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!ensureConfigured()) return;

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: signUpErr } = await supabase!.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: window.location.origin,
        },
      });

      if (signUpErr) {
        throw new Error(signUpErr.message);
      }

      if (data.session) {
        const syncRes = await fetch('/api/auth/sync-profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${data.session.access_token}`,
          },
          body: JSON.stringify({
            fullName: fullName.trim(),
            interests,
          }),
        });
        if (!syncRes.ok) {
          const syncErr = await syncRes.json().catch(() => ({}));
          throw new Error(syncErr.error || 'Account created, but profile synchronization failed.');
        }
        await refreshProfile(data.session.access_token);
      } else {
        setSuccessMsg(
          'Account created! Please check your email inbox to confirm your address before signing in.'
        );
        setPassword('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!ensureConfigured()) return;

    setLoading(true);
    try {
      const res = await fetch('/api/auth/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, fullName, adminSecret }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to configure administrator.');

      if (data.session?.access_token && data.session?.refresh_token) {
        await supabase!.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        await refreshProfile(data.session.access_token);
      } else {
        setSuccessMsg('Administrator account configured. You may now sign in.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to configure administrator.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!ensureConfigured()) return;

    setLoading(true);
    try {
      const { error: resetErr } = await supabase!.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: window.location.origin,
      });
      if (resetErr) throw new Error(resetErr.message);
      setSuccessMsg('Password recovery instructions have been sent to your email address.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send recovery email.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRecoveryPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!ensureConfigured()) return;

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      const { error: updErr } = await supabase!.auth.updateUser({ password: newPassword });
      if (updErr) throw new Error(updErr.message);
      clearRecoveryMode();
      setNewPassword('');
      setSuccessMsg('Your password has been updated. You are now signed in.');
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  const isSupabaseMissing = supabaseConfig !== null && (!supabaseConfig.configured || !supabaseConfig.serverConfigured);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Architectural Library Panel */}
      <div className="relative lg:w-1/2 xl:w-[54%] min-h-[280px] lg:min-h-screen overflow-hidden bg-[#123B65] flex flex-col justify-between p-8 lg:p-14 text-white">
        <img
          src="/src/assets/images/kitab_hero_library_1796708392972.jpg"
          alt="Kitab Shelf architectural digital reading room"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0D2B4A]/95 via-[#123B65]/75 to-[#123B65]/55"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#14B8A6] text-[#0D2B4A]">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <span className="font-editorial text-xl font-semibold tracking-tight text-white">Kitab Shelf</span>
        </div>

        <div className="relative z-10 max-w-xl py-8 lg:py-0">
          <p className="text-xs font-medium tracking-wider uppercase text-[#14B8A6]">
            Personal Digital Library Platform
          </p>
          <h1 className="mt-3 font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight text-white">
            Curated scholarship and calm reading in one organized shelf.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-lg">
            Discover academic monographs, textbooks, reference manuals, and uploaded PDFs. Track your reading
            progress across chapters and keep a private, structured study archive.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-6 pt-6 border-t border-white/15">
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">8+</p>
              <p className="mt-1 text-xs text-slate-300">Academic Disciplines</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">PDF</p>
              <p className="mt-1 text-xs text-slate-300">In-Browser Reader</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">Private</p>
              <p className="mt-1 text-xs text-slate-300">Per-Account History</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden lg:flex items-center gap-3 text-xs text-slate-300">
          <span>Supabase Powered Catalog</span>
          <span aria-hidden="true">·</span>
          <span>Row Level Security</span>
          <span aria-hidden="true">·</span>
          <span>Role-Protected Administration</span>
        </div>
      </div>

      {/* Right Authentication Workspace */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        {onNavigatePublic && (
          <nav className="flex items-center justify-end gap-6 text-xs font-semibold text-slate-600 mb-6">
            <button
              type="button"
              onClick={() => onNavigatePublic('about')}
              className="hover:text-[#123B65] hover:underline whitespace-nowrap"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => onNavigatePublic('blog')}
              className="hover:text-[#123B65] hover:underline whitespace-nowrap"
            >
              Blog
            </button>
            <button
              type="button"
              onClick={() => onNavigatePublic('contact')}
              className="hover:text-[#123B65] hover:underline whitespace-nowrap"
            >
              Contact Us
            </button>
          </nav>
        )}

        <div className="w-full max-w-md mx-auto my-auto">
          {isSupabaseMissing && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1.5">
              <p className="font-semibold flex items-center gap-1.5">
                <Database className="h-4 w-4 text-amber-700 shrink-0" />
                <span>Supabase Environment Secrets Required</span>
              </p>
              <p className="leading-relaxed">
                Add <code className="font-mono font-semibold">SUPABASE_URL</code>,{' '}
                <code className="font-mono font-semibold">SUPABASE_PUBLISHABLE_KEY</code>, and{' '}
                <code className="font-mono font-semibold">SUPABASE_SECRET_KEY</code> in Google AI Studio Secrets,
                and run the SQL migrations in <code className="font-mono">supabase/migrations/</code>.
              </p>
            </div>
          )}

          {adminStatus?.schemaWarning && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1.5">
              <p className="font-semibold">Supabase Schema or Permissions Pending</p>
              <p className="leading-relaxed">
                Run <code className="font-mono font-semibold">001_initial_schema.sql</code>,{' '}
                <code className="font-mono font-semibold">002_seed_books.sql</code>, and{' '}
                <code className="font-mono font-semibold">003_grants_and_permissions.sql</code> in your Supabase SQL
                Editor.
              </p>
              <p className="font-mono text-[11px] text-amber-800">{adminStatus.schemaWarning}</p>
            </div>
          )}

          {/* Segmented Mode Selector */}
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-200/75 p-1 mb-8">
            {(
              [
                { id: 'login', label: 'Sign In' },
                { id: 'signup', label: 'Sign Up' },
                { id: 'forgot', label: 'Reset' },
                { id: 'admin', label: 'Admin' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchMode(tab.id)}
                className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === tab.id
                    ? 'bg-white text-[#123B65] shadow-sm'
                    : 'text-slate-600 hover:text-[#172B4D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 p-3.5 text-sm text-teal-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#14B8A6]" />
              <p>{successMsg}</p>
            </div>
          )}

          {/* SIGN IN FORM */}
          {mode === 'login' && (
            <form onSubmit={(e) => handleLogin(e, false)} className="space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#123B65]">Welcome back</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Sign in with your Supabase account to access your personal shelf and reading progress.
                </p>
              </div>

              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="reader@university.edu"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-[#172B4D]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#123B65] py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#0D2B4A] transition-colors disabled:opacity-60"
              >
                <span>{loading ? 'Signing in...' : 'Sign In to Library'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="text-center text-xs text-slate-600">
                New to Kitab Shelf?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  Create a reader account
                </button>
              </p>
            </form>
          )}

          {/* SIGN UP FORM */}
          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#123B65]">Create Reader Account</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Personalize your subjects to receive curated book recommendations.
                </p>
              </div>

              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ayesha Siddiqui"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="signup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ayesha@university.edu"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                  Password (minimum 8 characters)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="signup-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#172B4D] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#172B4D] mb-2">Reading Interests</span>
                <div className="flex flex-wrap gap-1.5">
                  {ASSIGNABLE_CATEGORIES.map((category) => {
                    const selected = interests.includes(category);
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => toggleInterest(category)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                          selected
                            ? 'bg-[#123B65] text-white border-[#123B65]'
                            : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
              >
                <span>{loading ? 'Creating account...' : 'Create Account'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* FORGOT / RESET PASSWORD */}
          {mode === 'forgot' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#123B65]">Reset Password</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {recoveryMode
                    ? 'Choose a new password for your Kitab Shelf account.'
                    : 'Enter your registered email to receive a Supabase password recovery link.'}
                </p>
              </div>

              {recoveryMode ? (
                <form onSubmit={handleConfirmRecoveryPassword} className="space-y-4">
                  <div>
                    <label htmlFor="reset-new-password" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                      New Password (minimum 8 characters)
                    </label>
                    <input
                      id="reset-new-password"
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-[#2563EB] py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
                  >
                    {loading ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRequestReset} className="space-y-4">
                  <div>
                    <label htmlFor="reset-email" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                      Registered Email
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="reader@university.edu"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-[#123B65] py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#0D2B4A] transition-colors disabled:opacity-60"
                  >
                    {loading ? 'Sending email...' : 'Send Recovery Email'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ADMIN ACCESS TAB */}
          {mode === 'admin' && (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#123B65]">Administrator Access</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Manage catalog volumes, PDF uploads, and reader permissions.
                  </p>
                </div>
                <ShieldCheck className="h-6 w-6 text-[#14B8A6] shrink-0 mt-1" />
              </div>

              {adminStatus && (!adminStatus.hasAdmin || adminStatus.envSecretConfigured) && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setAdminAction('signin')}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      adminAction === 'signin' ? 'bg-white text-[#123B65] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Admin Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminAction('claim')}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      adminAction === 'claim' ? 'bg-white text-[#123B65] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {adminStatus.hasAdmin ? 'Authorize with Passcode' : 'First-Run Admin Setup'}
                  </button>
                </div>
              )}

              {adminAction === 'signin' ? (
                <form onSubmit={(e) => handleLogin(e, true)} className="space-y-4">
                  <div>
                    <label htmlFor="admin-email" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                      Administrator Email
                    </label>
                    <input
                      id="admin-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@kitabshelf.org"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-password" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                      Password
                    </label>
                    <input
                      id="admin-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-[#123B65] py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#0D2B4A] transition-colors disabled:opacity-60"
                  >
                    {loading ? 'Verifying...' : 'Sign In as Administrator'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAdminBootstrap} className="space-y-4">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 leading-relaxed">
                    {adminStatus?.envSecretConfigured
                      ? 'Enter the server ADMIN_ACCESS_SECRET passcode along with your account details to claim administrator privileges.'
                      : 'No administrator account exists yet. Create the primary library administrator account below; this one-time setup locks automatically once claimed.'}
                  </div>
                  <div>
                    <label htmlFor="claim-name" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                      Administrator Name
                    </label>
                    <input
                      id="claim-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Dr. Zainab Tariq"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="claim-email" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                      Administrator Email
                    </label>
                    <input
                      id="claim-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="librarian@university.edu"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="claim-password" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                      Password (minimum 8 characters)
                    </label>
                    <input
                      id="claim-password"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Choose administrator password"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                  </div>
                  {adminStatus?.envSecretConfigured && (
                    <div>
                      <label htmlFor="claim-secret" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                        Admin Access Passcode
                      </label>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          id="claim-secret"
                          type="password"
                          required
                          value={adminSecret}
                          onChange={(e) => setAdminSecret(e.target.value)}
                          placeholder="Server ADMIN_ACCESS_SECRET"
                          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                        />
                      </div>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-[#123B65] py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#0D2B4A] transition-colors disabled:opacity-60"
                  >
                    {loading ? 'Provisioning...' : 'Claim Administrator Access'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        <p className="mt-8 text-center text-xs text-slate-400">
          Kitab Shelf Digital Library System
        </p>
      </div>
    </div>
  );
}
