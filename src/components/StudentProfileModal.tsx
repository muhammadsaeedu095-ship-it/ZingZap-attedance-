import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquare,
  Plus,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AttendanceRecord,
  ClassSection,
  CourseClass,
  Student,
  StudentBehaviorRecord,
} from '../types/attendance';

interface StudentProfileModalProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
  courseClass?: CourseClass;
  section?: ClassSection;
  records: AttendanceRecord[];
  behaviors: StudentBehaviorRecord[];
  onAddBehavior: (behavior: Omit<StudentBehaviorRecord, 'id' | 'createdAt'>) => Promise<void>;
  currentUserName: string;
}

type TabType = 'total' | 'annual' | 'calendar' | 'behavior';

export function StudentProfileModal({
  student,
  isOpen,
  onClose,
  courseClass,
  section,
  records,
  behaviors,
  onAddBehavior,
  currentUserName,
}: StudentProfileModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('total');

  // Calendar state
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  // Behavior form modal state
  const [showAddBehaviorForm, setShowAddBehaviorForm] = useState(false);
  const [category, setCategory] = useState<StudentBehaviorRecord['category']>('Academic Excellence');
  const [observation, setObservation] = useState('');
  const [remarks, setRemarks] = useState('');
  const [behaviorDate, setBehaviorDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingBehavior, setSavingBehavior] = useState(false);

  // Student specific records
  const studentRecords = useMemo(() => {
    if (!student) return [];
    return records.filter((r) => r.studentId === student.id);
  }, [records, student]);

  const studentBehaviors = useMemo(() => {
    if (!student) return [];
    return behaviors
      .filter((b) => b.studentId === student.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [behaviors, student]);

  // Overall calculations
  const totalStats = useMemo(() => {
    const total = studentRecords.length;
    const present = studentRecords.filter((r) => r.status === 'P').length;
    const absent = studentRecords.filter((r) => r.status === 'A').length;
    const leave = studentRecords.filter((r) => r.status === 'L').length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, leave, percentage };
  }, [studentRecords]);

  // Annual monthly breakdown
  const annualMonthlyRecords = useMemo(() => {
    const monthsMap = new Map<
      string,
      { month: string; total: number; present: number; absent: number; leave: number }
    >();

    for (const r of studentRecords) {
      const m = r.month || r.date.slice(0, 7);
      const curr = monthsMap.get(m) ?? { month: m, total: 0, present: 0, absent: 0, leave: 0 };
      curr.total += 1;
      if (r.status === 'P') curr.present += 1;
      else if (r.status === 'A') curr.absent += 1;
      else curr.leave += 1;
      monthsMap.set(m, curr);
    }

    return Array.from(monthsMap.values()).sort((a, b) => b.month.localeCompare(a.month));
  }, [studentRecords]);

  // Calendar day marks
  const calendarDays = useMemo(() => {
    const [yearStr, monthStr] = calendarMonth.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10) - 1;

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Map records for this month
    const recordByDay = new Map<number, AttendanceRecord>();
    for (const r of studentRecords) {
      if (r.date.startsWith(calendarMonth)) {
        const day = parseInt(r.date.split('-')[2], 10);
        recordByDay.set(day, r);
      }
    }

    const cells: Array<{ day: number | null; record?: AttendanceRecord }> = [];

    // Empty lead cells
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ day: null });
    }

    // Actual day cells
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, record: recordByDay.get(d) });
    }

    return cells;
  }, [calendarMonth, studentRecords]);

  function changeCalendarMonth(offset: number) {
    const [y, m] = calendarMonth.split('-').map(Number);
    const date = new Date(y, m - 1 + offset, 1);
    const newMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    setCalendarMonth(newMonth);
  }

  async function handleSaveBehaviorSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!student || !observation.trim()) return;

    setSavingBehavior(true);
    try {
      await onAddBehavior({
        institutionId: student.institutionId || 'INST-MAIN',
        studentId: student.id,
        studentName: student.name,
        rollNumber: student.rollNumber,
        classId: student.classId,
        sectionId: student.sectionId,
        category,
        observation: observation.trim(),
        remarks: remarks.trim(),
        date: behaviorDate,
        submittedBy: currentUserName,
        submittedByName: currentUserName,
      });

      setObservation('');
      setRemarks('');
      setShowAddBehaviorForm(false);
      setActiveTab('behavior');
    } finally {
      setSavingBehavior(false);
    }
  }

  if (!isOpen || !student) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-profile-title"
    >
      <div className="w-full max-w-2xl bg-white border border-[#DCE8F5] rounded-3xl shadow-2xl overflow-hidden my-4">
        {/* Profile Header */}
        <div className="bg-[#0C2854] text-white p-5 sm:p-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-[#0875DF] border border-white/20 flex items-center justify-center text-white text-xl font-bold font-display shadow-md">
              {student.name.slice(0, 1)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[#E7F1FC] text-[#0C2854] font-bold">
                  Roll: {student.rollNumber}
                </span>
                <span className="text-xs text-[#E7F1FC] font-semibold">
                  {courseClass?.name} {section ? `• ${section.name}` : ''}
                </span>
              </div>
              <h2 id="student-profile-title" className="font-display text-xl sm:text-2xl font-bold mt-1">
                {student.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <span className="text-[10px] text-[#A0AEC0] uppercase font-bold block">Attendance</span>
              <span className="font-mono text-lg font-extrabold text-[#20B45A]">
                {totalStats.percentage}%
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close Profile"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 Tabs: 1. Total Record, 2. Annual Record, 3. Attendance Calendar, 4. Behavior */}
        <div className="flex border-b border-[#DCE8F5] bg-[#F7FAFE] px-4 pt-2 gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('total')}
            className={`min-h-[42px] px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'total'
                ? 'bg-white text-[#0875DF] border-t-2 border-[#0875DF] shadow-xs'
                : 'text-[#718096] hover:text-[#0C2854]'
            }`}
          >
            1. Total Record
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('annual')}
            className={`min-h-[42px] px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'annual'
                ? 'bg-white text-[#0875DF] border-t-2 border-[#0875DF] shadow-xs'
                : 'text-[#718096] hover:text-[#0C2854]'
            }`}
          >
            2. Annual Record
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`min-h-[42px] px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'calendar'
                ? 'bg-white text-[#0875DF] border-t-2 border-[#0875DF] shadow-xs'
                : 'text-[#718096] hover:text-[#0C2854]'
            }`}
          >
            3. Attendance Calendar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('behavior')}
            className={`min-h-[42px] px-3.5 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'behavior'
                ? 'bg-white text-[#0875DF] border-t-2 border-[#0875DF] shadow-xs'
                : 'text-[#718096] hover:text-[#0C2854]'
            }`}
          >
            <span>4. Student Behavior</span>
            {studentBehaviors.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#0875DF] text-white text-[10px] flex items-center justify-center font-bold">
                {studentBehaviors.length}
              </span>
            )}
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-5 sm:p-6 min-h-[360px]">
          {/* TAB 1: TOTAL RECORD */}
          {activeTab === 'total' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#F7FAFE] border border-[#DCE8F5] rounded-2xl p-4 text-center">
                  <span className="text-[11px] font-semibold text-[#718096] block mb-1">Total Roll Calls</span>
                  <span className="font-mono text-2xl font-bold text-[#0C2854]">
                    {totalStats.total}
                  </span>
                </div>
                <div className="bg-[#E9F8EF] border border-[#20B45A]/30 rounded-2xl p-4 text-center">
                  <span className="text-[11px] font-bold text-[#20B45A] block mb-1">Present Days</span>
                  <span className="font-mono text-2xl font-bold text-[#20B45A]">
                    {totalStats.present}
                  </span>
                </div>
                <div className="bg-[#FFF0F1] border border-[#F04458]/30 rounded-2xl p-4 text-center">
                  <span className="text-[11px] font-bold text-[#F04458] block mb-1">Absent Days</span>
                  <span className="font-mono text-2xl font-bold text-[#F04458]">
                    {totalStats.absent}
                  </span>
                </div>
                <div className="bg-[#FFF7E5] border border-[#F4B942]/40 rounded-2xl p-4 text-center">
                  <span className="text-[11px] font-bold text-[#B45309] block mb-1">Leaves</span>
                  <span className="font-mono text-2xl font-bold text-[#B45309]">
                    {totalStats.leave}
                  </span>
                </div>
              </div>

              {/* Attendance Progress & Compliance */}
              <div className="bg-white border border-[#DCE8F5] rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0C2854]">Overall Attendance Compliance</span>
                  <span className="font-mono font-bold text-base text-[#0875DF]">{totalStats.percentage}%</span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      totalStats.percentage >= 75
                        ? 'bg-[#20B45A]'
                        : totalStats.percentage >= 60
                          ? 'bg-[#F4B942]'
                          : 'bg-[#F04458]'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, totalStats.percentage))}%` }}
                  />
                </div>
                <p className="text-xs text-[#718096]">
                  {totalStats.percentage >= 75
                    ? 'Student is in good standing with attendance over required 75% threshold.'
                    : 'Attendance is below recommended institutional benchmark (75%).'}
                </p>
              </div>

              {/* Behavior summary banner */}
              <div className="bg-[#E7F1FC] border border-[#0875DF]/30 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#0875DF]" />
                  <div>
                    <h4 className="text-xs font-bold text-[#0C2854]">
                      {studentBehaviors.length} Registered Behavior Observations
                    </h4>
                    <p className="text-[11px] text-[#334155]">
                      Recorded by teachers and synchronized with Principal Locker.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('behavior')}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-bold cursor-pointer"
                >
                  View Details
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: ANNUAL RECORD */}
          {activeTab === 'annual' && (
            <div className="space-y-4">
              <h3 className="font-display text-sm font-bold text-[#0C2854]">
                Academic Year Attendance Breakdown
              </h3>
              {annualMonthlyRecords.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  No attendance records recorded yet for this student.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-[#DCE8F5] rounded-2xl overflow-hidden bg-white">
                  {annualMonthlyRecords.map((m) => {
                    const pct = m.total > 0 ? Math.round((m.present / m.total) * 100) : 0;
                    return (
                      <div key={m.month} className="p-3.5 sm:p-4 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <span className="font-mono font-bold text-sm text-[#0C2854] block">
                            {m.month}
                          </span>
                          <span className="text-slate-500 text-[11px]">
                            {m.total} recorded session days
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-right">
                          <div className="hidden sm:flex items-center gap-3">
                            <span className="text-[#20B45A] font-bold">{m.present} Present</span>
                            <span className="text-[#F04458] font-bold">{m.absent} Absent</span>
                            <span className="text-[#B45309] font-bold">{m.leave} Leave</span>
                          </div>
                          <span className="font-mono font-bold text-sm px-2.5 py-1 rounded-lg bg-[#E7F1FC] text-[#0875DF]">
                            {pct}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ATTENDANCE CALENDAR */}
          {activeTab === 'calendar' && (
            <div className="space-y-4">
              {/* Month Navigation */}
              <div className="flex items-center justify-between pb-2 border-b border-[#DCE8F5]">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#0875DF]" />
                  <span className="font-display font-bold text-sm text-[#0C2854]">
                    {calendarMonth}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => changeCalendarMonth(-1)}
                    className="p-1.5 rounded-lg border border-[#DCE8F5] text-slate-600 hover:bg-slate-50"
                    aria-label="Previous Month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => changeCalendarMonth(1)}
                    className="p-1.5 rounded-lg border border-[#DCE8F5] text-slate-600 hover:bg-slate-50"
                    aria-label="Next Month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-[#20B45A]">
                  <span className="w-3 h-3 rounded-full bg-[#20B45A]" />
                  Present
                </span>
                <span className="flex items-center gap-1.5 text-[#F04458]">
                  <span className="w-3 h-3 rounded-full bg-[#F04458]" />
                  Absent
                </span>
                <span className="flex items-center gap-1.5 text-[#F4B942]">
                  <span className="w-3 h-3 rounded-full bg-[#F4B942]" />
                  Leave
                </span>
              </div>

              {/* Calendar Grid */}
              <div className="border border-[#DCE8F5] rounded-2xl p-3 bg-white">
                <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-slate-400 mb-2">
                  <span>Sun</span>
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                  <span>Sat</span>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {calendarDays.map((cell, idx) => {
                    if (cell.day === null) {
                      return <div key={`empty-${idx}`} className="h-10 rounded-xl bg-slate-50/40" />;
                    }

                    const status = cell.record?.status;
                    let bgStyle = 'bg-slate-50 text-slate-700';
                    if (status === 'P') bgStyle = 'bg-[#20B45A] text-white font-bold shadow-xs';
                    else if (status === 'A') bgStyle = 'bg-[#F04458] text-white font-bold shadow-xs';
                    else if (status === 'L') bgStyle = 'bg-[#F4B942] text-[#0C2854] font-bold shadow-xs';

                    return (
                      <div
                        key={`day-${cell.day}`}
                        title={status ? `${cell.day}: ${status === 'P' ? 'Present' : status === 'A' ? 'Absent' : 'Leave'}` : undefined}
                        className={`h-10 rounded-xl flex items-center justify-center text-xs font-mono transition-transform ${bgStyle}`}
                      >
                        {cell.day}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: STUDENT BEHAVIOR */}
          {activeTab === 'behavior' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0C2854]">
                    Student Behavior &amp; Observations
                  </h3>
                  <p className="text-xs text-slate-500">
                    Notifies the Principal and archives in the Principal Locker
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddBehaviorForm(true)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Behavior</span>
                </button>
              </div>

              {studentBehaviors.length === 0 ? (
                <div className="text-center py-10 bg-[#F7FAFE] border border-[#DCE8F5] rounded-2xl p-6">
                  <Award className="w-8 h-8 text-[#0875DF] mx-auto mb-2 opacity-60" />
                  <p className="text-xs text-slate-500 mb-3">
                    No behavior records logged yet for {student.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddBehaviorForm(true)}
                    className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[#0875DF] text-white text-xs font-semibold cursor-pointer"
                  >
                    Log First Observation
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {studentBehaviors.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-2xl bg-white border border-[#DCE8F5] shadow-xs space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold px-2.5 py-0.5 rounded-md bg-[#E7F1FC] text-[#0875DF]">
                          {b.category}
                        </span>
                        <span className="text-slate-400 font-mono text-[11px]">{b.date}</span>
                      </div>
                      <p className="font-semibold text-slate-800">{b.observation}</p>
                      {b.remarks && (
                        <p className="text-slate-500 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          Teacher Remarks: &ldquo;{b.remarks}&rdquo;
                        </p>
                      )}
                      <div className="text-[11px] text-slate-400 pt-1">
                        Reported by {b.submittedByName}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[#F7FAFE] border-t border-[#DCE8F5] flex items-center justify-between">
          <span className="text-xs text-slate-500">ClassWise Student Register</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-[#0875DF] text-white text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Add Behavior Sub-Modal */}
      {showAddBehaviorForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border border-[#DCE8F5] rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
                  {student.name}
                </span>
                <h3 className="font-display text-lg font-bold text-[#0C2854]">
                  Record Student Behavior
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddBehaviorForm(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBehaviorSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Behavior Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as StudentBehaviorRecord['category'])}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-[#0C2854]"
                >
                  <option value="Academic Excellence">Academic Excellence</option>
                  <option value="Punctuality & Discipline">Punctuality & Discipline</option>
                  <option value="Participation & Leadership">Participation & Leadership</option>
                  <option value="Uniform & Conduct">Uniform & Conduct</option>
                  <option value="Needs Improvement">Needs Improvement</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Observation *
                </label>
                <textarea
                  required
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Describe the specific behavior or incident observed..."
                  className="w-full p-3 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:border-[#0875DF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Teacher Remarks / Follow Up
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Counseling given, parental discussion suggested, or praise..."
                  className="w-full p-3 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:border-[#0875DF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={behaviorDate}
                  onChange={(e) => setBehaviorDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-mono font-semibold"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddBehaviorForm(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBehavior}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  {savingBehavior ? 'Saving...' : 'Save & Alert Principal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
