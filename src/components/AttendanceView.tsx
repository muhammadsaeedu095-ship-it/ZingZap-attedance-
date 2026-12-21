import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Users } from 'lucide-react';
import type {
  AttendanceAuditEntry,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  AttendanceWorkflowStep,
  ClassSection,
  CourseClass,
  PrincipalNotification,
  Student,
} from '../types/attendance';
import {
  applyCorrection,
  calculateAttendanceTotals,
  createAuditEntry,
  getAbsentStudents,
} from '../lib/attendanceLogic';
import { saveAttendanceBatch } from '../lib/attendanceService';
import { AttendanceDateConfirm } from './attendance/AttendanceDateConfirm';
import { AttendanceRollCallScreen } from './attendance/AttendanceRollCallScreen';
import { AttendanceSummaryScreen } from './attendance/AttendanceSummaryScreen';
import { AbsentCorrectionListScreen } from './attendance/AbsentCorrectionListScreen';
import { IndividualStudentCorrectionScreen } from './attendance/IndividualStudentCorrectionScreen';

interface AttendanceViewProps {
  uid: string;
  teacherName?: string;
  institutionId?: string;
  classes: CourseClass[];
  sections: ClassSection[];
  students: Student[];
  records: AttendanceRecord[];
  todayStr: string;
  initialClassId: string;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
  onGoToClasses: () => void;
  onGoToStudents: () => void;
  onAttendanceSubmitted?: (session: AttendanceSession, notification: PrincipalNotification) => void;
}

