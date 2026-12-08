import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Laptop, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ASSIGNABLE_CATEGORIES, type UserProfile } from '../types.ts';

export function ProfileView() {
  const { supabase, session, user, setUserProfile, clearSession, apiFetch } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'English');
  const [bio, setBio] = useState(user?.bio || '');
  const [interests, setInterests] = useState<string[]>(user?.interests || []);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (category: string) => {
    setInterests((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    setProfileNotice(null);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          preferredLanguage,
          bio,
          interests,
        }),
      });
      setUserProfile(res.user);
      setProfileNotice('Profile and reading interests saved to Supabase.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPasswordNotice(null);

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!supabase) {
      setError('Supabase Auth client is not initialized.');
      return;
    }

    setSavingPassword(true);
    try {
      const { error: updErr } = await supabase.auth.updateUser({ password: newPassword });
      if (updErr) throw new Error(updErr.message);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordNotice('Password updated in Supabase Authentication.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogoutAll = async () => {
    if (supabase) {
      await supabase.auth.signOut({ scope: 'global' });
    }
    await clearSession();
  };

  return (
    <div className="max-w-4xl space-y-8">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>
      )}

      {/* Profile & Reading Interests */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="font-editorial text-2xl font-semibold text-[#123B65]">Reader Profile & Preferences</h1>
            <p className="mt-1 text-sm text-slate-600">
              Update your profile and reading subjects to refine personalized recommendations.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#14B8A6] uppercase tracking-wider">
            {user?.role === 'admin' ? 'Administrator' : 'Member Account'}
          </span>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
              />
            </div>

            <div>
              <label htmlFor="profile-lang" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
                Preferred Reading Language
              </label>
              <select
                id="profile-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="English">English</option>
                <option value="Urdu">Urdu</option>
                <option value="Arabic">Arabic</option>
                <option value="French">French</option>
                <option value="Spanish">Spanish</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
              Academic Focus / Bio
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Software Engineering student exploring distributed systems and history..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#172B4D] mb-2">Reading Interest Profile</span>
            <div className="flex flex-wrap gap-1.5">
              {ASSIGNABLE_CATEGORIES.map((category) => {
                const selected = interests.includes(category);
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleInterest(category)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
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

          {profileNotice && (
            <p className="text-xs font-semibold text-[#14B8A6] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              <span>{profileNotice}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      </section>

      {/* Password Security */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="font-editorial text-xl font-semibold text-[#123B65] flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#14B8A6]" />
          <span>Update Password</span>
        </h2>

        <form onSubmit={handleChangePassword} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="new-pass" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
              New Password (minimum 8 characters)
            </label>
            <input
              id="new-pass"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="confirm-pass" className="block text-xs font-semibold text-[#172B4D] mb-1.5">
              Confirm New Password
            </label>
            <input
              id="confirm-pass"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172B4D] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
            {passwordNotice ? (
              <p className="text-xs font-semibold text-[#14B8A6] flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                <span>{passwordNotice}</span>
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-lg bg-[#123B65] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0D2B4A] transition-colors disabled:opacity-60"
            >
              {savingPassword ? 'Updating...' : 'Change Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Supabase Auth Session */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#123B65] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#14B8A6]" />
              <span>Supabase Session</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Active authenticated session details</p>
          </div>

          <button
            type="button"
            onClick={handleLogoutAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out All Devices</span>
          </button>
        </div>

        <div className="py-3 flex items-start gap-3">
          <Laptop className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#172B4D]">
              Active Supabase Auth Session ({user?.email})
            </p>
            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
              Token expires:{' '}
              {session?.expires_at
                ? new Date(session.expires_at * 1000).toLocaleString()
                : 'Managed automatically'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
