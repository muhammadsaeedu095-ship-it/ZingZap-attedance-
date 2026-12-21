export type AttendanceStatus = 'P' | 'A' | 'L';
export type AttendanceFullStatus = 'Present' | 'Leave' | 'Absent';

export type AttendanceWorkflowStep =
  | 'date_selection'
  | 'step1_roll_call'
  | 'step2_summary'
  | 'step3_absent_list'
  | 'step4_student_correction';

export type ScreenId =
  | 'dashboard'
  | 'classes'
  | 'attendance'
  | 'students'
  | 'reports'
  | 'locker'
  | 'settings'
  | 'profile';

export type InstitutionType = 'School' | 'College' | 'Diploma College' | 'University';

export interface Institution {
  id: string;
  code: string; // Permanent code e.g. "CW-4821"
  name: string;
  type: InstitutionType;
  principalName: string;
  academicSystem: string; // e.g. "Semester System"
  numberOfClasses?: number;
  classNames?: string[];
  attendanceDeadline: string; // "09:30"
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherProfile {
  uid: string;
  displayName: string;
  email: string;
  department: string;
  institutionId?: string;
  institutionCode?: string;
  institutionName?: string;
  role: 'principal' | 'teacher';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CourseClass {
  id: string;
  teacherId: string;
  institutionId?: string;
  name: string;
  code: string;
  orderIndex?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassSection {
  id: string;
  teacherId: string;
  classId: string;
  institutionId?: string;
  name: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  teacherId: string;
  institutionId?: string;
  classId: string;
  sectionId: string;
  name: string;
  rollNumber: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceAuditEntry {
  previousStatus: AttendanceStatus | AttendanceFullStatus;
  newStatus: AttendanceStatus | AttendanceFullStatus;
  updatedBy: string;
  updatedAt: string;
  reason?: string;
}

export interface AttendanceRecord {
  id: string;
  teacherId: string;
  institutionId?: string;
  classId: string;
  sectionId: string;
  studentId: string;
  studentName?: string;
  rollNumber?: string;
  date: string;
  month: string;
  status: AttendanceStatus;
  attendanceStatus?: AttendanceFullStatus;
  createdBy?: string;
  lastUpdatedBy?: string;
  lastUpdatedTime?: string;
  auditHistory?: AttendanceAuditEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentBehaviorRecord {
  id: string;
  institutionId?: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  classId: string;
  className?: string;
  sectionId?: string;
  category: 'Academic Excellence' | 'Punctuality & Discipline' | 'Participation & Leadership' | 'Uniform & Conduct' | 'Needs Improvement';
  observation: string;
  remarks: string;
  date: string;
  submittedBy: string;
  submittedByName: string;
  createdAt?: unknown;
}

export interface AttendanceSession {
  id: string;
  institutionId: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  date: string;
  status: 'completed' | 'pending';
  submittedAt?: string;
  submittedBy?: string;
  submittedByName?: string;
  presentCount: number;
  absentCount: number;
  leaveCount: number;
  totalCount: number;
  deadline?: string;
}

export interface PrincipalNotification {
  id: string;
  institutionId: string;
  type: 'attendance_submitted' | 'attendance_pending_alert' | 'student_behavior';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  classId?: string;
  sectionId?: string;
  studentId?: string;
}

export interface PrincipalSecurity {
  institutionId?: string;
  pin: string; // 4-6 digit security PIN
  biometricEnabled: boolean;
  lastUnlockedAt?: unknown;
  updatedAt?: unknown;
}

