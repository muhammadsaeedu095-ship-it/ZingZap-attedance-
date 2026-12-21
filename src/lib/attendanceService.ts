import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AttendanceAuditEntry,
  AttendanceRecord,
  AttendanceStatus,
  ClassSection,
  CourseClass,
  Student,
  TeacherProfile,
} from '../types/attendance';

export const LIMITS = {
  displayName: 100,
  email: 160,
  department: 100,
  className: 80,
  classCode: 32,
  sectionName: 60,
  studentName: 100,
  rollNumber: 40,
} as const;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

function clamp(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export async function syncTeacherProfile(user: User): Promise<TeacherProfile> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as TeacherProfile;
    }

    const displayName = clamp(
      user.displayName || user.email?.split('@')[0] || 'Faculty Member',
      LIMITS.displayName,
    );
    const email = clamp(user.email || 'faculty@college.edu', LIMITS.email);

    const payload = {
      uid: user.uid,
      displayName,
      email,
      department: 'General Studies',
      role: 'teacher' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, payload);
    return {
      uid: user.uid,
      displayName,
      email,
      department: 'General Studies',
      role: 'teacher',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateTeacherProfile(
  uid: string,
  displayName: string,
  department: string,
): Promise<void> {
  const cleanName = clamp(displayName, LIMITS.displayName);
  const cleanDept = clamp(department, LIMITS.department);
  if (!cleanName) {
    throw new Error('Display name is required.');
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      department: cleanDept,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCourseClass(
  uid: string,
  name: string,
  code: string,
): Promise<string> {
  const cleanName = clamp(name, LIMITS.className);
  const cleanCode = clamp(code, LIMITS.classCode);
  if (!cleanName) {
    throw new Error('Class name is required.');
  }
  if (uid.startsWith('demo-')) {
    return `demo-cls-${Date.now()}`;
  }

  const ref = doc(collection(db, 'classes'));
  const path = `classes/${ref.id}`;
  try {
    await setDoc(ref, {
      teacherId: uid,
      name: cleanName,
      code: cleanCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCourseClass(
  classId: string,
  name: string,
  code: string,
): Promise<void> {
  if (classId.startsWith('demo-')) return;
  const cleanName = clamp(name, LIMITS.className);
  const cleanCode = clamp(code, LIMITS.classCode);
  if (!cleanName) {
    throw new Error('Class name is required.');
  }
  const path = `classes/${classId}`;
  try {
    await updateDoc(doc(db, 'classes', classId), {
      name: cleanName,
      code: cleanCode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCourseClassCascade(
  classId: string,
  sections: ClassSection[],
  students: Student[],
  records: AttendanceRecord[],
): Promise<void> {
  if (classId.startsWith('demo-')) return;
  const refsToDelete = [
    ...records.filter((r) => r.classId === classId).map((r) => doc(db, 'attendanceRecords', r.id)),
    ...students.filter((s) => s.classId === classId).map((s) => doc(db, 'students', s.id)),
    ...sections.filter((sec) => sec.classId === classId).map((sec) => doc(db, 'sections', sec.id)),
    doc(db, 'classes', classId),
  ];

  const path = `classes/${classId}`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < refsToDelete.length; i += chunkSize) {
      const batch = writeBatch(db);
      refsToDelete.slice(i, i + chunkSize).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSection(
  uid: string,
  classId: string,
  name: string,
): Promise<string> {
  const cleanName = clamp(name, LIMITS.sectionName);
  if (!cleanName) {
    throw new Error('Section name is required.');
  }
  if (uid.startsWith('demo-')) {
    return `demo-sec-${Date.now()}`;
  }

  const ref = doc(collection(db, 'sections'));
  const path = `sections/${ref.id}`;
  try {
    await setDoc(ref, {
      teacherId: uid,
      classId,
      name: cleanName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSection(sectionId: string, name: string): Promise<void> {
  if (sectionId.startsWith('demo-')) return;
  const cleanName = clamp(name, LIMITS.sectionName);
  if (!cleanName) {
    throw new Error('Section name is required.');
  }
  const path = `sections/${sectionId}`;
  try {
    await updateDoc(doc(db, 'sections', sectionId), {
      name: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSectionCascade(
  sectionId: string,
  students: Student[],
): Promise<void> {
  if (sectionId.startsWith('demo-')) return;
  const path = `sections/${sectionId}`;
  try {
    const affectedStudents = students.filter((s) => s.sectionId === sectionId);
    const batch = writeBatch(db);
    affectedStudents.forEach((student) => {
      batch.update(doc(db, 'students', student.id), {
        sectionId: '',
        updatedAt: serverTimestamp(),
      });
    });
    batch.delete(doc(db, 'sections', sectionId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createStudent(
  uid: string,
  input: { classId: string; sectionId: string; name: string; rollNumber: string },
): Promise<string> {
  const cleanName = clamp(input.name, LIMITS.studentName);
  const cleanRoll = clamp(input.rollNumber, LIMITS.rollNumber);
  if (!cleanName || !cleanRoll || !input.classId) {
    throw new Error('Student name, roll number, and class are required.');
  }
  if (uid.startsWith('demo-')) {
    return `demo-stu-${Date.now()}`;
  }

  const ref = doc(collection(db, 'students'));
  const path = `students/${ref.id}`;
  try {
    await setDoc(ref, {
      teacherId: uid,
      classId: input.classId,
      sectionId: input.sectionId || '',
      name: cleanName,
      rollNumber: cleanRoll,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudent(
  studentId: string,
  input: { classId: string; sectionId: string; name: string; rollNumber: string },
): Promise<void> {
  if (studentId.startsWith('demo-')) return;
  const cleanName = clamp(input.name, LIMITS.studentName);
  const cleanRoll = clamp(input.rollNumber, LIMITS.rollNumber);
  if (!cleanName || !cleanRoll || !input.classId) {
    throw new Error('Student name, roll number, and class are required.');
  }

  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      classId: input.classId,
      sectionId: input.sectionId || '',
      name: cleanName,
      rollNumber: cleanRoll,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudentCascade(
  studentId: string,
  records: AttendanceRecord[],
): Promise<void> {
  if (studentId.startsWith('demo-')) return;
  const path = `students/${studentId}`;
  try {
    const batch = writeBatch(db);
    records
      .filter((r) => r.studentId === studentId)
      .slice(0, 400)
      .forEach((r) => batch.delete(doc(db, 'attendanceRecords', r.id)));
    batch.delete(doc(db, 'students', studentId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAttendanceBatch(
  uid: string,
  classId: string,
  sectionId: string,
  date: string,
  entries: Array<{ studentId: string; status: AttendanceStatus }>,
  existingRecordsMap: Map<string, AttendanceRecord>,
  options?: {
    institutionId?: string;
    studentMap?: Map<string, Student>;
    correctionsAuditMap?: Map<string, AttendanceAuditEntry>;
  },
): Promise<number> {
  if (!DATE_REGEX.test(date)) {
    throw new Error('Invalid attendance date format.');
  }
  const month = date.slice(0, 7);
  if (!MONTH_REGEX.test(month)) {
    throw new Error('Invalid attendance month.');
  }

  if (uid.startsWith('demo-')) {
    return entries.length;
  }

  const path = 'attendanceRecords';
  let writeCount = 0;
  const nowIso = new Date().toISOString();
  const institutionId = clamp(options?.institutionId || 'INST-MAIN', 128);

  try {
    const chunkSize = 400;
    for (let i = 0; i < entries.length; i += chunkSize) {
      const chunk = entries.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      let chunkHasOps = false;

      for (const entry of chunk) {
        const recordId = `${classId}_${date}_${entry.studentId}`;
        const existing = existingRecordsMap.get(recordId);
        const ref = doc(db, 'attendanceRecords', recordId);
        const stu = options?.studentMap?.get(entry.studentId);
        const studentName = stu?.name ? clamp(stu.name, LIMITS.studentName) : (existing?.studentName || 'Student');
        const rollNumber = stu?.rollNumber ? clamp(stu.rollNumber, LIMITS.rollNumber) : (existing?.rollNumber || '—');
        const fullStatus: 'Present' | 'Leave' | 'Absent' =
          entry.status === 'P' ? 'Present' : entry.status === 'L' ? 'Leave' : 'Absent';

        const auditEntry = options?.correctionsAuditMap?.get(entry.studentId);

        if (existing) {
          const statusChanged = existing.status !== entry.status;
          if (statusChanged || auditEntry) {
            const priorHistory = Array.isArray(existing.auditHistory) ? existing.auditHistory : [];
            const newHistory = auditEntry ? [...priorHistory, auditEntry].slice(-50) : priorHistory;

            batch.update(ref, {
              status: entry.status,
              attendanceStatus: fullStatus,
              studentName,
              rollNumber,
              institutionId,
              lastUpdatedBy: uid,
              lastUpdatedTime: nowIso,
              ...(newHistory.length > 0 ? { auditHistory: newHistory } : {}),
              updatedAt: serverTimestamp(),
            });
            chunkHasOps = true;
            writeCount += 1;
          }
        } else {
          const initialHistory = auditEntry ? [auditEntry] : [];
          batch.set(ref, {
            teacherId: uid,
            institutionId,
            classId,
            sectionId: sectionId || '',
            studentId: entry.studentId,
            studentName,
            rollNumber,
            date,
            month,
            status: entry.status,
            attendanceStatus: fullStatus,
            createdBy: uid,
            lastUpdatedBy: uid,
            lastUpdatedTime: nowIso,
            ...(initialHistory.length > 0 ? { auditHistory: initialHistory } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          chunkHasOps = true;
          writeCount += 1;
        }
      }

      if (chunkHasOps) {
        await batch.commit();
      }
    }

    return writeCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleRoster(uid: string): Promise<void> {
  if (uid.startsWith('demo-')) return;
  const path = 'classes';
  try {
    // 1 class + 2 sections + 6 students = 9 documents total (under 10-doc cap)
    const classRef = doc(collection(db, 'classes'));
    const secARef = doc(collection(db, 'sections'));
    const secBRef = doc(collection(db, 'sections'));

    const batch = writeBatch(db);
    batch.set(classRef, {
      teacherId: uid,
      name: 'B.S. Computer Science',
      code: 'CS-201',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(secARef, {
      teacherId: uid,
      classId: classRef.id,
      name: 'Section A',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(secBRef, {
      teacherId: uid,
      classId: classRef.id,
      name: 'Section B',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const sampleStudents = [
      { name: 'Aarav Sharma', rollNumber: 'CS-01', sectionId: secARef.id },
      { name: 'Zoya Khan', rollNumber: 'CS-02', sectionId: secARef.id },
      { name: 'Rohan Patel', rollNumber: 'CS-03', sectionId: secARef.id },
      { name: 'Maya Lin', rollNumber: 'CS-04', sectionId: secBRef.id },
      { name: 'Bilal Ahmed', rollNumber: 'CS-05', sectionId: secBRef.id },
      { name: 'Elena Vance', rollNumber: 'CS-06', sectionId: secBRef.id },
    ];

    sampleStudents.forEach((st) => {
      const stuRef = doc(collection(db, 'students'));
      batch.set(stuRef, {
        teacherId: uid,
        classId: classRef.id,
        sectionId: st.sectionId,
        name: st.name,
        rollNumber: st.rollNumber,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSingleRecord(recordId: string): Promise<void> {
  const path = `attendanceRecords/${recordId}`;
  try {
    await deleteDoc(doc(db, 'attendanceRecords', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function sortClasses(list: CourseClass[]): CourseClass[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}
