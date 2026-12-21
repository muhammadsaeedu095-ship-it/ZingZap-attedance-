import { useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronRight, Edit3, Save, UserX } from 'lucide-react';
import type { Student } from '../../types/attendance';

interface AbsentCorrectionListScreenProps {
  absentStudents: Student[];
  selectedDate: string;
  onCorrectStudent: (student: Student) => void;
  onSaveAndReturn: () => void;
}

export function AbsentCorrectionListScreen({
  absentStudents,
  selectedDate,
  onCorrectStudent,
  onSaveAndReturn,
}: AbsentCorrectionListScreenProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    absentStudents[0]?.id || '',
  );

  const selectedStudent = absentStudents.find((s) => s.id === selectedStudentId);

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

  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Top Header Card */}
      <div className="bg-white border border-[#D0E5FA] rounded-2xl p-5 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={onSaveAndReturn}
            className="inline-flex items-center gap-1.5 text-[#2878D0] hover:text-[#174A82] font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Attendance Summary</span>
          </button>
          <span className="font-semibold text-slate-600">{formattedDate}</span>
        </div>

        <div className="text-center pt-2">
          <span className="text-xs font-bold uppercase tracking-wider text-red-600">
            SCREEN 3 • CORRECTION LIST
          </span>
          {/* Exact Red Heading Specified by User */}
          <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#E45B61] mt-1 tracking-tight">
            ABSENT — TODAY'S ATTENDANCE
          </h2>
          {/* Small red decorative accent line */}
          <div className="w-14 h-1 bg-[#E45B61] rounded-full mx-auto my-2" />
          <p className="text-xs text-slate-600">
            Select an absent student and tap <strong className="text-slate-800">CORRECT</strong> to change their attendance status.
          </p>
        </div>
      </div>

      {/* Absent Students List */}
      <div className="bg-white border border-[#D0E5FA] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        {absentStudents.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-800">No absent students found.</p>
              <p className="text-xs text-slate-500 mt-1">
                All students are marked Present or on Approved Leave.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5" role="radiogroup" aria-label="Select an absent student to correct">
            {absentStudents.map((stu) => {
              const isSelected = stu.id === selectedStudentId;

              return (
                <div
                  key={stu.id}
                  onClick={() => setSelectedStudentId(stu.id)}
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setSelectedStudentId(stu.id);
                    }
                  }}
                  className={`p-3.5 sm:p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-red-50/70 border-[#E45B61] ring-2 ring-[#E45B61]/20 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected ? 'border-[#E45B61] bg-[#E45B61]' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                        {stu.name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        Roll: <span className="font-semibold text-[#174A82]">{stu.rollNumber}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-full bg-red-100 text-[#E45B61] text-xs font-bold font-mono">
                      Absent
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCorrectStudent(stu);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#2878D0] text-xs font-semibold text-[#2878D0] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* BOTTOM TWO SEPARATE BUTTONS: CORRECT & SAVE */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
          {/* CORRECT Button */}
          <button
            type="button"
            disabled={!selectedStudent || absentStudents.length === 0}
            onClick={() => {
              if (selectedStudent) {
                onCorrectStudent(selectedStudent);
              }
            }}
            className="min-h-[50px] px-4 py-3 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] disabled:opacity-50 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>CORRECT</span>
          </button>

          {/* SAVE Button */}
          <button
            type="button"
            onClick={onSaveAndReturn}
            className="min-h-[50px] px-4 py-3 rounded-xl bg-[#0C2854] hover:bg-[#1455A5] text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>SAVE</span>
          </button>
        </div>
      </div>
    </div>
  );
}
