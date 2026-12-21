import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import type {
  AttendanceRecord,
  ClassSection,
  CourseClass,
  Student,
  StudentBehaviorRecord,
} from '../types/attendance';
import {
  createStudent,
  deleteStudentCascade,
  LIMITS,
  updateStudent,
} from '../lib/attendanceService';
import { StudentProfileModal } from './StudentProfileModal';

interface StudentsViewProps {
  uid: string;
  classes: CourseClass[];
  sections: ClassSection[];
  students: Student[];
  records: AttendanceRecord[];
  behaviors?: StudentBehaviorRecord[];
  showAddStudentModal: boolean;
  onOpenAddStudentModal: () => void;
  onCloseAddStudentModal: () => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
  onGoToClasses: () => void;
  onAddBehavior?: (behavior: Omit<StudentBehaviorRecord, 'id' | 'createdAt'>) => Promise<void>;
  currentUserName?: string;
  preselectedClassId?: string;
  preselectedSectionId?: string;
}

export function StudentsView({
  uid,
  classes,
  sections,
  students,
  records,
  behaviors = [],
  showAddStudentModal,
  onOpenAddStudentModal,
  onCloseAddStudentModal,
  onNotify,
  onGoToClasses,
  onAddBehavior = async () => {},
  currentUserName = 'Faculty Member',
  preselectedClassId,
  preselectedSectionId,
}: StudentsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClassId, setFilterClassId] = useState<string>(preselectedClassId || 'all');
  const [filterSectionId, setFilterSectionId] = useState<string>(preselectedSectionId || 'all');

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [viewingProfileStudent, setViewingProfileStudent] = useState<Student | null>(null);

  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [saving, setSaving] = useState(false);

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const sectionMap = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);

  // Compute student attendance percentages from records
  const studentStatsMap = useMemo(() => {
    const map = new Map<string, { total: number; present: number; percentage: number }>();
    for (const r of records) {
      const curr = map.get(r.studentId) ?? { total: 0, present: 0, percentage: 0 };
      curr.total += 1;
      if (r.status === 'P') curr.present += 1;
      curr.percentage = curr.total > 0 ? Math.round((curr.present / curr.total) * 100) : 0;
      map.set(r.studentId, curr);
    }
    return map;
  }, [records]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => {
        if (filterClassId !== 'all' && s.classId !== filterClassId) return false;
        if (filterSectionId !== 'all' && s.sectionId !== filterSectionId) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.rollNumber.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));
  }, [students, searchQuery, filterClassId, filterSectionId]);

  const modalClassId = classId || classes[0]?.id || '';
  const availableSections = useMemo(
    () => sections.filter((s) => s.classId === modalClassId),
    [sections, modalClassId],
  );

  function openCreateModal() {
    if (classes.length === 0) {
      onNotify('Please create a class before adding students.', 'error');
      return;
    }
    setEditingStudent(null);
    setName('');
    setRollNumber('');
    const defaultCid = filterClassId !== 'all' ? filterClassId : classes[0].id;
    setClassId(defaultCid);
    setSectionId(filterSectionId !== 'all' ? filterSectionId : '');
    onOpenAddStudentModal();
  }

  function openEditModal(student: Student, e: React.MouseEvent) {
    e.stopPropagation();
    setEditingStudent(student);
    setName(student.name);
    setRollNumber(student.rollNumber);
    setClassId(student.classId);
    setSectionId(student.sectionId || '');
  }

  function closeModal() {
    setEditingStudent(null);
    setName('');
    setRollNumber('');
    setClassId('');
    setSectionId('');
    onCloseAddStudentModal();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetClassId = classId || classes[0]?.id || '';
    const cleanName = name.trim();
    const cleanRoll = rollNumber.trim();

    if (!cleanName || !cleanRoll || !targetClassId) {
      onNotify('Student name, roll number, and class are required.', 'error');
      return;
    }

    const duplicate = students.find(
      (s) =>
        s.classId === targetClassId &&
        s.rollNumber.toLowerCase() === cleanRoll.toLowerCase() &&
        s.id !== editingStudent?.id,
    );
    if (duplicate) {
      onNotify('A student with this roll number already exists in this class.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, {
          name: cleanName,
          rollNumber: cleanRoll,
          classId: targetClassId,
          sectionId,
        });
        onNotify('Student updated.');
      } else {
        await createStudent(uid, {
          name: cleanName,
          rollNumber: cleanRoll,
          classId: targetClassId,
          sectionId,
        });
        onNotify('Student added.');
      }
      closeModal();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save student.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(studentId: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await deleteStudentCascade(studentId, records);
      setConfirmDeleteId(null);
      onNotify('Student removed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete student.', 'error');
    }
  }

  const isModalOpen = showAddStudentModal || editingStudent !== null;

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student by name or roll number..."
            className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-[#0C2854] placeholder:text-slate-400 font-medium"
          />
        </div>

        <select
          aria-label="Filter by Class"
          value={filterClassId}
          onChange={(e) => {
            setFilterClassId(e.target.value);
            setFilterSectionId('all');
          }}
          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-medium text-slate-800 sm:w-48"
        >
          <option value="all">All Classes</option>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name}
            </option>
          ))}
        </select>

        {filterClassId !== 'all' && (
          <select
            aria-label="Filter by Section"
            value={filterSectionId}
            onChange={(e) => setFilterSectionId(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-medium text-slate-800 sm:w-44"
          >
            <option value="all">All Sections</option>
            {sections
              .filter((s) => s.classId === filterClassId)
              .map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
          </select>
        )}

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Student</span>
        </button>
      </div>

      {/* Empty States */}
      {classes.length === 0 ? (
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-8 text-center max-w-md mx-auto shadow-xs">
          <p className="text-sm text-[#718096] mb-4">
            Create an academic class before enrolling students.
          </p>
          <button
            type="button"
            onClick={onGoToClasses}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-sm font-bold cursor-pointer shadow-xs"
          >
            Go to Classes
          </button>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-8 text-center max-w-md mx-auto shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center mx-auto mb-3">
            <Users className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-[#0C2854] mb-1">
            {students.length === 0 ? 'No students enrolled yet' : 'No matching students found'}
          </p>
          <p className="text-xs text-[#718096] mb-4">
            {students.length === 0
              ? 'Add students with their roll numbers to start tracking attendance.'
              : 'Try adjusting your search query or class filter.'}
          </p>
          {students.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Enroll First Student</span>
            </button>
          )}
        </div>
      ) : (
        /* EXACT PRESERVED STUDENT LIST SCREEN: White background, light-blue borders, dark navy names, muted text, blue icons */
        <div className="bg-white border border-[#DCE8F5] rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-[#DCE8F5] flex items-center justify-between bg-[#F7FAFE]">
            <span className="text-xs font-semibold text-[#718096] tabular-nums">
              Showing {filteredStudents.length} of {students.length} students
            </span>
            <span className="text-xs text-[#0875DF] font-semibold">
              Tap student row to open Student Profile
            </span>
          </div>

          <div className="divide-y divide-slate-100" role="list">
            {filteredStudents.map((stu) => {
              const cls = classMap.get(stu.classId);
              const sec = stu.sectionId ? sectionMap.get(stu.sectionId) : null;
              const stats = studentStatsMap.get(stu.id);
              const pct = stats && stats.total > 0 ? `${stats.percentage}%` : '—';

              return (
                <div
                  key={stu.id}
                  role="listitem"
                  onClick={() => setViewingProfileStudent(stu)}
                  className="p-4 sm:px-5 flex items-center justify-between gap-3.5 hover:bg-[#E7F1FC]/40 transition-colors cursor-pointer group"
                >
                  {/* LEFT: Profile Icon + Student Name & Roll Number */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#E7F1FC] border border-[#0875DF]/20 text-[#0875DF] flex items-center justify-center shrink-0 group-hover:bg-[#0875DF] group-hover:text-white transition-colors">
                      <UserCircle2 className="w-6 h-6" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#0C2854] truncate group-hover:text-[#0875DF] transition-colors">
                          {stu.name}
                        </h4>
                        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-[#F7FAFE] border border-[#DCE8F5] font-bold text-[#0875DF] shrink-0">
                          {stu.rollNumber}
                        </span>
                      </div>
                      <p className="text-xs text-[#718096] mt-0.5 truncate">
                        {cls?.name || 'Class'} {sec ? `• ${sec.name}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* RIGHT: Attendance Percentage + Edit/Delete + Navigation Arrow */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase">
                        Attendance
                      </span>
                      <span
                        className={`font-mono text-xs sm:text-sm font-bold tabular-nums ${
                          stats && stats.percentage >= 75
                            ? 'text-[#20B45A]'
                            : stats && stats.percentage >= 60
                              ? 'text-[#F4B942]'
                              : 'text-slate-600'
                        }`}
                      >
                        {pct}
                      </span>
                    </div>

                    {confirmDeleteId === stu.id ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs text-slate-700 font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(stu.id, e)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F04458] text-xs font-semibold text-white cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => openEditModal(stu, e)}
                          aria-label={`Edit ${stu.name}`}
                          className="w-8 h-8 rounded-lg text-slate-400 hover:text-[#0875DF] hover:bg-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(stu.id);
                          }}
                          aria-label={`Delete ${stu.name}`}
                          className="w-8 h-8 rounded-lg text-slate-400 hover:text-[#F04458] hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="w-8 h-8 rounded-lg text-[#0875DF] flex items-center justify-center">
                          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-modal-title"
        >
          <div className="w-full max-w-md bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
                  Student Roster
                </span>
                <h3 id="student-modal-title" className="font-display text-lg font-bold text-[#0C2854]">
                  {editingStudent ? 'Edit Student Details' : 'Enroll New Student'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="min-w-[36px] min-h-[36px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="stu-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Student Full Name *
                </label>
                <input
                  id="stu-name"
                  type="text"
                  required
                  maxLength={LIMITS.studentName}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Aarav Sharma"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                />
              </div>

              <div>
                <label htmlFor="stu-roll" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Roll Number *
                </label>
                <input
                  id="stu-roll"
                  type="text"
                  required
                  maxLength={LIMITS.rollNumber}
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g., CS-01"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-mono text-slate-900 font-bold"
                />
              </div>

              <div>
                <label htmlFor="stu-class" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Class *
                </label>
                <select
                  id="stu-class"
                  required
                  value={modalClassId}
                  onChange={(e) => {
                    setClassId(e.target.value);
                    setSectionId('');
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-medium text-slate-800"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="stu-section" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Section (Optional)
                </label>
                <select
                  id="stu-section"
                  value={sectionId}
                  onChange={(e) => setSectionId(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-medium text-slate-800"
                >
                  <option value="">No specific section</option>
                  {availableSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] disabled:opacity-60 text-sm font-bold text-white cursor-pointer shadow-xs"
                >
                  {saving ? 'Saving...' : editingStudent ? 'Save Changes' : 'Enroll Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Student Profile Modal */}
      {viewingProfileStudent && (
        <StudentProfileModal
          isOpen={viewingProfileStudent !== null}
          onClose={() => setViewingProfileStudent(null)}
          student={viewingProfileStudent}
          courseClass={classMap.get(viewingProfileStudent.classId)}
          section={viewingProfileStudent.sectionId ? sectionMap.get(viewingProfileStudent.sectionId) : undefined}
          records={records}
          behaviors={behaviors}
          onAddBehavior={onAddBehavior}
          currentUserName={currentUserName}
        />
      )}
    </div>
  );
}
