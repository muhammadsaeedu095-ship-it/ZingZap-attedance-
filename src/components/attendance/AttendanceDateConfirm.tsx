import { Calendar, ChevronRight } from 'lucide-react';
import type { ClassSection, CourseClass } from '../../types/attendance';

interface AttendanceDateConfirmProps {
  classes: CourseClass[];
  sections: ClassSection[];
  selectedClassId: string;
  selectedSectionId: string;
  selectedDate: string;
  rosterCount: number;
  onClassChange: (classId: string) => void;
  onSectionChange: (sectionId: string) => void;
  onDateChange: (date: string) => void;
  onConfirmDate: () => void;
  onGoToClasses: () => void;
  onGoToStudents: () => void;
}

export function AttendanceDateConfirm({
  classes,
  sections,
  selectedClassId,
  selectedSectionId,
  selectedDate,
  rosterCount,
  onClassChange,
  onSectionChange,
  onDateChange,
  onConfirmDate,
  onGoToClasses,
  onGoToStudents,
}: AttendanceDateConfirmProps) {
  const currentClass = classes.find((c) => c.id === selectedClassId);
  const classSections = sections.filter((s) => s.classId === selectedClassId);

  // Formatted display date (e.g. "Friday, December 18, 2026")
  const dateObj = new Date(selectedDate + 'T00:00:00');
  const formattedDate = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : selectedDate;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Educational Header Card */}
      <div className="bg-white border border-[#D0E5FA] rounded-2xl p-6 sm:p-7 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-[#EAF4FF] border border-[#2878D0]/20 flex items-center justify-center text-[#2878D0]">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2878D0]">
              Step 1 of 4 • Pre-Attendance Setup
            </span>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#174A82]">
              Confirm Attendance Date
            </h2>
          </div>
        </div>
        <div className="w-12 h-1 bg-[#E45B61] rounded-full my-3" />
        <p className="text-sm text-slate-600">
          Confirm the academic date, class, and section before proceeding to individual student roll call.
        </p>

        {/* Current Date Showcase */}
        <div className="mt-5 p-4 rounded-xl bg-[#EAF4FF] border border-[#D0E5FA] flex items-center justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-[#174A82]">Today's Roll Call Date</span>
            <p className="text-base sm:text-lg font-bold font-display text-[#174A82]">
              {formattedDate}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-white text-xs font-mono font-semibold text-[#2878D0] border border-[#D0E5FA]">
            {selectedDate}
          </span>
        </div>

        {/* Class, Section & Date Form Controls */}
        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="pre-class" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Class
            </label>
            <select
              id="pre-class"
              value={selectedClassId}
              onChange={(e) => onClassChange(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#2878D0] focus:ring-2 focus:ring-[#2878D0]/20 focus:outline-none text-sm font-medium text-slate-900"
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} {cls.code ? `(${cls.code})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pre-section" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Section
              </label>
              <select
                id="pre-section"
                value={selectedSectionId}
                onChange={(e) => onSectionChange(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#2878D0] focus:ring-2 focus:ring-[#2878D0]/20 focus:outline-none text-sm font-medium text-slate-900"
              >
                <option value="all">All Sections</option>
                {classSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pre-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Date
              </label>
              <input
                id="pre-date"
                type="date"
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#2878D0] focus:ring-2 focus:ring-[#2878D0]/20 focus:outline-none text-sm font-mono text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Roster Status & Action */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-600">
            Enrolled Students:{' '}
            <span className="font-bold font-mono text-[#174A82] text-sm">{rosterCount}</span>
            {rosterCount === 0 && (
              <span className="text-[#E45B61] ml-1 font-semibold">(No students found)</span>
            )}
          </div>

          {rosterCount > 0 ? (
            <button
              type="button"
              onClick={onConfirmDate}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer whitespace-nowrap"
            >
              <span>Confirm Date &amp; Start Attendance</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToStudents}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#FFF4CC] hover:bg-[#FFD45A] text-[#78350F] text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Enroll Students First</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
