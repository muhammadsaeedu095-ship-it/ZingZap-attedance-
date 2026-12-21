import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  FolderOpen,
  Pencil,
  Plus,
  Trash2,
  Users,
  Check,
  X,
  CheckSquare,
} from 'lucide-react';
import type {
  AttendanceRecord,
  ClassSection,
  CourseClass,
  Student,
} from '../types/attendance';
import {
  createCourseClass,
  createSection,
  deleteCourseClassCascade,
  deleteSectionCascade,
  LIMITS,
  updateCourseClass,
  updateSection,
} from '../lib/attendanceService';
import { getClassColor } from '../lib/attendanceLogic';

interface ClassesViewProps {
  uid: string;
  classes: CourseClass[];
  sections: ClassSection[];
  students: Student[];
  records: AttendanceRecord[];
  showAddClassModal: boolean;
  onCloseAddClassModal: () => void;
  onOpenAddClassModal: () => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
  onStartAttendanceForClass: (classId: string, sectionId?: string) => void;
  onViewSectionStudents?: (classId: string, sectionId?: string) => void;
}

export function ClassesView({
  uid,
  classes,
  sections,
  students,
  records,
  showAddClassModal,
  onCloseAddClassModal,
  onOpenAddClassModal,
  onNotify,
  onStartAttendanceForClass,
  onViewSectionStudents,
}: ClassesViewProps) {
  // Navigation: null = Class list; string = classId (Section Selection screen)
  const [activeClassId, setActiveClassId] = useState<string | null>(null);

  // Class modal & editing
  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [savingClass, setSavingClass] = useState(false);
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);

  // Section modal & editing
  const [newSectionName, setNewSectionName] = useState('');
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [savingSection, setSavingSection] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionName, setEditingSectionName] = useState('');
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);

  const currentClass = useMemo(() => {
    if (!activeClassId) return null;
    return classes.find((c) => c.id === activeClassId) ?? null;
  }, [classes, activeClassId]);

  const currentSections = useMemo(() => {
    if (!activeClassId) return [];
    return sections.filter((s) => s.classId === activeClassId);
  }, [sections, activeClassId]);

  function openEditClass(cls: CourseClass, e: React.MouseEvent) {
    e.stopPropagation();
    setEditingClassId(cls.id);
    setClassName(cls.name);
    setClassCode(cls.code || '');
  }

  function closeClassForm() {
    setEditingClassId(null);
    setClassName('');
    setClassCode('');
    onCloseAddClassModal();
  }

  async function handleSaveClass(e: React.FormEvent) {
    e.preventDefault();
    if (!className.trim()) {
      onNotify('Please enter a class name.', 'error');
      return;
    }

    setSavingClass(true);
    try {
      if (editingClassId) {
        await updateCourseClass(editingClassId, className, classCode);
        onNotify('Class updated.');
      } else {
        const newId = await createCourseClass(uid, className, classCode);
        onNotify('Class created.');
        if (newId) {
          // Open newly created class
          setActiveClassId(newId);
        }
      }
      closeClassForm();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save class.', 'error');
    } finally {
      setSavingClass(false);
    }
  }

  async function handleDeleteClass(classId: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await deleteCourseClassCascade(classId, sections, students, records);
      if (activeClassId === classId) {
        setActiveClassId(null);
      }
      setConfirmDeleteClassId(null);
      onNotify('Class and associated records removed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete class.', 'error');
    }
  }

  async function handleAddSectionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeClassId || !newSectionName.trim()) {
      onNotify('Please enter a section name.', 'error');
      return;
    }

    setSavingSection(true);
    try {
      await createSection(uid, activeClassId, newSectionName);
      setNewSectionName('');
      setShowAddSectionModal(false);
      onNotify('Section added.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to add section.', 'error');
    } finally {
      setSavingSection(false);
    }
  }

  async function handleSaveSectionEdit(sectionId: string) {
    if (!editingSectionName.trim()) {
      onNotify('Section name cannot be empty.', 'error');
      return;
    }
    try {
      await updateSection(sectionId, editingSectionName);
      setEditingSectionId(null);
      setEditingSectionName('');
      onNotify('Section updated.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update section.', 'error');
    }
  }

  async function handleDeleteSection(sectionId: string) {
    try {
      await deleteSectionCascade(sectionId, students);
      setConfirmDeleteSectionId(null);
      onNotify('Section removed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete section.', 'error');
    }
  }

  const isClassModalOpen = showAddClassModal || editingClassId !== null;

  // -------------------------------------------------------------
  // VIEW 2: SECTION SELECTION SCREEN (When a class is tapped)
  // -------------------------------------------------------------
  if (currentClass) {
    const classTotalStudents = students.filter((s) => s.classId === currentClass.id).length;

    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Top Navigation & Class Info Header */}
        <div className="bg-white border border-[#DCE8F5] rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveClassId(null)}
              className="w-10 h-10 rounded-2xl bg-[#E7F1FC] hover:bg-[#D0E5FA] text-[#0875DF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Back to Classes"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
                  Sections
                </span>
                {currentClass.code && (
                  <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-[#E7F1FC] text-[#0875DF] font-semibold">
                    {currentClass.code}
                  </span>
                )}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0C2854]">
                {currentClass.name}
              </h2>
              <p className="text-xs text-[#718096] mt-0.5 tabular-nums">
                {currentSections.length} {currentSections.length === 1 ? 'Section' : 'Sections'} •{' '}
                {classTotalStudents} Enrolled Students
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onStartAttendanceForClass(currentClass.id)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-all shadow-sm cursor-pointer whitespace-nowrap"
            >
              <CheckSquare className="w-4 h-4" />
              <span>Take Attendance</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddSectionModal(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#E7F1FC] hover:bg-[#D0E5FA] text-[#0875DF] border border-[#0875DF]/30 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Section</span>
            </button>
          </div>
        </div>

        {/* Section Cards List */}
        {currentSections.length === 0 ? (
          <div className="bg-white border border-[#DCE8F5] rounded-3xl p-8 sm:p-12 text-center max-w-lg mx-auto shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#E7F1FC] border border-[#0875DF]/30 flex items-center justify-center text-[#0875DF] mx-auto">
              <FolderOpen className="w-7 h-7" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0C2854]">
              No Sections Created Yet
            </h3>
            <p className="text-sm text-[#718096]">
              Add sections like &ldquo;Jinnah&rdquo;, &ldquo;Iqbal&rdquo;, &ldquo;Section A&rdquo;, or &ldquo;Section B&rdquo; to divide your student roster.
            </p>
            <button
              type="button"
              onClick={() => setShowAddSectionModal(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Section</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {currentSections.map((sec, idx) => {
              const secStudents = students.filter(
                (s) => s.classId === currentClass.id && s.sectionId === sec.id,
              );

              return (
                <div
                  key={sec.id}
                  className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[#0875DF]/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  {editingSectionId === sec.id ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editingSectionName}
                        onChange={(e) => setEditingSectionName(e.target.value)}
                        maxLength={LIMITS.sectionName}
                        className="flex-1 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-[#0875DF] focus:outline-none text-sm font-bold text-[#0C2854]"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveSectionEdit(sec.id)}
                        className="min-w-[40px] min-h-[40px] rounded-xl bg-[#20B45A] hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer"
                        aria-label="Save section name"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSectionId(null)}
                        className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                        aria-label="Cancel edit"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-sm font-extrabold text-[#0C2854] shrink-0"
                        style={{ backgroundColor: getClassColor(idx) }}
                      >
                        {sec.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-display text-base font-bold text-[#0C2854] truncate">
                          {sec.name}
                        </h4>
                        <p className="text-xs text-[#718096] mt-0.5 tabular-nums">
                          {secStudents.length} {secStudents.length === 1 ? 'Student' : 'Students'} Enrolled
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartAttendanceForClass(currentClass.id, sec.id)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>Take Roll</span>
                    </button>

                    {onViewSectionStudents && (
                      <button
                        type="button"
                        onClick={() => onViewSectionStudents(currentClass.id, sec.id)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#E7F1FC] hover:bg-[#D0E5FA] text-[#0875DF] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Students</span>
                      </button>
                    )}

                    {confirmDeleteSectionId === sec.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs text-slate-700 font-medium"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSection(sec.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F04458] text-white text-xs font-bold"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSectionId(sec.id);
                            setEditingSectionName(sec.name);
                          }}
                          aria-label={`Edit ${sec.name}`}
                          className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-[#0875DF] hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(sec.id)}
                          aria-label={`Delete ${sec.name}`}
                          className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-[#F04458] hover:bg-red-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Add Section Modal */}
        {showAddSectionModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-md bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
                    {currentClass.name}
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#0C2854]">Add New Section</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddSectionModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddSectionSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Section Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    placeholder="e.g., Jinnah, Iqbal, Section A, Morning Batch"
                    maxLength={LIMITS.sectionName}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddSectionModal(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingSection}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-xs font-bold shadow-xs"
                  >
                    {savingSection ? 'Adding...' : 'Add Section'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 1: FULL VERTICAL SCROLLING CLASS SELECTION SCREEN (Exact spec 7)
  // -------------------------------------------------------------
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0C2854]">
            Select Class
          </h2>
          <p className="text-xs sm:text-sm text-[#718096] mt-0.5">
            Tap any class card to open its sections and student attendance registers
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddClassModal}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] active:scale-[0.99] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-all shadow-sm cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Class</span>
        </button>
      </div>

      {classes.length === 0 ? (
        <div className="bg-white border border-[#DCE8F5] rounded-3xl p-8 sm:p-12 text-center max-w-lg mx-auto shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F1FC] border border-[#0875DF]/30 flex items-center justify-center text-[#0875DF] mx-auto">
            <FolderOpen className="w-7 h-7" />
          </div>
          <h3 className="font-display text-xl font-bold text-[#0C2854]">
            No Classes Registered
          </h3>
          <p className="text-sm text-[#718096] max-w-md mx-auto">
            Add your institutional academic classes or courses. Each class can be divided into sections with student roll numbers.
          </p>
          <button
            type="button"
            onClick={onOpenAddClassModal}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] text-white text-sm font-bold inline-flex items-center gap-2 transition-all shadow-sm cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Class</span>
          </button>
        </div>
      ) : (
        /* FULL VERTICAL SCROLLING LIST OF SEPARATE, FULL-WIDTH HORIZONTAL CARDS */
        <div
          className="space-y-3.5 pb-8"
          role="list"
          aria-label="Registered Academic Classes"
        >
          {classes.map((cls, idx) => {
            const classNumber = idx + 1;
            const pastelBg = getClassColor(idx);
            const classStudents = students.filter((s) => s.classId === cls.id);
            const classSections = sections.filter((s) => s.classId === cls.id);

            return (
              <div
                key={cls.id}
                role="listitem"
                onClick={() => setActiveClassId(cls.id)}
                className="w-full bg-white border border-[#DCE8F5] hover:border-[#0875DF]/50 hover:shadow-md transition-all duration-200 cursor-pointer p-4 sm:p-5 flex items-center justify-between gap-4 group"
                style={{ borderRadius: '14px' }}
              >
                {/* LEFT SIDE: Large rounded square with class number and alternating pastel background */}
                <div
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-lg sm:text-xl font-extrabold font-mono text-[#0C2854] shrink-0 border border-black/5 group-hover:scale-105 transition-transform"
                  style={{ backgroundColor: pastelBg }}
                >
                  {classNumber}
                </div>

                {/* CENTER: Class Name and Number of Students */}
                <div className="flex-1 min-w-0 pl-1 sm:pl-3">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0C2854] truncate group-hover:text-[#0875DF] transition-colors">
                      {cls.name}
                    </h3>
                    {cls.code && (
                      <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-[#E7F1FC] text-[#0875DF] font-semibold shrink-0">
                        {cls.code}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#718096] mt-0.5 tabular-nums">
                    {classStudents.length} {classStudents.length === 1 ? 'Student' : 'Students'}
                    {classSections.length > 0 && (
                      <span className="text-slate-400">
                        {' '}
                        • {classSections.length} {classSections.length === 1 ? 'Section' : 'Sections'}
                      </span>
                    )}
                  </p>
                </div>

                {/* RIGHT SIDE: Small blue navigation arrow + Quick Management */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="hidden sm:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={(e) => openEditClass(cls, e)}
                      aria-label={`Edit ${cls.name}`}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-[#0875DF] hover:bg-[#E7F1FC] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteClassId(confirmDeleteClassId === cls.id ? null : cls.id);
                      }}
                      aria-label={`Delete ${cls.name}`}
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-[#F04458] hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="w-9 h-9 rounded-xl bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center group-hover:bg-[#0875DF] group-hover:text-white transition-colors">
                    <ChevronRight className="w-5 h-5" />
                  </div>
                </div>

                {/* Confirm Delete Banner */}
                {confirmDeleteClassId === cls.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute inset-0 bg-white/95 backdrop-blur-xs rounded-2xl px-6 flex items-center justify-between z-10 border border-[#F04458]"
                  >
                    <span className="text-xs font-bold text-[#F04458]">
                      Delete this class along with its sections &amp; records?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteClassId(null)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteClass(cls.id, e)}
                        className="px-3 py-1.5 rounded-lg bg-[#F04458] text-white text-xs font-bold"
                      >
                        Confirm Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Class Modal */}
      {isClassModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="class-modal-title"
        >
          <div className="w-full max-w-md bg-white border border-[#DCE8F5] rounded-3xl p-6 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0875DF]">
                  Academic Structure
                </span>
                <h3 id="class-modal-title" className="font-display text-lg font-bold text-[#0C2854]">
                  {editingClassId ? 'Edit Class' : 'Add New Class'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeClassForm}
                aria-label="Close modal"
                className="min-w-[36px] min-h-[36px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveClass} className="space-y-4">
              <div>
                <label htmlFor="class-name-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Class Name *
                </label>
                <input
                  id="class-name-input"
                  type="text"
                  required
                  maxLength={LIMITS.className}
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g., Class 1, Class 9, or B.S. Computer Science"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm text-slate-900 font-medium"
                />
              </div>

              <div>
                <label htmlFor="class-code-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Class Code (Optional)
                </label>
                <input
                  id="class-code-input"
                  type="text"
                  maxLength={LIMITS.classCode}
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value)}
                  placeholder="e.g., CS-201 or C-01"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 focus:border-[#0875DF] focus:ring-2 focus:ring-[#0875DF]/20 focus:outline-none text-sm font-mono text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeClassForm}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingClass}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0875DF] hover:bg-[#1455A5] disabled:opacity-60 text-sm font-bold text-white cursor-pointer shadow-xs"
                >
                  {savingClass ? 'Saving...' : editingClassId ? 'Save Changes' : 'Create Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
