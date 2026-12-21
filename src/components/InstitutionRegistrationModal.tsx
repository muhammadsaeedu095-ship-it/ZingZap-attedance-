import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Hash,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { Institution, InstitutionType } from '../types/attendance';
import { generateInstitutionCode } from '../lib/attendanceLogic';

interface InstitutionRegistrationModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onRegisterComplete: (
    institution: Institution,
    initialClasses: Array<{ name: string; code: string; sections: string[] }>,
  ) => void;
  initialPrincipalName?: string;
  initialEmail?: string;
}

const DEFAULT_PRESETS: Record<InstitutionType, Array<{ name: string; code: string; sections: string[] }>> = {
  School: [
    { name: 'Class 9', code: 'C-09', sections: ['Jinnah', 'Iqbal'] },
    { name: 'Class 10', code: 'C-10', sections: ['Jinnah', 'Iqbal'] },
  ],
  College: [
    { name: 'Intermediate Pre-Engineering', code: 'IE-01', sections: ['Section A', 'Section B'] },
    { name: 'Intermediate Pre-Medical', code: 'IM-01', sections: ['Section A', 'Section B'] },
  ],
  'Diploma College': [
    { name: 'Diploma Computer Information Tech', code: 'CIT-1', sections: ['Morning', 'Evening'] },
    { name: 'Diploma Electrical Technology', code: 'ET-1', sections: ['Morning'] },
  ],
  University: [
    { name: 'B.S. Computer Science', code: 'CS-201', sections: ['Section A', 'Section B'] },
    { name: 'B.S. Software Engineering', code: 'SE-201', sections: ['Section A'] },
  ],
};

