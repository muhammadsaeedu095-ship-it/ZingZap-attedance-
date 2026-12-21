import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toFullStatus,
  fromFullStatus,
  calculateAttendanceTotals,
  getAbsentStudents,
  applyCorrection,
  createAuditEntry,
  generateInstitutionCode,
  isValidInstitutionCode,
  checkSessionDeadlineStatus,
  getClassColor,
} from './attendanceLogic';
import type { Student, AttendanceStatus } from '../types/attendance';

const mockRoster: Student[] = [
  { id: 's1', teacherId: 't1', classId: 'c1', sectionId: 'sec1', name: 'Alice Smith', rollNumber: 'CS-01' },
  { id: 's2', teacherId: 't1', classId: 'c1', sectionId: 'sec1', name: 'Bob Jones', rollNumber: 'CS-02' },
  { id: 's3', teacherId: 't1', classId: 'c1', sectionId: 'sec1', name: 'Charlie Brown', rollNumber: 'CS-03' },
  { id: 's4', teacherId: 't1', classId: 'c1', sectionId: 'sec1', name: 'Diana Prince', rollNumber: 'CS-04' },
];

test('toFullStatus and fromFullStatus translation', () => {
  assert.equal(toFullStatus('P'), 'Present');
  assert.equal(toFullStatus('L'), 'Leave');
  assert.equal(toFullStatus('A'), 'Absent');
  assert.equal(toFullStatus(''), '');

  assert.equal(fromFullStatus('Present'), 'P');
  assert.equal(fromFullStatus('Leave'), 'L');
  assert.equal(fromFullStatus('Absent'), 'A');
});

test('calculateAttendanceTotals computes correct counts and percentages', () => {
  const marks: Record<string, AttendanceStatus | ''> = {
    s1: 'P',
    s2: 'A',
    s3: 'L',
    s4: 'P',
  };

  const totals = calculateAttendanceTotals(mockRoster, marks);
  assert.equal(totals.total, 4);
  assert.equal(totals.present, 2);
  assert.equal(totals.absent, 1);
  assert.equal(totals.leave, 1);
  assert.equal(totals.unmarked, 0);
  assert.equal(totals.attendanceRate, 50); // 2/4 = 50%
});

test('getAbsentStudents filters only absent students', () => {
  const marks: Record<string, AttendanceStatus | ''> = {
    s1: 'P',
    s2: 'A',
    s3: 'L',
    s4: 'A',
  };

  const absentees = getAbsentStudents(mockRoster, marks);
  assert.equal(absentees.length, 2);
  assert.equal(absentees[0].id, 's2');
  assert.equal(absentees[1].id, 's4');
});

test('applyCorrection updates marks and attendance counts correctly', () => {
  const initialMarks: Record<string, AttendanceStatus | ''> = {
    s1: 'P',
    s2: 'A',
    s3: 'L',
    s4: 'A',
  };

  // Initially absent count is 2, present is 1
  let totals = calculateAttendanceTotals(mockRoster, initialMarks);
  assert.equal(totals.present, 1);
  assert.equal(totals.absent, 2);

  // Correct s2 from Absent to Present
  const correctedMarks = applyCorrection(initialMarks, 's2', 'P');
  totals = calculateAttendanceTotals(mockRoster, correctedMarks);

  assert.equal(totals.present, 2);
  assert.equal(totals.absent, 1);

  // Absent student list no longer contains s2
  const updatedAbsentees = getAbsentStudents(mockRoster, correctedMarks);
  assert.equal(updatedAbsentees.length, 1);
  assert.equal(updatedAbsentees[0].id, 's4');
});

test('createAuditEntry records timestamp, user and statuses', () => {
  const audit = createAuditEntry('A', 'P', 'teacher-123', 'Parent confirmed illness cleared');
  assert.equal(audit.previousStatus, 'Absent');
  assert.equal(audit.newStatus, 'Present');
  assert.equal(audit.updatedBy, 'teacher-123');
  assert.ok(audit.updatedAt);
  assert.equal(audit.reason, 'Parent confirmed illness cleared');
});

test('generateInstitutionCode generates valid format CW-XXXX', () => {
  const code = generateInstitutionCode();
  assert.ok(isValidInstitutionCode(code));
  assert.ok(code.startsWith('CW-'));
});

test('checkSessionDeadlineStatus handles completed, pending and 30-min alert', () => {
  // If submitted, completed is true
  const completed = checkSessionDeadlineStatus('09:30', true, '10:15');
  assert.equal(completed.isCompleted, true);
  assert.equal(completed.isPending, false);
  assert.equal(completed.isAlertTriggered, false);

  // If not submitted and before deadline: pending, alert false
  const pendingBefore = checkSessionDeadlineStatus('09:30', false, '09:15');
  assert.equal(pendingBefore.isCompleted, false);
  assert.equal(pendingBefore.isPending, true);
  assert.equal(pendingBefore.isAlertTriggered, false);

  // If not submitted and 15 mins past deadline: pending, alert false (< 30 mins)
  const pendingNear = checkSessionDeadlineStatus('09:30', false, '09:45');
  assert.equal(pendingNear.isCompleted, false);
  assert.equal(pendingNear.isPending, true);
  assert.equal(pendingNear.isAlertTriggered, false);

  // If not submitted and 35 mins past deadline: pending, alert TRUE (>= 30 mins)
  const pendingOverdue = checkSessionDeadlineStatus('09:30', false, '10:05');
  assert.equal(pendingOverdue.isCompleted, false);
  assert.equal(pendingOverdue.isPending, true);
  assert.equal(pendingOverdue.isAlertTriggered, true);
  assert.equal(pendingOverdue.minutesPastDeadline, 35);
});

test('getClassColor cycles through 8 pastel colors naturally', () => {
  assert.equal(getClassColor(0), '#E5F1FF');
  assert.equal(getClassColor(1), '#E5F8EF');
  assert.equal(getClassColor(7), '#FFF7DF');
  assert.equal(getClassColor(8), '#E5F1FF'); // cycles back
});

