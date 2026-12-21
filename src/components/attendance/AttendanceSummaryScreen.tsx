import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import type { AttendanceTotals } from '../../lib/attendanceLogic';
import type { ClassSection, CourseClass } from '../../types/attendance';

interface AttendanceSummaryScreenProps {
  selectedClass: CourseClass | undefined;
  selectedSection: ClassSection | undefined;
  selectedDate: string;
  totals: AttendanceTotals;
  isSaving: boolean;
  onOpenAbsentCorrection: () => void;
  onReturnToRollCall: () => void;
  onSubmitAttendance: () => Promise<void>;
}

export function AttendanceSummaryScreen({
  selectedClass,
  selectedSection,
  selectedDate,
  totals,
  isSaving,
  onOpenAbsentCorrection,
  onReturnToRollCall,
  onSubmitAttendance,
}: AttendanceSummaryScreenProps) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Formatted date
  const dateObj = new Date(selectedDate + 'T00:00:00');
  const formattedDate = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : selectedDate;

  async function handleFinalSubmit() {
    setShowConfirmModal(false);
    await onSubmitAttendance();
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Top Header Section */}
      <div className="bg-white border border-[#D0E5FA] rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
          <button
            type="button"
            onClick={onReturnToRollCall}
            className="inline-flex items-center gap-1.5 text-[#2878D0] hover:text-[#174A82] font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Review Roll Call</span>
          </button>
          <div className="flex items-center gap-1 font-mono font-medium text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-[#2878D0]" />
            <span>{selectedDate}</span>
          </div>
        </div>

        <div className="text-center pt-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2878D0]">
            SCREEN 2 • CLASS ATTENDANCE SUMMARY
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#174A82] mt-1 tracking-tight">
            TODAY'S ATTENDANCE
          </h2>
          {/* Small decorative red accent line */}
          <div className="w-16 h-1 bg-[#E45B61] rounded-full mx-auto my-2.5" />
          <p className="text-sm font-semibold text-slate-700">
            {selectedClass?.name || 'Class'}{' '}
            {selectedSection ? `• Section ${selectedSection.name}` : '• All Sections'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{formattedDate}</p>
        </div>
      </div>

      {/* THREE SEPARATE ATTENDANCE COUNTERS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        {/* PRESENT COUNTER - Green #20B45A */}
        <div className="bg-white border-2 border-emerald-200 rounded-2xl p-4 sm:p-5 shadow-sm text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#20B45A]" />
          <div className="w-9 h-9 rounded-full bg-[#E9F8EF] text-[#20B45A] mx-auto flex items-center justify-center mb-2">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#20B45A]">PRESENT</p>
          <p className="text-3xl sm:text-4xl font-extrabold font-mono text-[#20B45A] mt-1 tabular-nums">
            {totals.present}
          </p>
          <span className="text-[11px] text-emerald-700/80 mt-1 inline-block">
            {totals.total > 0 ? Math.round((totals.present / totals.total) * 100) : 0}% of class
          </span>
        </div>

        {/* LEAVE COUNTER - Amber #F4B942 */}
        <div className="bg-white border-2 border-[#F4B942]/50 rounded-2xl p-4 sm:p-5 shadow-sm text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#F4B942]" />
          <div className="w-9 h-9 rounded-full bg-[#FFF7E5] text-[#0C2854] mx-auto flex items-center justify-center mb-2">
            <Clock className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0C2854]">LEAVE</p>
          <p className="text-3xl sm:text-4xl font-extrabold font-mono text-[#0C2854] mt-1 tabular-nums">
            {totals.leave}
          </p>
          <span className="text-[11px] text-[#0C2854]/80 mt-1 inline-block">
            {totals.total > 0 ? Math.round((totals.leave / totals.total) * 100) : 0}% on approved leave
          </span>
        </div>

        {/* ABSENT COUNTER - Red #F04458 */}
        <div className="bg-white border-2 border-red-200 rounded-2xl p-4 sm:p-5 shadow-sm text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#F04458]" />
          <div className="w-9 h-9 rounded-full bg-[#FFF0F1] text-[#F04458] mx-auto flex items-center justify-center mb-2">
            <XCircle className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#F04458]">ABSENT</p>
          <p className="text-3xl sm:text-4xl font-extrabold font-mono text-[#F04458] mt-1 tabular-nums">
            {totals.absent}
          </p>
          <span className="text-[11px] text-red-700/80 mt-1 inline-block">
            {totals.total > 0 ? Math.round((totals.absent / totals.total) * 100) : 0}% absent students
          </span>
        </div>
      </div>

      {/* Total Strength Bar */}
      <div className="bg-[#EAF4FF] border border-[#D0E5FA] rounded-xl p-3.5 flex items-center justify-between text-xs font-medium text-[#174A82]">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#2878D0]" />
          <span>Total Section Enrolled</span>
        </div>
        <span className="font-mono font-bold text-sm text-[#174A82]">{totals.total} Students</span>
      </div>

      {/* Review & Correction Actions */}
      <div className="bg-white border border-[#D0E5FA] rounded-2xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#174A82]">Review & Correction Process</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Before final confirmation, review and correct attendance. Attendance is not permanently locked until submitted.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Correction List Button */}
          <button
            type="button"
            onClick={onOpenAbsentCorrection}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer border ${
              totals.absent > 0
                ? 'bg-red-50 hover:bg-red-100 border-[#E45B61]/40 text-[#E45B61]'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>
              {totals.absent > 0
                ? `Correct Absent Students (${totals.absent})`
                : 'View Absent List (0)'}
            </span>
          </button>

          {/* Re-visit Roll Call */}
          <button
            type="button"
            onClick={onReturnToRollCall}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retake / Review Roll Call</span>
          </button>
        </div>

        {/* Clear Submit Attendance Button */}
        <div className="pt-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => setShowConfirmModal(true)}
            className="w-full min-h-[52px] px-6 py-3 rounded-2xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] disabled:opacity-60 text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
          >
            <Send className="w-5 h-5" />
            <span>{isSaving ? 'Submitting to Database...' : 'Submit Attendance'}</span>
          </button>
          <p className="text-[11px] text-center text-slate-500 mt-2">
            Final attendance record is saved securely to database only after confirmation.
          </p>
        </div>
      </div>

      {/* Confirmation Modal Before Permanent Submission */}
      {showConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-150"
        >
          <div className="bg-white border border-[#D0E5FA] rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF4FF] text-[#2878D0] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-[#2878D0]" />
            </div>

            <div className="text-center">
              <h3 id="confirm-modal-title" className="text-xl font-bold font-display text-[#174A82]">
                Confirm Attendance Submission
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Are you sure you want to finalize and submit attendance for{' '}
                <span className="font-semibold text-slate-900">{selectedClass?.name}</span> on{' '}
                <span className="font-mono font-semibold text-[#174A82]">{selectedDate}</span>?
              </p>
            </div>

            {/* Attendance breakdown in modal */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[11px] text-emerald-700 font-bold">PRESENT</span>
                <p className="text-lg font-bold font-mono text-[#16A34A]">{totals.present}</p>
              </div>
              <div>
                <span className="text-[11px] text-[#78350F] font-bold">LEAVE</span>
                <p className="text-lg font-bold font-mono text-[#B45309]">{totals.leave}</p>
              </div>
              <div>
                <span className="text-[11px] text-red-700 font-bold">ABSENT</span>
                <p className="text-lg font-bold font-mono text-[#E45B61]">{totals.absent}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                Review More
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#2878D0] hover:bg-[#1D65B5] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Yes, Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