export function InstitutionRegistrationModal({
  isOpen,
  onClose,
  onRegisterComplete,
  initialPrincipalName = '',
}: InstitutionRegistrationModalProps) {
  const [step, setStep] = useState<'form' | 'confirmation'>('form');

  const [institutionName, setInstitutionName] = useState('');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('College');
  const [principalName, setPrincipalName] = useState(initialPrincipalName);
  const [academicSystem, setAcademicSystem] = useState('Semester System');
  const [attendanceDeadline, setAttendanceDeadline] = useState('09:30');

  // Dynamic class and sections builder
  const [classList, setClassList] = useState<Array<{ name: string; code: string; sections: string[] }>>([
    { name: 'B.S. Computer Science', code: 'CS-201', sections: ['Section A', 'Section B'] },
    { name: 'B.S. Information Technology', code: 'IT-101', sections: ['Section A'] },
  ]);

  const [newClassName, setNewClassName] = useState('');
  const [newClassCode, setNewClassCode] = useState('');
  const [newClassSections, setNewClassSections] = useState('Section A, Section B');

  // Generated permanent code
  const [permanentCode] = useState(() => generateInstitutionCode());

  if (!isOpen) return null;

  function handleTypeChange(newType: InstitutionType) {
    setInstitutionType(newType);
    if (DEFAULT_PRESETS[newType]) {
      setClassList(DEFAULT_PRESETS[newType]);
    }
  }

  function handleAddClass() {
    if (!newClassName.trim()) return;
    const sections = newClassSections
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setClassList((prev) => [
      ...prev,
      {
        name: newClassName.trim(),
        code: newClassCode.trim() || `C-${prev.length + 1}`,
        sections: sections.length > 0 ? sections : ['Section A'],
      },
    ]);

    setNewClassName('');
    setNewClassCode('');
    setNewClassSections('Section A, Section B');
  }

  function handleRemoveClass(idx: number) {
    setClassList((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleProceedToConfirmation(e: React.FormEvent) {
    e.preventDefault();
    if (!institutionName.trim() || !principalName.trim() || classList.length === 0) {
      return;
    }
    setStep('confirmation');
  }

  function handleFinalConfirm() {
    const institution: Institution = {
      id: `inst-${Date.now()}`,
      code: permanentCode,
      name: institutionName.trim(),
      type: institutionType,
      principalName: principalName.trim(),
      academicSystem,
      numberOfClasses: classList.length,
      classNames: classList.map((c) => c.name),
      attendanceDeadline,
    };

    onRegisterComplete(institution, classList);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inst-reg-title"
    >
      <div className="w-full max-w-2xl bg-white border border-[#DCE8F5] rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="px-6 py-5 bg-[#0C2854] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0875DF] flex items-center justify-center text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 id="inst-reg-title" className="font-display text-lg font-bold">
                {step === 'form' ? 'Register Your Institution' : 'Confirm Institution Details'}
              </h2>
              <p className="text-xs text-[#E7F1FC]">
                {step === 'form'
                  ? 'Define your official academic structure and roll call schedules'
                  : 'Review permanent details and assigned institution code'}
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-300 hover:text-white p-1 rounded-lg"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {step === 'form' ? (
          <form onSubmit={handleProceedToConfirmation} className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Institution Name *
                </label>
                <input
                  type="text"
                  required
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  placeholder="e.g., Apex Model College"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Institution Type *
                </label>
                <select
                  value={institutionType}
                  onChange={(e) => handleTypeChange(e.target.value as InstitutionType)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-medium text-slate-900"
                >
                  <option value="School">School</option>
                  <option value="College">College</option>
                  <option value="Diploma College">Diploma College</option>
                  <option value="University">University</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Principal or Headmaster Name *
                </label>
                <input
                  type="text"
                  required
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  placeholder="e.g., Dr. M. S. Khan"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Academic System *
                </label>
                <select
                  value={academicSystem}
                  onChange={(e) => setAcademicSystem(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-medium text-slate-900"
                >
                  <option value="Semester System">Semester System</option>
                  <option value="Annual Examination System">Annual Examination System</option>
                  <option value="Term System">Term System</option>
                  <option value="Trimester System">Trimester System</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Daily Attendance Submission Deadline
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="time"
                  value={attendanceDeadline}
                  onChange={(e) => setAttendanceDeadline(e.target.value)}
                  className="w-40 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-mono text-slate-900 font-bold"
                />
                <span className="text-xs text-slate-500">
                  Teachers must submit attendance by this time. 30 minutes after deadline generates an alert for the Principal.
                </span>
              </div>
            </div>

            {/* Academic Structure: Classes & Sections */}
            <div className="border border-[#DCE8F5] rounded-2xl p-4 bg-[#F7FAFE]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#0875DF]" />
                  <span className="text-sm font-bold text-[#0C2854]">
                    Registered Classes &amp; Sections ({classList.length})
                  </span>
                </div>
                <span className="text-xs text-slate-500">Customize to match your institution</span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {classList.map((cls, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white border border-[#DCE8F5] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0C2854] truncate">{cls.name}</span>
                        {cls.code && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E7F1FC] text-[#0875DF] font-semibold">
                            {cls.code}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-500 mt-0.5">
                        Sections: {cls.sections.join(', ')}
                      </p>
                    </div>
                    {classList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveClass(idx)}
                        className="text-slate-400 hover:text-[#F04458] p-1 cursor-pointer"
                        title="Remove class"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add Custom Class Row */}
              <div className="mt-3 pt-3 border-t border-[#DCE8F5] grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Class name (e.g. Class 11)"
                  className="sm:col-span-5 min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-800"
                />
                <input
                  type="text"
                  value={newClassCode}
                  onChange={(e) => setNewClassCode(e.target.value)}
                  placeholder="Code (e.g. C-11)"
                  className="sm:col-span-2 min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-mono text-slate-800"
                />
                <input
                  type="text"
                  value={newClassSections}
                  onChange={(e) => setNewClassSections(e.target.value)}
                  placeholder="Sections (comma separated)"
                  className="sm:col-span-3 min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-800"
                />
                <button
                  type="button"
                  onClick={handleAddClass}
                  className="sm:col-span-2 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="submit"
                disabled={!institutionName.trim() || !principalName.trim() || classList.length === 0}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] disabled:opacity-50 text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <span>Continue to Confirmation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        ) : (
          /* Confirmation Screen */
          <div className="p-6 space-y-6">
            <div className="text-center max-w-md mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-[#E9F8EF] border border-[#20B45A]/30 text-[#20B45A] flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#0C2854]">
                Confirm Institutional Registration
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Please verify the registration details below. Your permanent Institution Code will be assigned immediately.
              </p>
            </div>

            {/* Permanent Code Card */}
            <div className="bg-[#E7F1FC] border-2 border-[#0875DF]/30 rounded-2xl p-5 text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
                Permanent Institution Code
              </span>
              <div className="font-mono text-3xl font-extrabold text-[#0C2854] tracking-widest my-1">
                {permanentCode}
              </div>
              <p className="text-[11px] text-[#334155] max-w-sm mx-auto">
                This code identifies your institution permanently. Share it with faculty members so they can connect their registers.
              </p>
            </div>

            {/* Summary Details */}
            <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 divide-y divide-slate-100 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">Institution Name</span>
                <span className="font-bold text-[#0C2854]">{institutionName}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">Institution Type</span>
                <span className="font-semibold text-slate-800">{institutionType}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">Principal / Headmaster</span>
                <span className="font-bold text-[#0C2854]">{principalName}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">Academic System</span>
                <span className="font-semibold text-slate-800">{academicSystem}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">Configured Classes</span>
                <span className="font-mono font-bold text-[#0875DF]">{classList.length} Classes</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-500">Attendance Deadline</span>
                <span className="font-mono font-bold text-slate-800">{attendanceDeadline}</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="min-h-[44px] px-5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Back to Edit
              </button>
              <button
                type="button"
                onClick={handleFinalConfirm}
                className="min-h-[46px] px-7 py-2.5 rounded-xl bg-[#20B45A] hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer shadow-md"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Confirm &amp; Proceed to ClassWise</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
