import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  CheckCheck,
  CheckSquare,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { Institution, PrincipalNotification, ScreenId, TeacherProfile } from '../types/attendance';

interface AppShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  profile: TeacherProfile;
  institution: Institution | null;
  onSignOut: () => void;
  headerTitle: string;
  notifications?: PrincipalNotification[];
  onMarkNotificationRead?: (id: string) => void;
  onDismissNotification?: (id: string) => void;
  onClearAllNotifications?: () => void;
  primaryAction?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  children: React.ReactNode;
}

export function AppShell({
  activeScreen,
  onNavigate,
  profile,
  institution,
  onSignOut,
  headerTitle,
  notifications = [],
  onMarkNotificationRead,
  onDismissNotification,
  onClearAllNotifications,
  primaryAction,
  children,
}: AppShellProps) {
  const [showNotificationDrawer, setShowNotificationDrawer] = useState(false);
  const isPrincipal = profile.role === 'principal';
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: Array<{
    id: ScreenId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'Home', shortLabel: 'Home', icon: LayoutDashboard },
    { id: 'classes', label: 'Classes & Sections', shortLabel: 'Classes', icon: BookOpen },
    { id: 'attendance', label: 'Take Attendance', shortLabel: 'Roll Call', icon: CheckSquare },
    { id: 'reports', label: 'Reports', shortLabel: 'Reports', icon: BarChart3 },
    ...(isPrincipal
      ? [
          {
            id: 'locker' as ScreenId,
            label: 'Principal Locker',
            shortLabel: 'Locker',
            icon: ShieldCheck,
          },
        ]
      : []),
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAFE] text-[#334155] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#DCE8F5] z-30 shadow-xs">
        {/* App Logo & Institution Badge */}
        <div className="p-5 border-b border-[#DCE8F5]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0C2854] flex items-center justify-center text-white shadow-sm shrink-0">
              <div className="relative">
                <BookOpen className="w-5 h-5 text-white" />
                <GraduationCap className="w-3.5 h-3.5 text-[#FFD45A] absolute -top-1.5 -right-1.5" />
              </div>
            </div>
            <div className="min-w-0">
              <span className="font-display text-lg font-extrabold tracking-tight text-[#0C2854] block leading-none">
                ClassWise
              </span>
              <span className="text-[10px] font-semibold tracking-wider text-[#0875DF] block mt-1 truncate">
                Better Attendance. Brighter Future.
              </span>
            </div>
          </div>

          {/* Registered Institution Name */}
          <div className="mt-4 p-2.5 rounded-xl bg-[#F7FAFE] border border-[#DCE8F5]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#718096] block">
              Registered Institution
            </span>
            <p className="text-xs font-bold text-[#0C2854] truncate mt-0.5">
              {institution?.name || 'Apex Model College'}
            </p>
            <div className="flex items-center justify-between mt-1 pt-1 border-t border-[#DCE8F5] text-[10px]">
              <span className="font-mono text-[#0875DF] font-bold">
                {institution?.code || 'CW-4821'}
              </span>
              <span className="text-slate-500 font-semibold">{profile.role === 'principal' ? 'Principal' : 'Faculty'}</span>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E7F1FC] text-[#0875DF] border border-[#0875DF]/30 shadow-2xs font-bold'
                    : 'text-[#718096] hover:text-[#0C2854] hover:bg-[#E7F1FC]/60 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0875DF]' : 'text-[#718096]'}`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Card & Sign Out */}
        <div className="p-4 border-t border-[#DCE8F5] bg-slate-50/50">
          <div className="flex items-center gap-3 p-2 rounded-xl mb-2">
            <div className="w-9 h-9 rounded-full bg-[#E7F1FC] border border-[#0875DF]/30 text-[#0875DF] flex items-center justify-center text-xs font-bold shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#0C2854] truncate">{profile.displayName}</p>
              <p className="text-[11px] text-[#718096] truncate">
                {profile.role === 'principal' ? 'Principal Vault Active' : 'Faculty Member'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold text-[#718096] hover:text-[#F04458] hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Deep Royal Blue Header Bar (#1455A5) with Registered Institution Name */}
        <header
          className="sticky top-0 z-20 h-16 px-4 lg:px-8 flex items-center justify-between gap-4 shadow-sm"
          style={{ backgroundColor: '#1455A5' }}
        >
          {/* Institution Registered Name at Top */}
          <div className="flex items-center gap-3 min-w-0 text-white">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-white text-[#0C2854] flex items-center justify-center font-display font-bold text-sm shrink-0 shadow-xs">
              CW
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFD45A] block leading-none">
                {institution?.name || 'ClassWise Institutional Register'}
              </span>
              <h1 className="font-display text-base lg:text-lg font-bold text-white truncate mt-0.5">
                {headerTitle}
              </h1>
            </div>
          </div>

          {/* Action Buttons, Notification Bell & Institution Code */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {institution?.code && (
              <span className="hidden sm:inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-white/10 text-white border border-white/20">
                {institution.code}
              </span>
            )}

            {/* Notification Bell Button & Dropdown Drawer */}
            <div className="relative">
              <button
                type="button"
                id="header-notification-bell"
                onClick={() => setShowNotificationDrawer((prev) => !prev)}
                title="View Institutional Notifications & Alerts"
                className="relative w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/20"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span
                    id="header-notification-badge"
                    className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#F04458] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#1455A5] tabular-nums"
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {showNotificationDrawer && (
                <>
                  {/* Backdrop for closing dropdown */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowNotificationDrawer(false)}
                  />

                  <div className="absolute right-0 top-12 mt-2 w-80 sm:w-96 max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-[#DCE8F5] z-50 flex flex-col overflow-hidden text-slate-800 animate-in fade-in zoom-in-95 duration-150">
                    {/* Header */}
                    <div className="p-3.5 sm:p-4 bg-[#F7FAFE] border-b border-[#DCE8F5] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-[#0875DF]" />
                        <h3 className="font-display text-sm font-bold text-[#0C2854]">
                          Notifications &amp; Alerts
                        </h3>
                        {unreadCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#FFF0F1] text-[#F04458] text-[10px] font-bold border border-[#F04458]/30">
                            {unreadCount} unread
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-[#E9F8EF] text-[#20B45A] text-[10px] font-bold">
                            All read
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowNotificationDrawer(false)}
                        className="w-7 h-7 rounded-lg hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quick Action Tools */}
                    {notifications.length > 0 && (
                      <div className="px-3.5 py-2 bg-slate-50/80 border-b border-[#DCE8F5] flex items-center justify-between text-xs">
                        {unreadCount > 0 && onClearAllNotifications ? (
                          <button
                            type="button"
                            onClick={() => {
                              notifications.forEach((n) => {
                                if (!n.read && onMarkNotificationRead) {
                                  onMarkNotificationRead(n.id);
                                }
                              });
                            }}
                            className="text-[11px] font-semibold text-[#0875DF] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Mark all as read</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Up to date</span>
                        )}

                        {onClearAllNotifications && (
                          <button
                            type="button"
                            onClick={onClearAllNotifications}
                            className="text-[11px] font-semibold text-slate-500 hover:text-[#F04458] flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Clear all</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Notifications Scroll List */}
                    <div className="flex-1 overflow-y-auto divide-y divide-[#DCE8F5] max-h-96">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center space-y-2">
                          <CheckCircle2 className="w-8 h-8 text-[#20B45A] mx-auto opacity-70" />
                          <p className="text-xs font-bold text-[#0C2854]">
                            No notifications right now
                          </p>
                          <p className="text-[11px] text-[#718096]">
                            Attendance submissions, overdue alerts, and student behavior remarks will appear here.
                          </p>
                        </div>
                      ) : (
                        notifications.map((notif) => {
                          const isUnread = !notif.read;
                          return (
                            <div
                              key={notif.id}
                              className={`p-3.5 transition-colors relative flex gap-3 text-left ${
                                isUnread ? 'bg-[#E7F1FC]/50 hover:bg-[#E7F1FC]' : 'bg-white hover:bg-slate-50'
                              }`}
                            >
                              {/* Type Icon */}
                              <div className="shrink-0 mt-0.5">
                                {notif.type === 'attendance_submitted' && (
                                  <div className="w-7 h-7 rounded-lg bg-[#E9F8EF] text-[#20B45A] flex items-center justify-center">
                                    <CheckCircle2 className="w-4 h-4" />
                                  </div>
                                )}
                                {notif.type === 'attendance_pending_alert' && (
                                  <div className="w-7 h-7 rounded-lg bg-[#FFF0F1] text-[#F04458] flex items-center justify-center">
                                    <AlertTriangle className="w-4 h-4" />
                                  </div>
                                )}
                                {notif.type === 'student_behavior' && (
                                  <div className="w-7 h-7 rounded-lg bg-[#E7F1FC] text-[#0875DF] flex items-center justify-center">
                                    <Award className="w-4 h-4" />
                                  </div>
                                )}
                              </div>

                              {/* Details */}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="text-xs font-bold text-[#0C2854] leading-snug">
                                    {notif.title}
                                  </h4>
                                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                                    {notif.timestamp}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                                  {notif.message}
                                </p>

                                {/* Action Buttons on Item: Mark Read (decreases count) and Dismiss */}
                                <div className="flex items-center gap-2 mt-2 pt-1">
                                  {isUnread && onMarkNotificationRead && (
                                    <button
                                      type="button"
                                      onClick={() => onMarkNotificationRead(notif.id)}
                                      className="text-[11px] font-bold text-[#0875DF] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Mark Read</span>
                                    </button>
                                  )}
                                  {onDismissNotification && (
                                    <button
                                      type="button"
                                      onClick={() => onDismissNotification(notif.id)}
                                      className="text-[11px] font-semibold text-slate-400 hover:text-[#F04458] inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                      <span>Dismiss</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Locker shortcut for Principal */}
                    {isPrincipal && (
                      <div className="p-2.5 bg-slate-50 border-t border-[#DCE8F5] text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setShowNotificationDrawer(false);
                            onNavigate('locker');
                          }}
                          className="w-full py-1.5 px-3 rounded-lg bg-[#0C2854] hover:bg-[#1455A5] text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          Open Principal Locker for Full Audit
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {primaryAction && (
              <button
                type="button"
                onClick={primaryAction.onClick}
                className="min-h-[40px] px-3.5 lg:px-4 py-2 rounded-xl bg-white hover:bg-[#E7F1FC] text-[#0C2854] text-xs lg:text-sm font-bold inline-flex items-center gap-2 transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                {primaryAction.icon}
                <span>{primaryAction.label}</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Home, Classes, Reports, Principal Locker, Settings) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-[#DCE8F5] flex items-center justify-around px-1 shadow-lg"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`min-h-[48px] flex-1 flex flex-col items-center justify-center gap-1 rounded-lg transition-colors cursor-pointer ${
                isActive ? 'text-[#0875DF] font-bold' : 'text-[#718096] hover:text-[#0C2854]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] tracking-tight whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
