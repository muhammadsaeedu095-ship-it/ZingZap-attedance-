import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import type {
  AttendanceRecord,
  CourseClass,
  Student,
} from '../types/attendance';

interface ReportsViewProps {
  classes: CourseClass[];
  students: Student[];
  records: AttendanceRecord[];
  todayStr: string;
}

type ReportMode = 'daily' | 'monthly';

export function ReportsView({
  classes,
  students,
  records,
  todayStr,
}: ReportsViewProps) {
  const [mode, setMode] = useState<ReportMode>('daily');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(todayStr.slice(0, 7));

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (selectedClassId !== 'all' && r.classId !== selectedClassId) return false;
      if (mode === 'daily') return r.date === selectedDate;
      return r.month === selectedMonth;
    });
  }, [records, selectedClassId, mode, selectedDate, selectedMonth]);

  const stats = useMemo(() => {
    const present = filteredRecords.filter((r) => r.status === 'P').length;
    const absent = filteredRecords.filter((r) => r.status === 'A').length;
    const leave = filteredRecords.filter((r) => r.status === 'L').length;
    const denom = present + absent;
    const rate = denom > 0 ? Math.round((present / denom) * 100) : null;
    return {
      total: filteredRecords.length,
      present,
      absent,
      leave,
      rate,
    };
  }, [filteredRecords]);

  const monthlyBreakdown = useMemo(() => {
    if (mode !== 'monthly') return [];
    const byStudent = new Map<
      string,
      {
        studentId: string;
        name: string;
        rollNumber: string;
        className: string;
        p: number;
        a: number;
        l: number;
      }
    >();

    for (const r of filteredRecords) {
      const stu = studentMap.get(r.studentId);
      const cls = classMap.get(r.classId);
      const entry = byStudent.get(r.studentId) ?? {
        studentId: r.studentId,
        name: stu?.name ?? 'Unknown Student',
        rollNumber: stu?.rollNumber ?? '—',
        className: cls?.name ?? '—',
        p: 0,
        a: 0,
        l: 0,
      };
      if (r.status === 'P') entry.p += 1;
      else if (r.status === 'A') entry.a += 1;
      else entry.l += 1;
      byStudent.set(r.studentId, entry);
    }

    return Array.from(byStudent.values()).sort((a, b) =>
      a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }),
    );
  }, [mode, filteredRecords, studentMap, classMap]);

  const dailyRows = useMemo(() => {
    if (mode !== 'daily') return [];
    return [...filteredRecords].sort((a, b) => {
      const rollA = studentMap.get(a.studentId)?.rollNumber ?? '';
      const rollB = studentMap.get(b.studentId)?.rollNumber ?? '';
      return rollA.localeCompare(rollB, undefined, { numeric: true });
    });
  }, [mode, filteredRecords, studentMap]);

  function handleExportCsv() {
    if (filteredRecords.length === 0) return;

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    let csv = '';

    if (mode === 'daily') {
      csv += 'Date,Class,Roll Number,Student Name,Status\n';
      dailyRows.forEach((r) => {
        const stu = studentMap.get(r.studentId);
        const cls = classMap.get(r.classId);
        const label = r.status === 'P' ? 'Present' : r.status === 'A' ? 'Absent' : 'Leave';
        csv += [
          escapeCsv(r.date),
          escapeCsv(cls?.name ?? ''),
          escapeCsv(stu?.rollNumber ?? ''),
          escapeCsv(stu?.name ?? ''),
          escapeCsv(label),
        ].join(',') + '\n';
      });
    } else {
      csv += 'Month,Class,Roll Number,Student Name,Present,Absent,Leave,Attendance %\n';
      monthlyBreakdown.forEach((row) => {
        const denom = row.p + row.a;
        const pct = denom > 0 ? `${Math.round((row.p / denom) * 100)}%` : 'N/A';
        csv += [
          escapeCsv(selectedMonth),
          escapeCsv(row.className),
          escapeCsv(row.rollNumber),
          escapeCsv(row.name),
          row.p,
          row.a,
          row.l,
          escapeCsv(pct),
        ].join(',') + '\n';
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      mode === 'daily'
        ? `zingzap-daily-${selectedDate}.csv`
        : `zingzap-monthly-${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Mode Switch & Filters */}
      <section className="bg-white border border-[#D0E5FA] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-3.5 flex-1">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Report Type</span>
            <div className="inline-flex p-1 rounded-xl bg-[#EAF4FF] border border-[#D0E5FA]">
              <button
                type="button"
                onClick={() => setMode('daily')}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  mode === 'daily'
                    ? 'bg-[#2878D0] text-white shadow-xs'
                    : 'text-[#174A82] hover:text-[#2878D0]'
                }`}
              >
                Daily Summary
              </button>
              <button
                type="button"
                onClick={() => setMode('monthly')}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  mode === 'monthly'
                    ? 'bg-[#2878D0] text-white shadow-xs'
                    : 'text-[#174A82] hover:text-[#2878D0]'
                }`}
              >
                Monthly Summary
              </button>
            </div>
          </div>

          <div className="flex-1 min-w-[180px]">
            <label htmlFor="rep-class" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Class
            </label>
            <select
              id="rep-class"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#2878D0] focus:ring-2 focus:ring-[#2878D0]/20 focus:outline-none text-sm font-medium text-slate-800"
            >
              <option value="all">All Classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          {mode === 'daily' ? (
            <div className="sm:w-48">
              <label htmlFor="rep-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Date
              </label>
              <input
                id="rep-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#2878D0] focus:ring-2 focus:ring-[#2878D0]/20 focus:outline-none text-sm font-mono text-slate-900 font-semibold"
              />
            </div>
          ) : (
            <div className="sm:w-48">
              <label htmlFor="rep-month" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Month
              </label>
              <input
                id="rep-month"
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#2878D0] focus:ring-2 focus:ring-[#2878D0]/20 focus:outline-none text-sm font-mono text-slate-900 font-semibold"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredRecords.length === 0}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </section>

      {/* Summary KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white border border-[#D0E5FA] rounded-2xl p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 mb-1.5">Attendance Rate</p>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#2878D0] tabular-nums">
            {stats.rate !== null ? `${stats.rate}%` : 'N/A'}
          </p>
          <span className="text-[11px] text-slate-500 mt-1 block">Present / (Present + Absent)</span>
        </div>
        <div className="bg-white border border-emerald-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-bold text-emerald-800 mb-1.5">Total Present</p>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#16A34A] tabular-nums">
            {stats.present}
          </p>
          <span className="text-[11px] text-emerald-700/80 mt-1 block">Marked Present</span>
        </div>
        <div className="bg-white border border-red-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-bold text-red-800 mb-1.5">Total Absent</p>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#E45B61] tabular-nums">
            {stats.absent}
          </p>
          <span className="text-[11px] text-red-700/80 mt-1 block">Marked Absent</span>
        </div>
        <div className="bg-white border border-[#E5BE3A]/60 rounded-2xl p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-bold text-[#78350F] mb-1.5">Total Leave</p>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#B45309] tabular-nums">
            {stats.leave}
          </p>
          <span className="text-[11px] text-[#78350F]/80 mt-1 block">Approved Leaves</span>
        </div>
      </section>

      {/* Detailed Breakdown Table */}
      <section className="bg-white border border-[#D0E5FA] rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#2878D0]" />
            <h2 className="font-display text-base font-bold text-[#174A82]">
              {mode === 'daily'
                ? `Daily Attendance Log · ${selectedDate}`
                : `Monthly Student Summary · ${selectedMonth}`}
            </h2>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
            {filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500">
              No attendance records found for this {mode === 'daily' ? 'date' : 'month'} and class filter.
            </p>
          </div>
        ) : mode === 'daily' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500 bg-slate-50/30">
                  <th className="py-3 px-5 font-semibold">Roll No.</th>
                  <th className="py-3 px-5 font-semibold">Student</th>
                  <th className="py-3 px-5 font-semibold">Class</th>
                  <th className="py-3 px-5 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {dailyRows.map((r) => {
                  const stu = studentMap.get(r.studentId);
                  const cls = classMap.get(r.classId);
                  const statusLabel =
                    r.status === 'P' ? 'Present' : r.status === 'A' ? 'Absent' : 'Leave';
                  const badgeClass =
                    r.status === 'P'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : r.status === 'A'
                        ? 'bg-red-50 text-red-800 border-red-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200';

                  return (
                    <tr key={r.id} className="hover:bg-[#EAF4FF]/30 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs font-bold text-[#174A82] tabular-nums">
                        {stu?.rollNumber ?? '—'}
                      </td>
                      <td className="py-3 px-5 font-bold text-slate-900">
                        {stu?.name ?? 'Enrolled Student'}
                      </td>
                      <td className="py-3 px-5 text-slate-600 font-medium">{cls?.name ?? '—'}</td>
                      <td className="py-3 px-5 text-right">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeClass}`}>
                          {statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500 bg-slate-50/30">
                  <th className="py-3 px-5 font-semibold">Roll No.</th>
                  <th className="py-3 px-5 font-semibold">Student</th>
                  <th className="py-3 px-5 font-semibold">Class</th>
                  <th className="py-3 px-3 font-semibold text-right text-emerald-700">Present</th>
                  <th className="py-3 px-3 font-semibold text-right text-red-700">Absent</th>
                  <th className="py-3 px-3 font-semibold text-right text-[#78350F]">Leave</th>
                  <th className="py-3 px-5 font-semibold text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {monthlyBreakdown.map((row) => {
                  const denom = row.p + row.a;
                  const pct = denom > 0 ? Math.round((row.p / denom) * 100) : null;
                  return (
                    <tr key={row.studentId} className="hover:bg-[#EAF4FF]/30 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs font-bold text-[#174A82] tabular-nums">
                        {row.rollNumber}
                      </td>
                      <td className="py-3 px-5 font-bold text-slate-900">{row.name}</td>
                      <td className="py-3 px-5 text-slate-600 font-medium">{row.className}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                        {row.p}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-[#E45B61] tabular-nums">
                        {row.a}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-[#B45309] tabular-nums">
                        {row.l}
                      </td>
                      <td className="py-3 px-5 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {pct !== null ? `${pct}%` : 'N/A'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
