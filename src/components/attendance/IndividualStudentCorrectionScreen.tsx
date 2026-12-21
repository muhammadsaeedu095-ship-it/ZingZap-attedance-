import { useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { AttendanceStatus, Student } from '../../types/attendance';

interface IndividualStudentCorrectionScreenProps {
  student: Student;
  currentStatus: AttendanceStatus | '';
  selectedDate: string;
  onConfirm: (studentId: string, newStatus: AttendanceStatus) => void;
  onCancel: () => void;
}

export function IndividualStudentCorrectionScreen({
  student,
  currentStatus,
  selectedDate,
  onConfirm,
  onCancel,
}: IndividualStudentCorrectionScreenProps) {
  const [selectedStatus, setSelectedStatus] = useState<AttendanceStatus>(
    (currentStatus as AttendanceStatus) || 'A',
  );

  // Formatted date string
  const dateObj = new Date(selectedDate + 'T00:00:00');
  const formattedDate = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : selectedDate;

  function handleConfirm() {
    onConfirm(student.id, selectedStatus);
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Header with Date: Today */}
      <div className="bg-white border border-[#D0E5FA] rounded-2xl p-4 sm:p-5 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-[#2878D0] hover:text-[#174A82] font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
          <div className="text-right">
            <span className="text-[11px] text-slate-400 block">Date</span>
            <span className="font-semibold text-slate-700">{formattedDate}</span>
          </div>
        </div>

        <div className="text-center pt-1">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2878D0]">
            SCREEN 4 • INDIVIDUAL CORRECTION
          </span>
          <h2 className="text-lg font-bold font-display text-[#174A82]">
            Correct Student Attendance
          </h2>
          <div className="w-12 h-1 bg-[#2878D0] rounded-full mx-auto my-1.5" />
        </div>
      </div>

      {/* Main Correction Card Following Hand-Drawn Design */}
      <div className="bg-white border-2 border-[#D0E5FA] rounded-3xl p-6 sm:p-7 shadow-sm text-center space-y-5">
        {/* STUDENT INFORMATION: Student Name & Roll Number near the top */}
        <div className="space-y-1">
          <div className="inline-block px-3 py-1 rounded-full bg-[#EAF4FF] border border-[#D0E5FA] text-xs font-mono font-bold text-[#174A82]">
            Roll Number: {student.rollNumber}
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold font-display text-[#174A82] tracking-tight">
            {student.name}
          </h3>
          <p className="text-xs text-slate-500">
            Current Record Status:{' '}
            <span className="font-bold text-[#E45B61]">
              {currentStatus === 'P' ? 'Present' : currentStatus === 'L' ? 'Leave' : 'Absent'}
            </span>
          </p>
        </div>

        {/* THREE LARGE VERTICALLY STACKED BUTTONS */}
        <div className="space-y-3.5 pt-2" role="radiogroup" aria-label="Select updated attendance status">
          {/* 1. PRESENT — Green #20B45A */}
          <button
            type="button"
            onClick={() => setSelectedStatus('P')}
            role="radio"
            aria-checked={selectedStatus === 'P'}
            className={`w-full min-h-[58px] px-6 py-3.5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-between transition-all duration-150 cursor-pointer shadow-sm ${
              selectedStatus === 'P'
                ? 'bg-[#20B45A] text-white ring-4 ring-[#20B45A]/40 scale-[1.01] shadow-md'
                : 'bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 border border-emerald-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <CheckCircle2
                className={`w-6 h-6 ${selectedStatus === 'P' ? 'text-white' : 'text-[#20B45A]'}`}
              />
              <span className="tracking-wide">PRESENT</span>
            </div>
            {selectedStatus === 'P' ? (
              <span className="w-7 h-7 rounded-full bg-white/25 flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </span>
            ) : (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800">
                P
              </span>
            )}
          </button>

          {/* 2. LEAVE — Amber #F4B942 */}
          <button
            type="button"
            onClick={() => setSelectedStatus('L')}
            role="radio"
            aria-checked={selectedStatus === 'L'}
            className={`w-full min-h-[58px] px-6 py-3.5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-between transition-all duration-150 cursor-pointer shadow-sm ${
              selectedStatus === 'L'
                ? 'bg-[#F4B942] text-[#0C2854] ring-4 ring-[#F4B942]/50 scale-[1.01] shadow-md border border-[#F4B942]'
                : 'bg-[#FFF7E5] hover:bg-[#FFE9BA] text-[#0C2854] border border-[#F4B942]/50'
            }`}
          >
            <div className="flex items-center gap-3">
              <Clock
                className={`w-6 h-6 ${selectedStatus === 'L' ? 'text-[#0C2854]' : 'text-[#B45309]'}`}
              />
              <span className="tracking-wide text-[#0C2854]">LEAVE</span>
            </div>
            {selectedStatus === 'L' ? (
              <span className="w-7 h-7 rounded-full bg-[#0C2854]/20 flex items-center justify-center">
                <Check className="w-4 h-4 text-[#0C2854]" />
              </span>
            ) : (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#FFE9BA] text-[#0C2854]">
                L
              </span>
            )}
          </button>

          {/* 3. ABSENT — Red #F04458 */}
          <button
            type="button"
            onClick={() => setSelectedStatus('A')}
            role="radio"
            aria-checked={selectedStatus === 'A'}
            className={`w-full min-h-[58px] px-6 py-3.5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-between transition-all duration-150 cursor-pointer shadow-sm ${
              selectedStatus === 'A'
                ? 'bg-[#F04458] text-white ring-4 ring-[#F04458]/40 scale-[1.01] shadow-md'
                : 'bg-red-50 hover:bg-red-100 text-red-800 border border-red-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <XCircle
                className={`w-6 h-6 ${selectedStatus === 'A' ? 'text-white' : 'text-[#F04458]'}`}
              />
              <span className="tracking-wide">ABSENT</span>
            </div>
            {selectedStatus === 'A' ? (
              <span className="w-7 h-7 rounded-full bg-white/25 flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </span>
            ) : (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-200 text-red-800">
                A
              </span>
            )}
          </button>
        </div>

        {/* BOTTOM: CONFIRM BUTTON */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full min-h-[52px] px-6 py-3 rounded-2xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] text-white font-bold text-base sm:text-lg inline-flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
          >
            <Check className="w-5 h-5" />
            <span>CONFIRM</span>
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
          >
            Return to Absent List without changing
          </button>
        </div>
      </div>
    </div>
  );
}
