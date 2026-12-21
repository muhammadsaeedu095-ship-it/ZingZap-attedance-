import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Search,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import type { Institution, TeacherProfile } from '../types/attendance';
import { InstitutionCodeSearchModal } from './InstitutionCodeSearchModal';

interface AuthViewProps {
  onExploreDemoPrincipal: () => void;
  onExploreDemoTeacher: () => void;
  onPrincipalRegisterRequest?: (email: string, name: string) => void;
  institutions: Institution[];
  onLoginSuccess?: (profile: TeacherProfile) => void;
}

type AuthMode = 'login' | 'signup';

export function AuthView({
  onExploreDemoPrincipal,
  onExploreDemoTeacher,
  onPrincipalRegisterRequest,
  institutions,
  onLoginSuccess,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>('login');

  // Form inputs
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<'principal' | 'teacher'>('principal');
  const [institutionCode, setInstitutionCode] = useState('');

  // States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // Institution code public lookup modal
  const [showCodeSearch, setShowCodeSearch] = useState(false);

  function resetErrors() {
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    resetErrors();

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter both email address and password.');
      return;
    }

    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      setSuccessMessage('Login successful. Loading institution register...');
      if (onLoginSuccess && cred.user) {
        // Handled by onAuthStateChanged in App.tsx
      }
    } catch (err: unknown) {
      const errStr = err instanceof Error ? err.message : String(err);
      if (errStr.includes('user-not-found') || errStr.includes('wrong-password') || errStr.includes('invalid-credential')) {
        setErrorMessage('Incorrect email address or password. Please check and try again.');
      } else if (errStr.includes('invalid-email')) {
        setErrorMessage('Invalid email format. Please check your email address.');
      } else {
        setErrorMessage(errStr);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    resetErrors();

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (!cleanName || !cleanEmail || !password || !confirmPassword) {
      setErrorMessage('All fields are required to create an institutional account.');
      return;
    }

    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify both password entries.');
      return;
    }

    if (selectedRole === 'teacher' && institutionCode.trim()) {
      const codeClean = institutionCode.trim().toUpperCase();
      const matched = institutions.find((i) => i.code.toUpperCase() === codeClean);
      if (!matched && institutions.length > 0) {
        setErrorMessage('Invalid Institution Code. Please check and try again.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      setSuccessMessage('Account created successfully!');

      if (selectedRole === 'principal' && onPrincipalRegisterRequest) {
        onPrincipalRegisterRequest(cleanEmail, cleanName);
      }
    } catch (err: unknown) {
      const errStr = err instanceof Error ? err.message : String(err);
      if (errStr.includes('email-already-in-use')) {
        setErrorMessage('An account with this email address already exists. Please log in.');
      } else {
        setErrorMessage(errStr);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    resetErrors();
    setIsSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const errStr = err instanceof Error ? err.message : String(err);
      if (!errStr.includes('popup-closed-by-user')) {
        setErrorMessage(errStr);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleForgotPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    setForgotSent(true);
  }

  return (
    <div className="min-h-screen bg-[#F7FAFE] text-[#334155] flex flex-col justify-center items-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Branding & System Overview */}
        <div className="lg:col-span-6 flex flex-col justify-center pr-0 lg:pr-4">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-[#0C2854] flex items-center justify-center text-white shadow-md shrink-0">
              <div className="relative">
                <BookOpen className="w-6 h-6 text-white" />
                <GraduationCap className="w-4 h-4 text-[#FFD45A] absolute -top-2 -right-2" />
              </div>
            </div>
            <div>
              <span className="font-display text-2xl font-extrabold tracking-tight text-[#0C2854] block leading-none">
                ClassWise
              </span>
              <span className="text-xs font-semibold text-[#0875DF] block mt-1 tracking-wide">
                Better Attendance. Brighter Future.
              </span>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0C2854] mb-3 leading-tight [text-wrap:balance]">
            Digital Student Attendance Register
          </h1>
          <div className="w-16 h-1.5 bg-[#0875DF] rounded-full mb-4" />
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-6">
            Institutional attendance management for schools, colleges, and diploma institutions. Streamlined 4-screen daily roll calls, permanent institution codes, real-time student behavior notes, and secure Principal Locker monitoring.
          </p>

          {/* Institutional Highlights */}
          <div className="space-y-3.5 border-t border-[#DCE8F5] pt-5 mb-6">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0C2854]">Permanent Institution Codes</p>
                <p className="text-xs text-[#718096]">
                  Unique codes (e.g., CW-4821) isolate institutional rosters and verify official credentials.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0C2854]">Principal Private Locker</p>
                <p className="text-xs text-[#718096]">
                  PIN &amp; biometric protected daily attendance submissions, deadline alerts, and behavior records.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Interactive Demo & Code Search Buttons */}
          <div className="p-4 rounded-2xl bg-white border border-[#DCE8F5] shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0C2854] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0875DF]" />
                <span>Instant Demo Explore</span>
              </span>
              <button
                type="button"
                onClick={() => setShowCodeSearch(true)}
                className="text-xs font-semibold text-[#0875DF] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Search className="w-3 h-3" />
                <span>Verify Institution Code</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExploreDemoPrincipal}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#0C2854] hover:bg-[#1455A5] text-white text-xs font-bold transition-all cursor-pointer text-center"
              >
                Demo as Principal
              </button>
              <button
                type="button"
                onClick={onExploreDemoTeacher}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#E7F1FC] hover:bg-[#D0E5FA] text-[#0875DF] border border-[#0875DF]/30 text-xs font-bold transition-all cursor-pointer text-center"
              >
                Demo as Faculty
              </button>
            </div>
          </div>
        </div>

        {/* Right Authentication Form Card */}
        <div className="lg:col-span-6 flex items-center">
          <div className="w-full bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-8 shadow-sm">
            {/* Mode Tabs */}
            <div className="flex border-b border-[#DCE8F5] mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  resetErrors();
                }}
                className={`flex-1 pb-3 text-sm font-bold transition-colors cursor-pointer border-b-2 text-center ${
                  mode === 'login'
                    ? 'border-[#0875DF] text-[#0875DF]'
                    : 'border-transparent text-[#718096] hover:text-[#0C2854]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  resetErrors();
                }}
                className={`flex-1 pb-3 text-sm font-bold transition-colors cursor-pointer border-b-2 text-center ${
                  mode === 'signup'
                    ? 'border-[#0875DF] text-[#0875DF]'
                    : 'border-transparent text-[#718096] hover:text-[#0C2854]'
                }`}
              >
                Create Account
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-4 p-3.5 rounded-xl bg-[#FFF0F1] border border-[#F04458]/30 text-xs text-[#F04458] font-semibold leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="mb-4 p-3.5 rounded-xl bg-[#E9F8EF] border border-[#20B45A]/30 text-xs text-[#20B45A] font-semibold leading-relaxed flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {mode === 'login' ? (
              /* LOGIN FORM */
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="faculty@college.edu"
                      className="w-full min-h-[46px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPassword(true);
                        setForgotSent(false);
                      }}
                      className="text-xs font-semibold text-[#0875DF] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[46px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <span>{isSubmitting ? 'Authenticating...' : 'Sign In to Register'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#DCE8F5]" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-[#718096]">Or continue with</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isSubmitting}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE8F5] hover:bg-slate-50 text-xs font-bold text-[#0C2854] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Sign In with Google</span>
                </button>
              </form>
            ) : (
              /* SIGN UP FORM */
              <form onSubmit={handleSignUp} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Institutional Role *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedRole('principal')}
                      className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        selectedRole === 'principal'
                          ? 'bg-[#E7F1FC] border-[#0875DF] text-[#0C2854]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5 text-[#0875DF]" />
                      <span>Principal / Head</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedRole('teacher')}
                      className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        selectedRole === 'teacher'
                          ? 'bg-[#E7F1FC] border-[#0875DF] text-[#0C2854]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <User className="w-3.5 h-3.5 text-[#0875DF]" />
                      <span>Faculty / Teacher</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Dr. Sarah Jenkins"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@college.edu"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                  />
                </div>

                {selectedRole === 'teacher' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Institution Code (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowCodeSearch(true)}
                        className="text-[11px] font-semibold text-[#0875DF] hover:underline cursor-pointer"
                      >
                        Find Code
                      </button>
                    </div>
                    <input
                      type="text"
                      value={institutionCode}
                      onChange={(e) => setInstitutionCode(e.target.value.toUpperCase())}
                      placeholder="e.g., CW-4821"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-mono text-slate-900 uppercase font-bold"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 chars"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer whitespace-nowrap mt-2"
                >
                  <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => setShowCodeSearch(true)}
                className="text-xs font-semibold text-[#0875DF] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search Permanent Institution Code</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-[#DCE8F5] rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-[#0875DF]">
                <KeyRound className="w-5 h-5" />
                <h3 className="font-display text-base font-bold text-[#0C2854]">Reset Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotPassword(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {forgotSent ? (
              <div className="space-y-4 py-2">
                <div className="p-3.5 rounded-xl bg-[#E9F8EF] text-[#20B45A] text-xs font-semibold">
                  Password reset link has been dispatched to {forgotEmail}. Please check your inbox.
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(false)}
                  className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-[#0875DF] text-white text-xs font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-3">
                <p className="text-xs text-slate-600">
                  Enter your registered institutional email to receive a secure recovery link.
                </p>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="faculty@college.edu"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 font-medium"
                />
                <button
                  type="submit"
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white font-bold text-xs"
                >
                  Send Reset Link
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Institution Code Search Modal */}
      <InstitutionCodeSearchModal
        isOpen={showCodeSearch}
        onClose={() => setShowCodeSearch(false)}
        institutions={institutions}
        onSelectInstitution={(inst) => {
          setInstitutionCode(inst.code);
          setShowCodeSearch(false);
          setMode('signup');
          setSelectedRole('teacher');
        }}
      />
    </div>
  );
}
