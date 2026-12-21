import React, { useState } from 'react';
import { LogOut, Save, UserCheck } from 'lucide-react';
import type { TeacherProfile } from '../types/attendance';
import { LIMITS, updateTeacherProfile } from '../lib/attendanceService';

interface ProfileViewProps {
  profile: TeacherProfile;
  onProfileUpdated: (updated: TeacherProfile) => void;
  onSignOut: () => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

export function ProfileView({
  profile,
  onProfileUpdated,
  onSignOut,
  onNotify,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [department, setDepartment] = useState(profile.department || '');
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) {
      onNotify('Display name cannot be empty.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateTeacherProfile(profile.uid, displayName, department);
      onProfileUpdated({
        ...profile,
        displayName: displayName.trim().slice(0, LIMITS.displayName),
        department: department.trim().slice(0, LIMITS.department),
      });
      onNotify('Profile updated successfully.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <section className="bg-white border border-[#D0E5FA] rounded-3xl p-6 sm:p-7 shadow-sm">
        <div className="flex items-center gap-3.5 mb-2">
          <div className="w-11 h-11 rounded-2xl bg-[#EAF4FF] text-[#2878D0] flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2878D0]">
              Account Settings
            </span>
            <h2 className="font-display text-xl font-bold text-[#174A82]">
              Faculty Profile
            </h2>
          </div>
        </div>
        <div className="w-12 h-1 bg-[#2878D0] rounded-full my-2.5" />
        <p className="text-xs text-slate-500 mb-6 font-mono">
          {profile.email} • Verified Faculty
        </p>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              maxLength={LIMITS.displayName}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#2878D0] focus:ring-2 focus:ring-[#2878D0]/20 focus:outline-none text-sm text-slate-900 font-medium"
            />
          </div>

          <div>
            <label htmlFor="prof-dept" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Department / Institution
            </label>
            <input
              id="prof-dept"
              type="text"
              maxLength={LIMITS.department}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g., Computer Science & Engineering"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#2878D0] focus:ring-2 focus:ring-[#2878D0]/20 focus:outline-none text-sm text-slate-900 placeholder:text-slate-400 font-medium"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#2878D0] hover:bg-[#1D65B5] active:scale-[0.99] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition-all shadow-xs cursor-pointer whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-[#E45B61] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
