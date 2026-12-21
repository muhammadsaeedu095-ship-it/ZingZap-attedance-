import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { CheckSquare, Lock, Plus } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { seedSampleRoster, sortClasses, syncTeacherProfile } from './lib/attendanceService';
import type {
  AttendanceRecord,
  AttendanceSession,
  ClassSection,
  CourseClass,
  Institution,
  PrincipalNotification,
  PrincipalSecurity,
  ScreenId,
  Student,
  StudentBehaviorRecord,
  TeacherProfile,
} from './types/attendance';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreen } from './components/SplashScreen';
import { AuthView } from './components/AuthView';
import { InstitutionRegistrationModal } from './components/InstitutionRegistrationModal';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { ClassesView } from './components/ClassesView';
import { StudentsView } from './components/StudentsView';
import { AttendanceView } from './components/AttendanceView';
import { ReportsView } from './components/ReportsView';
import { PrincipalLockerView } from './components/PrincipalLockerView';
import { SettingsView } from './components/SettingsView';
import { ProfileView } from './components/ProfileView';
import { Toast, type ToastMessage } from './components/Toast';

function getLocalTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DEFAULT_INSTITUTION: Institution = {
  id: 'inst-apex-01',
  code: 'CW-4821',
  name: 'Apex Model College',
  type: 'College',
  principalName: 'Dr. M. S. Khan',
  academicSystem: 'Semester System',
  numberOfClasses: 2,
  classNames: ['B.S. Computer Science', 'Class 9'],
  attendanceDeadline: '09:30',
};

function ClassWiseApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Splash Screen state
  const [showSplash, setShowSplash] = useState(true);

  // Active navigation screen
  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard');
  const [attInitialClassId, setAttInitialClassId] = useState<string>('');

  // Institution State
  const [institution, setInstitution] = useState<Institution | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('classwise_institution');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return DEFAULT_INSTITUTION;
  });

  const [registeredInstitutions, setRegisteredInstitutions] = useState<Institution[]>([
    DEFAULT_INSTITUTION,
  ]);
  const [showInstRegistrationModal, setShowInstRegistrationModal] = useState(false);

  // Principal Security State (4-digit PIN default: 1234)
  const [securityConfig, setSecurityConfig] = useState<PrincipalSecurity | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('classwise_security');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return { pin: '1234', biometricEnabled: true };
  });

  // Student Behavior Records (feeds Student Profile & Principal Locker)
  const [behaviors, setBehaviors] = useState<StudentBehaviorRecord[]>([
    {
      id: 'beh-1',
      studentId: 'demo-s1',
      studentName: 'Aarav Sharma',
      rollNumber: 'CS-01',
      classId: 'demo-class-cs',
      className: 'B.S. Computer Science',
      date: getLocalTodayString(),
      category: 'Academic Excellence',
      observation: 'Awarded highest score in Data Structures algorithm test.',
      remarks: 'Demonstrated outstanding problem solving under timed conditions.',
      submittedBy: 'demo-faculty',
      submittedByName: 'Prof. Sarah Jenkins',
      createdAt: Date.now() - 3600000,
    },
    {
      id: 'beh-2',
      studentId: 'demo-s5',
      studentName: 'Bilal Ahmed',
      rollNumber: 'CS-05',
      classId: 'demo-class-cs',
      className: 'B.S. Computer Science',
      date: getLocalTodayString(),
      category: 'Punctuality & Discipline',
      observation: 'Arrived 25 minutes late without prior advisor permission.',
      remarks: 'Informed regarding institutional punctuality policies.',
      submittedBy: 'demo-faculty',
      submittedByName: 'Prof. Sarah Jenkins',
      createdAt: Date.now() - 7200000,
    },
  ]);

  // Principal Notifications
  const [notifications, setNotifications] = useState<PrincipalNotification[]>([
    {
      id: 'notif-initial',
      institutionId: 'inst-apex-01',
      type: 'attendance_submitted',
      title: 'B.S. Computer Science attendance submitted',
      message: 'Morning roll call was completed and verified on time.',
      timestamp: '09:15 AM',
      read: false,
      classId: 'demo-class-cs',
    },
  ]);

  // Core Data
  const [classes, setClasses] = useState<CourseClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Modals & Feedback
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Demo Mode check
  const [isDemoMode, setIsDemoMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('autostart') === '1' || params.get('demo') === '1';
    }
    return false;
  });

  const todayStr = useMemo(() => getLocalTodayString(), []);

  const notify = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2800);
  }, []);

  // Demo initial datasets
  const DEMO_CLASSES: CourseClass[] = useMemo(
    () => [
      {
        id: 'demo-class-cs',
        teacherId: 'demo-faculty',
        name: 'B.S. Computer Science',
        code: 'CS-201',
      },
      {
        id: 'demo-class-9',
        teacherId: 'demo-faculty',
        name: 'Class 9',
        code: 'C-09',
      },
    ],
    [],
  );

  const DEMO_SECTIONS: ClassSection[] = useMemo(
    () => [
      {
        id: 'demo-sec-a',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        name: 'Section A',
      },
      {
        id: 'demo-sec-b',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        name: 'Section B',
      },
      {
        id: 'demo-sec-jinnah',
        teacherId: 'demo-faculty',
        classId: 'demo-class-9',
        name: 'Jinnah',
      },
      {
        id: 'demo-sec-iqbal',
        teacherId: 'demo-faculty',
        classId: 'demo-class-9',
        name: 'Iqbal',
      },
    ],
    [],
  );

  const DEMO_STUDENTS: Student[] = useMemo(
    () => [
      {
        id: 'demo-s1',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-a',
        name: 'Aarav Sharma',
        rollNumber: 'CS-01',
      },
      {
        id: 'demo-s2',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-a',
        name: 'Zoya Khan',
        rollNumber: 'CS-02',
      },
      {
        id: 'demo-s3',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-a',
        name: 'Rohan Patel',
        rollNumber: 'CS-03',
      },
      {
        id: 'demo-s4',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-b',
        name: 'Maya Lin',
        rollNumber: 'CS-04',
      },
      {
        id: 'demo-s5',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-b',
        name: 'Bilal Ahmed',
        rollNumber: 'CS-05',
      },
      {
        id: 'demo-s6',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-b',
        name: 'Elena Vance',
        rollNumber: 'CS-06',
      },
      {
        id: 'demo-s7',
        teacherId: 'demo-faculty',
        classId: 'demo-class-9',
        sectionId: 'demo-sec-jinnah',
        name: 'Hamza Ali',
        rollNumber: '9A-01',
      },
      {
        id: 'demo-s8',
        teacherId: 'demo-faculty',
        classId: 'demo-class-9',
        sectionId: 'demo-sec-jinnah',
        name: 'Fatima Noor',
        rollNumber: '9A-02',
      },
      {
        id: 'demo-s9',
        teacherId: 'demo-faculty',
        classId: 'demo-class-9',
        sectionId: 'demo-sec-iqbal',
        name: 'Tariq Mehmood',
        rollNumber: '9B-01',
      },
    ],
    [],
  );

  // Demo attendance records for today and past days
  const DEMO_RECORDS: AttendanceRecord[] = useMemo(() => {
    const recs: AttendanceRecord[] = [
      {
        id: 'rec-1',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-a',
        studentId: 'demo-s1',
        date: todayStr,
        month: todayStr.slice(0, 7),
        status: 'P',
        lastUpdatedTime: '09:12 AM',
      },
      {
        id: 'rec-2',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-a',
        studentId: 'demo-s2',
        date: todayStr,
        month: todayStr.slice(0, 7),
        status: 'P',
        lastUpdatedTime: '09:12 AM',
      },
      {
        id: 'rec-3',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-a',
        studentId: 'demo-s3',
        date: todayStr,
        month: todayStr.slice(0, 7),
        status: 'A',
        lastUpdatedTime: '09:12 AM',
      },
      {
        id: 'rec-4',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-b',
        studentId: 'demo-s4',
        date: todayStr,
        month: todayStr.slice(0, 7),
        status: 'P',
        lastUpdatedTime: '09:14 AM',
      },
      {
        id: 'rec-5',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-b',
        studentId: 'demo-s5',
        date: todayStr,
        month: todayStr.slice(0, 7),
        status: 'L',
        lastUpdatedTime: '09:14 AM',
      },
      {
        id: 'rec-6',
        teacherId: 'demo-faculty',
        classId: 'demo-class-cs',
        sectionId: 'demo-sec-b',
        studentId: 'demo-s6',
        date: todayStr,
        month: todayStr.slice(0, 7),
        status: 'P',
        lastUpdatedTime: '09:14 AM',
      },
    ];
    return recs;
  }, [todayStr]);

  // Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        if (!isDemoMode) {
          setProfile(null);
          setClasses([]);
          setSections([]);
          setStudents([]);
          setRecords([]);
        } else {
          setProfile({
            uid: 'demo-principal',
            displayName: 'Dr. M. S. Khan',
            email: 'principal@apex.edu',
            department: 'Institutional Administration',
            role: 'principal',
          });
          setClasses(DEMO_CLASSES);
          setSections(DEMO_SECTIONS);
          setStudents(DEMO_STUDENTS);
          setRecords(DEMO_RECORDS);
        }
        setDataLoading(false);
        setAuthReady(true);
        return;
      }

      try {
        const synced = await syncTeacherProfile(user);
        setProfile(synced);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [isDemoMode, DEMO_CLASSES, DEMO_SECTIONS, DEMO_STUDENTS, DEMO_RECORDS]);

  // Instant Demo Triggers
  function startDemoPrincipal() {
    setIsDemoMode(true);
    setProfile({
      uid: 'demo-principal',
      displayName: 'Dr. M. S. Khan',
      email: 'principal@apex.edu',
      department: 'College Administration',
      role: 'principal',
    });
    setClasses(DEMO_CLASSES);
    setSections(DEMO_SECTIONS);
    setStudents(DEMO_STUDENTS);
    setRecords(DEMO_RECORDS);
    setActiveScreen('dashboard');
    setShowSplash(false);
    notify('Signed in as Principal with full Vault oversight.');
  }

  function startDemoTeacher() {
    setIsDemoMode(true);
    setProfile({
      uid: 'demo-faculty',
      displayName: 'Prof. Sarah Jenkins',
      email: 'faculty@apex.edu',
      department: 'Computer Science & Engineering',
      role: 'teacher',
    });
    setClasses(DEMO_CLASSES);
    setSections(DEMO_SECTIONS);
    setStudents(DEMO_STUDENTS);
    setRecords(DEMO_RECORDS);
    setActiveScreen('dashboard');
    setShowSplash(false);
    notify('Signed in as Faculty Member.');
  }

  const uid = firebaseUser?.uid ?? (isDemoMode ? (profile?.uid ?? 'demo-principal') : null);

  // Firestore Live Subscriptions for Authenticated Users
  useEffect(() => {
    if (!authReady || !firebaseUser || !uid) return;

    setDataLoading(true);
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 4) setDataLoading(false);
    };

    const classesQuery = query(
      collection(db, 'classes'),
      where('teacherId', '==', uid),
      limit(100),
    );
    const sectionsQuery = query(
      collection(db, 'sections'),
      where('teacherId', '==', uid),
      limit(250),
    );
    const studentsQuery = query(
      collection(db, 'students'),
      where('teacherId', '==', uid),
      limit(500),
    );
    const recordsQuery = query(
      collection(db, 'attendanceRecords'),
      where('teacherId', '==', uid),
      limit(500),
    );

    const unsubClasses = onSnapshot(
      classesQuery,
      (snap) => {
        const next = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CourseClass, 'id'>),
        }));
        setClasses(sortClasses(next));
        markLoaded();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'classes');
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      },
    );

    const unsubSections = onSnapshot(
      sectionsQuery,
      (snap) => {
        setSections(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ClassSection, 'id'>),
          })),
        );
        markLoaded();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'sections');
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      },
    );

    const unsubStudents = onSnapshot(
      studentsQuery,
      (snap) => {
        setStudents(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Student, 'id'>),
          })),
        );
        markLoaded();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'students');
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      },
    );

    const unsubRecords = onSnapshot(
      recordsQuery,
      (snap) => {
        setRecords(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AttendanceRecord, 'id'>),
          })),
        );
        markLoaded();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'attendanceRecords');
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      },
    );

    return () => {
      unsubClasses();
      unsubSections();
      unsubStudents();
      unsubRecords();
    };
  }, [authReady, firebaseUser, uid]);

  if (fatalError) {
    throw fatalError;
  }

  // Sign out handler
  async function handleSignOut() {
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
      setIsDemoMode(false);
      setProfile(null);
      setActiveScreen('dashboard');
      notify('Signed out successfully.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to sign out.', 'error');
    }
  }

  // Start attendance from dashboard or classes list
  function handleStartAttendanceForClass(classId: string) {
    setAttInitialClassId(classId);
    setActiveScreen('attendance');
  }

  // Load sample roster
  async function handleLoadSampleRoster() {
    if (!uid) return;
    try {
      await seedSampleRoster(uid);
      notify('Sample college roster loaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load sample roster.', 'error');
    }
  }

  // Student Behavior logging handler (from StudentProfileModal)
  async function handleAddBehavior(recordData: Omit<StudentBehaviorRecord, 'id' | 'createdAt'>) {
    const newRecord: StudentBehaviorRecord = {
      ...recordData,
      id: `beh-${Date.now()}`,
      createdAt: Date.now(),
    };
    setBehaviors((prev) => [newRecord, ...prev]);

    // Add alert notification for the Principal
    const notif: PrincipalNotification = {
      id: `notif-${Date.now()}`,
      institutionId: institution?.id || 'inst-apex-01',
      type: 'student_behavior',
      title: `Behavior note: ${newRecord.studentName} (${newRecord.category})`,
      message: `${newRecord.observation} — Logged by ${newRecord.submittedByName}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    notify(`Behavior record for ${newRecord.studentName} logged and dispatched to Principal Locker.`);
  }

  // Attendance submission callback from AttendanceView
  function handleAttendanceSubmitted(
    _session: AttendanceSession,
    notification: PrincipalNotification,
  ) {
    setNotifications((prev) => [notification, ...prev]);
  }

  // Notification management (Mark as read reduces counter, dismiss deletes)
  function handleMarkNotificationRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }

  function handleDismissNotification(id: string) {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }

  function handleClearAllNotifications() {
    setNotifications([]);
  }

  // Security PIN update handler
  function handleUpdateSecurityPin(newPin: string) {
    const updated: PrincipalSecurity = {
      pin: newPin,
      biometricEnabled: true,
      lastUnlockedAt: Date.now(),
    };
    setSecurityConfig(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('classwise_security', JSON.stringify(updated));
    }
  }

  // Deadline update handler
  function handleUpdateDeadline(newDeadline: string) {
    if (!institution) return;
    const updated: Institution = { ...institution, attendanceDeadline: newDeadline };
    setInstitution(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('classwise_institution', JSON.stringify(updated));
    }
  }

  // Institution Registration Completion Handler
  function handleInstitutionRegistered(
    newInst: Institution,
    initialClasses: Array<{ name: string; code: string; sections: string[] }>,
  ) {
    setInstitution(newInst);
    setRegisteredInstitutions((prev) => [newInst, ...prev]);
    setShowInstRegistrationModal(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('classwise_institution', JSON.stringify(newInst));
    }

    // Populate initial classes from registration
    const createdClasses: CourseClass[] = initialClasses.map((c, i) => ({
      id: `cls-${Date.now()}-${i}`,
      teacherId: uid || 'demo-principal',
      name: c.name,
      code: c.code,
    }));
    setClasses(createdClasses);

    // Populate sections
    const createdSections: ClassSection[] = [];
    initialClasses.forEach((c, i) => {
      const clsId = createdClasses[i].id;
      c.sections.forEach((secName, j) => {
        createdSections.push({
          id: `sec-${Date.now()}-${i}-${j}`,
          teacherId: uid || 'demo-principal',
          classId: clsId,
          name: secName,
        });
      });
    });
    setSections(createdSections);

    // Trigger splash screen before entering application as required
    setShowSplash(true);
    notify(`Institution ${newInst.name} registered with Code ${newInst.code}!`);
  }

  // Splash Screen view
  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} minDurationMs={1800} />;
  }

  // Loading auth initial state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7FAFE] text-slate-800 flex flex-col items-center justify-center p-6 select-none">
        <div className="w-16 h-16 rounded-3xl bg-[#0C2854] flex items-center justify-center text-white font-display font-extrabold text-2xl mb-4 shadow-md">
          CW
        </div>
        <p className="font-display text-xl font-extrabold text-[#0C2854]">ClassWise</p>
        <p className="text-xs font-semibold text-[#0875DF] mt-1">
          Better Attendance. Brighter Future.
        </p>
      </div>
    );
  }

  // Not authenticated & not demo -> Show AuthView
  if ((!firebaseUser && !isDemoMode) || !profile) {
    return (
      <>
        <AuthView
          onExploreDemoPrincipal={startDemoPrincipal}
          onExploreDemoTeacher={startDemoTeacher}
          onPrincipalRegisterRequest={(_email, name) => {
            setShowInstRegistrationModal(true);
          }}
          institutions={registeredInstitutions}
        />
        {showInstRegistrationModal && (
          <InstitutionRegistrationModal
            isOpen={showInstRegistrationModal}
            onClose={() => setShowInstRegistrationModal(false)}
            onRegisterComplete={handleInstitutionRegistered}
            initialPrincipalName={profile?.displayName || 'Dr. Principal'}
          />
        )}
      </>
    );
  }

  // Screen Title & CTA Meta Mapping
  const screenMeta: Record<
    ScreenId,
    { title: string; cta?: { label: string; onClick: () => void; icon?: React.ReactNode } }
  > = {
    dashboard: {
      title: 'Institutional Overview',
      cta: {
        label: 'Take Attendance',
        onClick: () => {
          setAttInitialClassId('');
          setActiveScreen('attendance');
        },
        icon: <CheckSquare className="w-4 h-4" />,
      },
    },
    attendance: {
      title: 'Take Attendance',
    },
    classes: {
      title: 'Classes & Sections',
      cta: {
        label: 'Add Class',
        onClick: () => setShowAddClassModal(true),
        icon: <Plus className="w-4 h-4" />,
      },
    },
    students: {
      title: 'Students Register',
      cta: {
        label: 'Add Student',
        onClick: () => {
          if (classes.length === 0) {
            notify('Please create a class first.', 'error');
            setActiveScreen('classes');
          } else {
            setShowAddStudentModal(true);
          }
        },
        icon: <Plus className="w-4 h-4" />,
      },
    },
    reports: {
      title: 'Attendance Reports',
    },
    locker: {
      title: 'Principal Private Locker',
      cta: {
        label: 'Vault Settings',
        onClick: () => setActiveScreen('settings'),
        icon: <Lock className="w-4 h-4 text-[#FFD45A]" />,
      },
    },
    settings: {
      title: 'Institutional Settings',
    },
    profile: {
      title: 'Profile',
    },
  };

  const currentMeta = screenMeta[activeScreen] || { title: 'ClassWise Attendance' };

  return (
    <>
      <AppShell
        activeScreen={activeScreen}
        onNavigate={(screen) => {
          if (screen !== 'attendance') setAttInitialClassId('');
          setActiveScreen(screen);
        }}
        profile={profile}
        institution={institution}
        onSignOut={handleSignOut}
        headerTitle={currentMeta.title}
        primaryAction={currentMeta.cta}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onDismissNotification={handleDismissNotification}
        onClearAllNotifications={handleClearAllNotifications}
      >
        {activeScreen === 'dashboard' && (
          <DashboardView
            profile={profile}
            institution={institution}
            classes={classes}
            sections={sections}
            students={students}
            records={records}
            todayStr={todayStr}
            loading={dataLoading}
            onNavigate={setActiveScreen}
            onStartAttendanceForClass={handleStartAttendanceForClass}
            onLoadSampleRoster={handleLoadSampleRoster}
          />
        )}

        {activeScreen === 'classes' && (
          <ClassesView
            uid={profile.uid}
            classes={classes}
            sections={sections}
            students={students}
            records={records}
            showAddClassModal={showAddClassModal}
            onOpenAddClassModal={() => setShowAddClassModal(true)}
            onCloseAddClassModal={() => setShowAddClassModal(false)}
            onNotify={notify}
            onStartAttendanceForClass={handleStartAttendanceForClass}
            onViewSectionStudents={(clsId) => {
              setAttInitialClassId(clsId);
              setActiveScreen('students');
            }}
          />
        )}

        {activeScreen === 'students' && (
          <StudentsView
            uid={profile.uid}
            classes={classes}
            sections={sections}
            students={students}
            records={records}
            behaviors={behaviors}
            showAddStudentModal={showAddStudentModal}
            onOpenAddStudentModal={() => setShowAddStudentModal(true)}
            onCloseAddStudentModal={() => setShowAddStudentModal(false)}
            onNotify={notify}
            onGoToClasses={() => setActiveScreen('classes')}
            onAddBehavior={handleAddBehavior}
            currentUserName={profile.displayName}
            preselectedClassId={attInitialClassId}
          />
        )}

        {activeScreen === 'attendance' && (
          <AttendanceView
            uid={profile.uid}
            teacherName={profile.displayName}
            institutionId={institution?.id || 'inst-apex-01'}
            classes={classes}
            sections={sections}
            students={students}
            records={records}
            todayStr={todayStr}
            initialClassId={attInitialClassId}
            onNotify={notify}
            onGoToClasses={() => setActiveScreen('classes')}
            onGoToStudents={() => setActiveScreen('students')}
            onAttendanceSubmitted={handleAttendanceSubmitted}
          />
        )}

        {activeScreen === 'reports' && (
          <ReportsView
            classes={classes}
            students={students}
            records={records}
            todayStr={todayStr}
          />
        )}

        {activeScreen === 'locker' && (
          <PrincipalLockerView
            profile={profile}
            classes={classes}
            sections={sections}
            students={students}
            records={records}
            behaviors={behaviors}
            notifications={notifications}
            securityConfig={securityConfig}
            onUpdateSecurityPin={handleUpdateSecurityPin}
            onOpenSessionReport={(clsId) => {
              setAttInitialClassId(clsId);
              setActiveScreen('reports');
            }}
            todayStr={todayStr}
            defaultDeadline={institution?.attendanceDeadline || '09:30'}
            onNotify={notify}
            onMarkNotificationRead={handleMarkNotificationRead}
            onDismissNotification={handleDismissNotification}
          />
        )}

        {activeScreen === 'settings' && (
          <SettingsView
            profile={profile}
            institution={institution}
            securityConfig={securityConfig}
            onUpdateDeadline={handleUpdateDeadline}
            onUpdateSecurityPin={handleUpdateSecurityPin}
            onSignOut={handleSignOut}
            onNotify={notify}
          />
        )}

        {activeScreen === 'profile' && (
          <ProfileView
            profile={profile}
            onProfileUpdated={setProfile}
            onSignOut={handleSignOut}
            onNotify={notify}
          />
        )}
      </AppShell>

      {/* Institution Registration Modal */}
      {showInstRegistrationModal && (
        <InstitutionRegistrationModal
          isOpen={showInstRegistrationModal}
          onClose={() => setShowInstRegistrationModal(false)}
          onRegisterComplete={handleInstitutionRegistered}
          initialPrincipalName={profile.displayName}
        />
      )}

      {/* Feedback Toast */}
      <Toast toast={toast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ClassWiseApp />
    </ErrorBoundary>
  );
}
