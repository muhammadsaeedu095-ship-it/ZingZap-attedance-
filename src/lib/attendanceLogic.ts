import type {
  AttendanceAuditEntry,
  AttendanceFullStatus,
  AttendanceStatus,
  Student,
} from '../types/attendance';

export interface AttendanceTotals {
  total: number;
  present: number;
  leave: number;
  absent: number;
  unmarked: number;
  attendanceRate: number; // percentage (0-100)
}

export function toFullStatus(status: AttendanceStatus | ''): AttendanceFullStatus | '' {
  switch (status) {
    case 'P':
      return 'Present';
    case 'L':
      return 'Leave';
    case 'A':
      return 'Absent';
    default:
      return '';
  }
}

export function fromFullStatus(status: AttendanceFullStatus): AttendanceStatus {
  switch (status) {
    case 'Present':
      return 'P';
    case 'Leave':
      return 'L';
    case 'Absent':
      return 'A';
  }
}

export function calculateAttendanceTotals(
  roster: Student[],
  marks: Record<string, AttendanceStatus | ''>,
): AttendanceTotals {
  const total = roster.length;
  let present = 0;
  let leave = 0;
  let absent = 0;
  let unmarked = 0;

  for (const stu of roster) {
    const mark = marks[stu.id] || '';
    if (mark === 'P') present += 1;
    else if (mark === 'L') leave += 1;
    else if (mark === 'A') absent += 1;
    else unmarked += 1;
  }

  // Attendance rate is present / total * 100 rounded to 1 decimal place
  const attendanceRate = total > 0 ? Math.round((present / total) * 1000) / 10 : 0;

  return {
    total,
    present,
    leave,
    absent,
    unmarked,
    attendanceRate,
  };
}

export function getAbsentStudents(
  roster: Student[],
  marks: Record<string, AttendanceStatus | ''>,
): Student[] {
  return roster.filter((stu) => marks[stu.id] === 'A');
}

export function applyCorrection(
  marks: Record<string, AttendanceStatus | ''>,
  studentId: string,
  newStatus: AttendanceStatus,
): Record<string, AttendanceStatus | ''> {
  return {
    ...marks,
    [studentId]: newStatus,
  };
}

export function createAuditEntry(
  previousStatus: AttendanceStatus,
  newStatus: AttendanceStatus,
  updatedBy: string,
  reason?: string,
): AttendanceAuditEntry {
  return {
    previousStatus: toFullStatus(previousStatus) || previousStatus,
    newStatus: toFullStatus(newStatus) || newStatus,
    updatedBy,
    updatedAt: new Date().toISOString(),
    ...(reason ? { reason } : {}),
  };
}

export function generateInstitutionCode(): string {
  // Permanent unique, easy-to-remember code format e.g. CW-4821
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `CW-${randomNum}`;
}

export function isValidInstitutionCode(code: string): boolean {
  return /^CW-\d{4,6}$/i.test(code.trim());
}

export function checkSessionDeadlineStatus(
  deadlineTime: string, // format "HH:MM" e.g. "09:30"
  hasSubmitted: boolean,
  currentTimeStr?: string, // optional "HH:MM" for deterministic testing
): {
  isCompleted: boolean;
  isPending: boolean;
  isAlertTriggered: boolean; // Over 30 minutes past deadline
  minutesPastDeadline: number;
} {
  if (hasSubmitted) {
    return {
      isCompleted: true,
      isPending: false,
      isAlertTriggered: false,
      minutesPastDeadline: 0,
    };
  }

  // Parse deadline
  const [dHours, dMinutes] = deadlineTime.split(':').map((v) => parseInt(v, 10) || 0);
  const deadlineTotalMinutes = dHours * 60 + dMinutes;

  let currentTotalMinutes: number;
  if (currentTimeStr) {
    const [cHours, cMinutes] = currentTimeStr.split(':').map((v) => parseInt(v, 10) || 0);
    currentTotalMinutes = cHours * 60 + cMinutes;
  } else {
    const now = new Date();
    currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
  }

  const diff = currentTotalMinutes - deadlineTotalMinutes;
  const isAlertTriggered = diff >= 30;

  return {
    isCompleted: false,
    isPending: true,
    isAlertTriggered,
    minutesPastDeadline: Math.max(0, diff),
  };
}

export const CLASS_PASTEL_COLORS = [
  '#E5F1FF',
  '#E5F8EF',
  '#F0EAFE',
  '#FFF0E5',
  '#FFEAF0',
  '#E4F7FA',
  '#F2EEFF',
  '#FFF7DF',
] as const;

export function getClassColor(index: number): string {
  return CLASS_PASTEL_COLORS[index % CLASS_PASTEL_COLORS.length];
}

