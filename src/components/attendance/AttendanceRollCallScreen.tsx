import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { AttendanceStatus, ClassSection, CourseClass, Student } from '../../types/attendance';

interface AttendanceRollCallScreenProps {
  roster: Student[];
  currentIndex: number;
  marks: Record<string, AttendanceStatus | ''>;
  selectedClass: CourseClass | undefined;
  selectedSection: ClassSection | undefined;
  selectedDate: string;
  onSelectMark: (studentId: string, status: AttendanceStatus) => void;
  onPreviousStudent: () => void;
  onExitRollCall: () => void;
}

export function AttendanceRollCallScreen({
  roster,
  currentIndex,
  marks,
  selectedClass,
  selectedSection,
  selectedDate,
  onSelectMark,
  onPreviousStudent,
  onExitRollCall,
}: AttendanceRollCallScreenProps) {
  const currentStudent = roster[currentIndex];
  const total = roster.length;
  const currentMark = currentStudent ? marks[currentStudent.id] || '' : '';
  const [animatingStatus, setAnimatingStatus] = useState<AttendanceStatus | null>(null);

  if (!currentStudent) {
    return null;
  }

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

  const progressPercent = Math.round(((currentIndex + 1) / total) * 100);

  function handleMark(status: AttendanceStatus) {
    setAnimatingStatus(status);
    setTimeout(() => {
      setAnimatingStatus(null);
      onSelectMark(currentStudent.id, status);
    }, 120);
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Top Header Information Card */}
      <div className="bg-white border border-[#D0E5FA] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={onExitRollCall}
            className="inline-flex items-center gap-1 text-[#2878D0] hover:text-[#174A82] font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Setup</span>
          </button>
          <span className="font-semibold text-slate-600">{formattedDate}</span>
        </div>

        {/* Class, Section & Attendance Date Info */}
        <div className="bg-[#EAF4FF] border border-[#D0E5FA] rounded-xl p-3 text-center">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2878D0]">
            <span>SCREEN 1 • INDIVIDUAL ROLL CALL</span>
          </div>
          <h2 className="text-lg font-bold font-display text-[#174A82] mt-0.5 truncate">
            {selectedClass?.name || 'Class Attendance'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Section:{' '}
            <span className="font-semibold text-[#174A82]">
              {selectedSection ? selectedSection.name : 'All Sections'}
            </span>{' '}
            • Date: <span className="font-mono font-semibold text-[#174A82]">{selectedDate}</span>
          </p>
        </div>

        {/* Progress Bar & Counter */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#174A82]">
              Student {currentIndex + 1} of {total}
            </span>
            <span className="font-mono text-[#2878D0]">{progressPercent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#2878D0] to-[#174A82] rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Student Information Card */}
      <div className="bg-white border-2 border-[#D0E5FA] rounded-3xl p-6 sm:p-7 shadow-sm text-center relative overflow-hidden">
        {/* Subtle decorative accent line */}
        <div className="w-16 h-1 bg-[#2878D0] rounded-full mx-auto mb-4" />

        <div className="inline-block px-3.5 py-1 rounded-full bg-[#EAF4FF] border border-[#D0E5FA] text-xs font-mono font-bold text-[#174A82] mb-3">
          Roll Number: {currentStudent.rollNumber}
        </div>

        <h3 className="text-2xl sm:text-3xl font-extrabold font-display text-[#174A82] tracking-tight mb-1">
          {currentStudent.name}
        </h3>

        <p className="text-xs text-slate-500 mb-6">
          {selectedClass?.name} {selectedSection ? `• ${selectedSection.name}` : ''}
        </p>

        {/* THREE LARGE VERTICALLY STACKED ATTENDANCE BUTTONS */}
        <div className="space-y-3.5" role="group" aria-label={`Attendance options for ${currentStudent.name}`}>
          {/* 1. PRESENT - Green #20B45A with #FFFFFF text */}
          <button
            type="button"
            onClick={() => handleMark('P')}
            className={`w-full min-h-[60px] px-6 py-3.5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-between transition-all duration-150 cursor-pointer shadow-sm ${
              currentMark === 'P' || animatingStatus === 'P'
                ? 'bg-[#20B45A] text-white ring-4 ring-[#20B45A]/30 scale-[1.01]'
                : 'bg-[#20B45A] hover:bg-[#1a9a4c] active:scale-[0.98] text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-white" />
              <span className="tracking-wide text-white">PRESENT</span>
            </div>
            <span className="text-xs font-semibold bg-emerald-800/50 text-white px-2.5 py-1 rounded-full">
              P
            </span>
          </button>

          {/* 2. LEAVE - Amber #F4B942 with #0C2854 text */}
          <button
            type="button"
            onClick={() => handleMark('L')}
            className={`w-full min-h-[60px] px-6 py-3.5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-between transition-all duration-150 cursor-pointer shadow-sm border border-[#F4B942]/40 ${
              currentMark === 'L' || animatingStatus === 'L'
                ? 'bg-[#F4B942] text-[#0C2854] ring-4 ring-[#F4B942]/40 scale-[1.01]'
                : 'bg-[#F4B942] hover:bg-[#e2a835] active:scale-[0.98] text-[#0C2854]'
            }`}
          >
            <div className="flex items-center gap-3">
              <Clock className="w-6 h-6 text-[#0C2854]" />
              <span className="tracking-wide text-[#0C2854]">LEAVE</span>
            </div>
            <span className="text-xs font-bold bg-[#0C2854]/20 text-[#0C2854] px-2.5 py-1 rounded-full">
              L
            </span>
          </button>

          {/* 3. ABSENT - Red #F04458 with #FFFFFF text */}
          <button
            type="button"
            onClick={() => handleMark('A')}
            className={`w-full min-h-[60px] px-6 py-3.5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-between transition-all duration-150 cursor-pointer shadow-sm ${
              currentMark === 'A' || animatingStatus === 'A'
                ? 'bg-[#F04458] text-white ring-4 ring-[#F04458]/30 scale-[1.01]'
                : 'bg-[#F04458] hover:bg-[#dc3548] active:scale-[0.98] text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <XCircle className="w-6 h-6 text-white" />
              <span className="tracking-wide text-white">ABSENT</span>
            </div>
            <span className="text-xs font-semibold bg-red-800/50 text-white px-2.5 py-1 rounded-full">
              A
            </span>
          </button>
        </div>

        {/* Navigation / Step Back Support */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
          {currentIndex > 0 ? (
            <button
              type="button"
              onClick={onPreviousStudent}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous Student</span>
            </button>
          ) : (
            <span className="text-slate-400">First student in roster</span>
          )}

          <span className="text-slate-500 font-mono">
            {currentIndex + 1} / {total}
          </span>
        </div>
      </div>
    </div>
  );
}