export function AttendanceView({
  uid,
  teacherName = 'Faculty',
  institutionId = 'INST-MAIN',
  classes,
  sections,
  students,
  records,
  todayStr,
  initialClassId,
  onNotify,
  onGoToClasses,
  onGoToStudents,
  onAttendanceSubmitted,
}: AttendanceViewProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClassId || classes[0]?.id || '',
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const [workflowStep, setWorkflowStep] = useState<AttendanceWorkflowStep>('date_selection');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus | ''>>({});
  const [correctionsAuditMap, setCorrectionsAuditMap] = useState<
    Map<string, AttendanceAuditEntry>
  >(() => new Map());
  const [selectedCorrectionStudent, setSelectedCorrectionStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialClassId && classes.some((c) => c.id === initialClassId)) {
      setSelectedClassId(initialClassId);
      setSelectedSectionId('all');
    } else if (!selectedClassId && classes.length > 0) {
      setSelectedClassId(classes[0].id);
    }
  }, [initialClassId, classes, selectedClassId]);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId),
    [classes, selectedClassId],
  );

  const selectedSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId),
    [sections, selectedSectionId],
  );

  const roster = useMemo(() => {
    if (!selectedClassId) return [];
    return students
      .filter((s) => {
        if (s.classId !== selectedClassId) return false;
        if (selectedSectionId !== 'all' && s.sectionId !== selectedSectionId) return false;
        return true;
      })
      .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));
  }, [students, selectedClassId, selectedSectionId]);

  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const existingRecordsMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) {
      map.set(`${r.classId}_${r.date}_${r.studentId}`, r);
    }
    return map;
  }, [records]);

  // Hydrate marks from existing saved records whenever class, section, date or roster changes
  useEffect(() => {
    const next: Record<string, AttendanceStatus | ''> = {};
    for (const stu of roster) {
      const existing = existingRecordsMap.get(`${selectedClassId}_${selectedDate}_${stu.id}`);
      next[stu.id] = existing ? existing.status : '';
    }
    setMarks(next);
    setCorrectionsAuditMap(new Map());
  }, [roster, selectedClassId, selectedDate, existingRecordsMap]);

  // Derived calculations via pure logic functions
  const totals = useMemo(() => calculateAttendanceTotals(roster, marks), [roster, marks]);
  const absentStudents = useMemo(() => getAbsentStudents(roster, marks), [roster, marks]);

  // Screen 1: Sequential Roll Call Handler
  const handleSelectMarkInRollCall = useCallback(
    (studentId: string, status: AttendanceStatus) => {
      setMarks((prev) => ({ ...prev, [studentId]: status }));

      if (currentIndex < roster.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else {
        // Last student completed -> Automatically advance to Screen 2 Summary
        setWorkflowStep('step2_summary');
      }
    },
    [currentIndex, roster.length],
  );

  const handlePreviousStudent = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  }, [currentIndex]);

  // Screen 3 & 4: Correction Handlers
  const handleOpenCorrectionForStudent = useCallback((student: Student) => {
    setSelectedCorrectionStudent(student);
    setWorkflowStep('step4_student_correction');
  }, []);

  const handleConfirmStudentCorrection = useCallback(
    (studentId: string, newStatus: AttendanceStatus) => {
      const currentMark = marks[studentId] || 'A';
      if (currentMark !== newStatus) {
        // Record audit history entry for tracking corrections
        const audit = createAuditEntry(
          (currentMark as AttendanceStatus) || 'A',
          newStatus,
          uid,
          `Correction made in Absent Review Workflow`,
        );
        setCorrectionsAuditMap((prev) => {
          const next = new Map(prev);
          next.set(studentId, audit);
          return next;
        });
      }

      setMarks((prev) => applyCorrection(prev, studentId, newStatus));
      setSelectedCorrectionStudent(null);
      // Return to Screen 3 Absent Student Correction List
      setWorkflowStep('step3_absent_list');
      onNotify('Student attendance updated.', 'success');
    },
    [marks, uid, onNotify],
  );

  // Screen 2: Submit Attendance to Firebase
  const handleSubmitAttendance = useCallback(async () => {
    if (!selectedClassId || !selectedDate) {
      onNotify('Select class and date first.', 'error');
      return;
    }
    if (roster.length === 0) {
      onNotify('No students in this class.', 'error');
      return;
    }

    setSaving(true);
    try {
      const entries = roster.map((stu) => ({
        studentId: stu.id,
        status: (marks[stu.id] || 'P') as AttendanceStatus,
      }));

      let written = 0;
      if (uid.startsWith('demo-')) {
        await new Promise((r) => setTimeout(r, 350));
        written = roster.length;
      } else {
        written = await saveAttendanceBatch(
          uid,
          selectedClassId,
          selectedSectionId === 'all' ? '' : selectedSectionId,
          selectedDate,
          entries,
          existingRecordsMap,
          {
            institutionId: 'INST-MAIN',
            studentMap,
            correctionsAuditMap,
          },
        );
      }

      if (onAttendanceSubmitted && selectedClass) {
        const presentCount = entries.filter((e) => e.status === 'P').length;
        const absentCount = entries.filter((e) => e.status === 'A').length;
        const leaveCount = entries.filter((e) => e.status === 'L').length;
        const secName = selectedSection ? selectedSection.name : '';
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const sessionObj: AttendanceSession = {
          id: `${selectedClassId}_${selectedSectionId || 'all'}_${selectedDate}`,
          institutionId: institutionId || 'INST-MAIN',
          classId: selectedClassId,
          className: selectedClass.name,
          sectionId: selectedSectionId === 'all' ? '' : selectedSectionId,
          sectionName: secName,
          date: selectedDate,
          status: 'completed',
          submittedAt: nowStr,
          submittedBy: uid,
          submittedByName: teacherName || 'Faculty',
          presentCount,
          absentCount,
          leaveCount,
          totalCount: roster.length,
          deadline: '09:30',
        };

        const notificationObj: PrincipalNotification = {
          id: `notif-${Date.now()}`,
          institutionId: institutionId || 'INST-MAIN',
          type: 'attendance_submitted',
          title: `${selectedClass.name} ${secName ? `— ${secName} Section` : ''} attendance submitted`,
          message: `${selectedClass.name} ${secName ? `— ${secName} Section` : ''} attendance submitted successfully by ${teacherName || 'Faculty'}. (${presentCount} Present, ${absentCount} Absent, ${leaveCount} Leave).`,
          timestamp: nowStr,
          read: false,
          classId: selectedClassId,
          sectionId: selectedSectionId === 'all' ? '' : selectedSectionId,
        };

        onAttendanceSubmitted(sessionObj, notificationObj);
      }

      onNotify(
        written === 0
          ? 'Attendance record is already up to date.'
          : `Attendance successfully submitted for ${roster.length} students.`,
        'success',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save attendance.', 'error');
    } finally {
      setSaving(false);
    }
  }, [
    selectedClassId,
    selectedDate,
    roster,
    marks,
    uid,
    selectedSectionId,
    existingRecordsMap,
    studentMap,
    correctionsAuditMap,
    selectedClass,
    selectedSection,
    institutionId,
    teacherName,
    onAttendanceSubmitted,
    onNotify,
  ]);

  // Empty state: No classes created yet
  if (classes.length === 0) {
    return (
      <div className="bg-white border border-[#D0E5FA] rounded-2xl p-8 sm:p-10 text-center max-w-lg mx-auto shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#EAF4FF] text-[#2878D0] flex items-center justify-center mx-auto">
          <BookOpen className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold font-display text-[#174A82]">No Classes Available</h3>
          <p className="text-sm text-slate-600 mt-1">
            Create an academic class and enroll student rosters before taking roll call.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToClasses}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#2878D0] hover:bg-[#1D65B5] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Manage Classes
        </button>
      </div>
    );
  }

  // Attendance Workflow Router
  switch (workflowStep) {
    case 'date_selection':
      return (
        <AttendanceDateConfirm
          classes={classes}
          sections={sections}
          selectedClassId={selectedClassId}
          selectedSectionId={selectedSectionId}
          selectedDate={selectedDate}
          rosterCount={roster.length}
          onClassChange={(clsId) => {
            setSelectedClassId(clsId);
            setSelectedSectionId('all');
          }}
          onSectionChange={setSelectedSectionId}
          onDateChange={setSelectedDate}
          onConfirmDate={() => {
            if (roster.length === 0) {
              onNotify('Enroll students before starting roll call.', 'error');
              return;
            }
            setCurrentIndex(0);
            setWorkflowStep('step1_roll_call');
          }}
          onGoToClasses={onGoToClasses}
          onGoToStudents={onGoToStudents}
        />
      );

    case 'step1_roll_call':
      return (
        <AttendanceRollCallScreen
          roster={roster}
          currentIndex={currentIndex}
          marks={marks}
          selectedClass={selectedClass}
          selectedSection={selectedSection}
          selectedDate={selectedDate}
          onSelectMark={handleSelectMarkInRollCall}
          onPreviousStudent={handlePreviousStudent}
          onExitRollCall={() => setWorkflowStep('date_selection')}
        />
      );

    case 'step2_summary':
      return (
        <AttendanceSummaryScreen
          selectedClass={selectedClass}
          selectedSection={selectedSection}
          selectedDate={selectedDate}
          totals={totals}
          isSaving={saving}
          onOpenAbsentCorrection={() => setWorkflowStep('step3_absent_list')}
          onReturnToRollCall={() => {
            setCurrentIndex(0);
            setWorkflowStep('step1_roll_call');
          }}
          onSubmitAttendance={handleSubmitAttendance}
        />
      );

    case 'step3_absent_list':
      return (
        <AbsentCorrectionListScreen
          absentStudents={absentStudents}
          selectedDate={selectedDate}
          onCorrectStudent={handleOpenCorrectionForStudent}
          onSaveAndReturn={() => setWorkflowStep('step2_summary')}
        />
      );

    case 'step4_student_correction':
      if (!selectedCorrectionStudent) {
        setWorkflowStep('step3_absent_list');
        return null;
      }
      return (
        <IndividualStudentCorrectionScreen
          student={selectedCorrectionStudent}
          currentStatus={marks[selectedCorrectionStudent.id] || 'A'}
          selectedDate={selectedDate}
          onConfirm={handleConfirmStudentCorrection}
          onCancel={() => {
            setSelectedCorrectionStudent(null);
            setWorkflowStep('step3_absent_list');
          }}
        />
      );

    default:
      return null;
  }
}
