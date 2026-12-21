import { useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Copy,
  KeyRound,
  LogOut,
  Shield,
  User,
} from 'lucide-react';
import type { Institution, PrincipalSecurity, TeacherProfile } from '../types/attendance';

interface SettingsViewProps {
  profile: TeacherProfile;
  institution: Institution | null;
  securityConfig: PrincipalSecurity | null;
  onUpdateDeadline?: (newDeadline: string) => void;
  onUpdateSecurityPin?: (newPin: string) => void;
  onSignOut: () => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

export function SettingsView({
  profile,
  institution,
  securityConfig,
  onUpdateDeadline,
  onUpdateSecurityPin,
  onSignOut,
  onNotify,
}: SettingsViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [deadline, setDeadline] = useState(institution?.attendanceDeadline || '09:30');

  // Change PIN state
  const [showPinChange, setShowPinChange] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  function handleCopyCode() {
    if (!institution?.code) return;
    navigator.clipboard.writeText(institution.code);
    setCopiedCode(true);
    onNotify(`Institution Code ${institution.code} copied to clipboard!`);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  function handleSaveDeadline(e: React.FormEvent) {
    e.preventDefault();
    if (onUpdateDeadline) {
      onUpdateDeadline(deadline);
      onNotify('Daily attendance deadline updated.');
    }
  }

  function handlePinChangeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPinError(null);

    const actual = securityConfig?.pin || '1234';
    if (currentPin !== actual) {
      setPinError('Current PIN is incorrect.');
      return;
    }

    if (newPin.length !== 4) {
      setPinError('New PIN must be 4 digits.');
      return;
    }

    if (newPin !== confirmNewPin) {
      setPinError('New PIN entries do not match.');
      return;
    }

    if (onUpdateSecurityPin) {
      onUpdateSecurityPin(newPin);
      onNotify('Principal Locker PIN changed successfully.');
      setShowPinChange(false);
      setCurrentPin('');
      setNewPin('');
      setConfirmNewPin('');
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0C2854]">
          Institutional Settings
        </h2>
        <p className="text-xs sm:text-sm text-[#718096] mt-0.5">
          Manage institution credentials, attendance schedules, and Principal security
        </p>
      </div>

      {/* 1. Permanent Institution Details & Code */}
      <section className="bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
              Institution Credentials
            </span>
            <h3 className="font-display text-lg font-bold text-[#0C2854]">
              {institution?.name || 'ClassWise Model College'}
            </h3>
          </div>
        </div>

        {/* Permanent Code Banner */}
        <div className="p-4 rounded-2xl bg-[#E7F1FC] border border-[#0875DF]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-[#0875DF] uppercase tracking-wider">
              Permanent Institution Code
            </span>
            <div className="font-mono text-2xl font-extrabold text-[#0C2854] tracking-widest mt-0.5">
              {institution?.code || 'CW-4821'}
            </div>
            <p className="text-[11px] text-[#334155] mt-1">
              Faculty members use this permanent code to authenticate and join your institution.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-[#0875DF]/30 hover:bg-[#D0E5FA] text-[#0875DF] text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-2xs self-start sm:self-auto"
          >
            {copiedCode ? <Check className="w-4 h-4 text-[#20B45A]" /> : <Copy className="w-4 h-4" />}
            <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block mb-0.5">Institution Type</span>
            <span className="font-bold text-slate-800">{institution?.type || 'College'}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block mb-0.5">Principal / Head</span>
            <span className="font-bold text-slate-800">
              {institution?.principalName || 'Dr. M. S. Khan'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block mb-0.5">Academic System</span>
            <span className="font-bold text-slate-800">
              {institution?.academicSystem || 'Semester System'}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Attendance Schedule & Deadline */}
      <section className="bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
              Attendance Policy
            </span>
            <h3 className="font-display text-lg font-bold text-[#0C2854]">
              Daily Submission Deadline
            </h3>
          </div>
        </div>

        <form onSubmit={handleSaveDeadline} className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <input
            type="time"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-40 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] text-sm font-mono font-bold text-[#0C2854]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            Update Deadline
          </button>
          <span className="text-xs text-[#718096]">
            Sessions incomplete 30 minutes after this deadline trigger an alert for the Principal.
          </span>
        </form>
      </section>

      {/* 3. Principal Security PIN (Only visible to Principal) */}
      {profile.role === 'principal' && (
        <section className="bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0C2854] text-white flex items-center justify-center">
                <Shield className="w-5 h-5 text-[#FFD45A]" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
                  Security Vault
                </span>
                <h3 className="font-display text-lg font-bold text-[#0C2854]">
                  Principal Locker PIN
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPinChange(!showPinChange)}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#E7F1FC] hover:bg-[#D0E5FA] text-[#0875DF] text-xs font-bold cursor-pointer transition-colors"
            >
              {showPinChange ? 'Cancel' : 'Change PIN'}
            </button>
          </div>

          {showPinChange && (
            <form onSubmit={handlePinChangeSubmit} className="p-4 rounded-2xl bg-[#F7FAFE] border border-[#DCE8F5] space-y-3">
              {pinError && (
                <div className="p-2.5 rounded-xl bg-[#FFF0F1] text-xs text-[#F04458] font-bold">
                  {pinError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current PIN
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value)}
                    placeholder="••••"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-mono text-center text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    New 4-Digit PIN
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="••••"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-mono text-center text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm New PIN
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={confirmNewPin}
                    onChange={(e) => setConfirmNewPin(e.target.value)}
                    placeholder="••••"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-mono text-center text-sm font-bold"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-5 py-2 rounded-xl bg-[#20B45A] hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Save New PIN
              </button>
            </form>
          )}
        </section>
      )}

      {/* 4. User Profile & Sign Out */}
      <section className="bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center font-display font-extrabold text-base">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#0C2854]">{profile.displayName}</h4>
            <p className="text-xs text-slate-500 font-mono">{profile.email} • {profile.role === 'principal' ? 'Principal' : 'Faculty'}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FFF0F1] hover:bg-red-100 border border-[#F04458]/30 text-[#F04458] text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </section>
    </div>
  );
}
