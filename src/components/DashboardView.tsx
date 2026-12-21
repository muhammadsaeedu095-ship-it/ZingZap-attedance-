import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  AttendanceRecord,
  ClassSection,
  CourseClass,
  Institution,
  ScreenId,
  Student,
  TeacherProfile,
} from '../types/attendance';

interface DashboardViewProps {
  profile: TeacherProfile;
  institution: Institution | null;
  classes: CourseClass[];
  sections: ClassSection[];
  students: Student[];
  records: AttendanceRecord[];
  todayStr: string;
  loading: boolean;
  onNavigate: (screen: ScreenId) => void;
  onStartAttendanceForClass: (classId: string) => void;
  onLoadSampleRoster: () => Promise<void>;
}

export function DashboardView({
  profile,
  institution,
  classes,
  sections,
  students,
  records,
  todayStr,
  loading,
  onNavigate,
  onStartAttendanceForClass,
  onLoadSampleRoster,
}: DashboardViewProps) {
  const [seeding, setSeeding] = useState(false);

  const todayRecords = useMemo(
    () => records.filter((r) => r.date === todayStr),
    [records, todayStr],
  );

  const recentSessions = useMemo(() => {
    const classMap = new Map(classes.map((c) => [c.id, c]));
    const grouped = new Map<
      string,
      { date: string; classId: string; className: string; p: number; a: number; l: number }
    >();

    for (const r of records) {
      const key = `${r.date}_${r.classId}`;
      const existing = grouped.get(key) ?? {
        date: r.date,
        classId: r.classId,
        className: classMap.get(r.classId)?.name ?? 'Class',
        p: 0,
        a: 0,
        l: 0,
      };
      if (r.status === 'P') existing.p += 1;
      else if (r.status === 'A') existing.a += 1;
      else existing.l += 1;
      grouped.set(key, existing);
    }

    return Array.from(grouped.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [records, classes]);

  async function handleSeed() {
    setSeeding(true);
    try {
      await onLoadSampleRoster();
    } finally {
      setSeeding(false);
    }
  }

  const institutionDisplayName = institution?.name || 'ClassWise Model College';
  const academicSystem = institution?.academicSystem || 'Semester System';

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Institutional Top Banner — Strictly avoids personal greeting */}
      <div className="bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative overflow-hidden">
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0875DF] mb-1">
            <span>{academicSystem}</span>
            <span>•</span>
            <span className="font-mono text-[#0C2854]">{todayStr}</span>
            {institution?.code && (
              <>
                <span>•</span>
                <span className="font-mono bg-[#E7F1FC] text-[#0875DF] px-1.5 py-0.5 rounded">
                  {institution.code}
                </span>
              </>
            )}
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0C2854] tracking-tight">
            {institutionDisplayName}
          </h2>
          <div className="w-12 h-1 bg-[#0875DF] rounded-full my-2.5" />
          <p className="text-sm text-[#718096] leading-relaxed">
            Digital student attendance register. Manage courses, sections, daily roll calls, and verified academic attendance logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 relative z-10">
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-all shadow-sm cursor-pointer whitespace-nowrap"
          >
            <CheckSquare className="w-4 h-4" />
            <span>Take Attendance</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E7F1FC] hover:bg-[#D0E5FA] text-[#0875DF] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap border border-[#0875DF]/30"
          >
            Reports
          </button>
          {profile.role === 'principal' && (
            <button
              type="button"
              onClick={() => onNavigate('locker')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0C2854] hover:bg-[#1455A5] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-[#FFD45A]" />
              <span>Principal Locker</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Column Metric Cards in Clean Educational Palette */}
      <section aria-label="Overview Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#718096] mb-2">
            <span>Classes</span>
            <BookOpen className="w-4 h-4 text-[#0875DF]" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0C2854] tabular-nums">
            {loading ? '—' : classes.length}
          </p>
          <span className="text-[11px] text-[#718096] mt-1 block">Registered academic classes</span>
        </div>

        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#718096] mb-2">
            <span>Sections</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#0875DF]" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0C2854] tabular-nums">
            {loading ? '—' : sections.length}
          </p>
          <span className="text-[11px] text-[#718096] mt-1 block">Enrolled class sections</span>
        </div>

        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#718096] mb-2">
            <span>Total Students</span>
            <Users className="w-4 h-4 text-[#0875DF]" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0C2854] tabular-nums">
            {loading ? '—' : students.length}
          </p>
          <span className="text-[11px] text-[#718096] mt-1 block">On active student rosters</span>
        </div>

        <div className="bg-[#E7F1FC] border border-[#0875DF]/30 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#0875DF] mb-2">
            <span>Marked Today</span>
            <CheckSquare className="w-4 h-4 text-[#0875DF]" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0C2854] tabular-nums">
            {loading ? '—' : todayRecords.length}
          </p>
          <span className="text-[11px] text-[#0875DF]/80 mt-1 block">Attendance entries for today</span>
        </div>
      </section>

      {/* Empty State Onboarding */}
      {!loading && classes.length === 0 && (
        <section className="bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm">
          <div className="max-w-lg">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
              Getting Started
            </span>
            <h3 className="font-display text-xl font-bold text-[#0C2854] mt-0.5 mb-2">
              Configure Your Academic Classes
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Add registered classes with sections (e.g., Jinnah, Iqbal, Section A) to begin taking roll calls, or load a sample college roster to explore immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('classes')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Class</span>
            </button>
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFF7E5] hover:bg-[#FFE9BA] text-[#78350F] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap border border-[#F4B942]/40"
            >
              <Sparkles className="w-4 h-4 text-[#B45309]" />
              <span>{seeding ? 'Loading Roster...' : 'Load Sample Roster'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Classes Roll Call Schedule & Recent Activity */}
      {classes.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Classes & Today's Roll Call Schedule */}
          <section className="lg:col-span-7 bg-white border border-[#DCE8F5] rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-[#DCE8F5] flex items-center justify-between gap-4 bg-[#F7FAFE]">
              <div>
                <h3 className="font-display text-base font-bold text-[#0C2854]">
                  Today&apos;s Roll Call Schedule
                </h3>
                <p className="text-xs text-[#718096] mt-0.5">
                  Roll call status for {todayStr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('classes')}
                className="text-xs font-bold text-[#0875DF] hover:underline transition-colors cursor-pointer whitespace-nowrap"
              >
                All Classes
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {classes.map((cls) => {
                const classStudents = students.filter((s) => s.classId === cls.id);
                const classSections = sections.filter((sec) => sec.classId === cls.id);
                const markedToday = todayRecords.filter((r) => r.classId === cls.id);
                const presentToday = markedToday.filter((r) => r.status === 'P').length;
                const isComplete = markedToday.length > 0;

                return (
                  <div
                    key={cls.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#E7F1FC]/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#0C2854] truncate">{cls.name}</p>
                        {cls.code && (
                          <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-[#E7F1FC] text-[#0875DF] font-semibold shrink-0">
                            {cls.code}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#718096] mt-1 tabular-nums">
                        <span>
                          {classSections.length} {classSections.length === 1 ? 'section' : 'sections'} ·{' '}
                          {classStudents.length} {classStudents.length === 1 ? 'student' : 'students'}
                        </span>
                        <span>•</span>
                        {isComplete ? (
                          <span className="font-bold text-[#20B45A] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{presentToday}/{markedToday.length} Present</span>
                          </span>
                        ) : (
                          <span className="font-semibold text-[#F04458] inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartAttendanceForClass(cls.id)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{isComplete ? 'Review / Update Roll' : 'Take Attendance'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right: Recent Attendance Sessions */}
          <section className="lg:col-span-5 bg-white border border-[#DCE8F5] rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-[#DCE8F5] flex items-center justify-between gap-4 bg-[#F7FAFE]">
              <div>
                <h3 className="font-display text-base font-bold text-[#0C2854]">
                  Recent Sessions
                </h3>
                <p className="text-xs text-[#718096] mt-0.5">Submitted attendance logs</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="text-xs font-bold text-[#0875DF] hover:underline transition-colors cursor-pointer whitespace-nowrap"
              >
                Full Reports
              </button>
            </div>

            {recentSessions.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-xs text-slate-500 mb-3">No attendance records submitted yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('attendance')}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Start First Roll Call
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500 bg-slate-50/40">
                      <th className="py-2.5 px-4 font-semibold">Class &amp; Date</th>
                      <th className="py-2.5 px-2 font-semibold text-right text-[#20B45A]">P</th>
                      <th className="py-2.5 px-2 font-semibold text-right text-[#F04458]">A</th>
                      <th className="py-2.5 px-4 font-semibold text-right text-[#B45309]">L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {recentSessions.map((session) => (
                      <tr
                        key={`${session.date}_${session.classId}`}
                        className="hover:bg-[#E7F1FC]/30 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <p className="font-bold text-[#0C2854] truncate max-w-[160px]">
                            {session.className}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {session.date}
                          </p>
                        </td>
                        <td className="py-3 px-2 text-right font-mono font-bold text-[#20B45A] tabular-nums">
                          {session.p}
                        </td>
                        <td className="py-3 px-2 text-right font-mono font-bold text-[#F04458] tabular-nums">
                          {session.a}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-[#B45309] tabular-nums">
                          {session.l}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
