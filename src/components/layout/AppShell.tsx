import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarClock,
  Car,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShieldAlert,
  Truck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { getAllowedPagesForRole, getDefaultPageForRole } from '../../utils/businessRules';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  Admin: [
    { id: 'admin-drivers', label: 'Drivers', icon: <Users className="w-4 h-4" /> },
    { id: 'admin-vehicles', label: 'Vehicles', icon: <Car className="w-4 h-4" /> },
    { id: 'admin-users', label: 'Users & Roles', icon: <UserCog className="w-4 h-4" /> },
    { id: 'admin-locations', label: 'Locations & Data', icon: <MapPin className="w-4 h-4" /> },
    { id: 'schedule-timeline', label: 'Daily Timeline', icon: <CalendarClock className="w-4 h-4" /> },
  ],
  Dispatcher: [
    { id: 'dispatch-dashboard', label: 'Dispatch Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'dispatch-trips', label: 'Trips & Assignment', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'schedule-timeline', label: 'Driver Timeline', icon: <CalendarClock className="w-4 h-4" /> },
  ],
  'Fleet Manager': [
    { id: 'fleet-reports', label: 'Fleet Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'fleet-trips', label: 'Trip Audit Log', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'schedule-timeline', label: 'Driver Timeline', icon: <CalendarClock className="w-4 h-4" /> },
  ],
  Driver: [
    { id: 'driver-dashboard', label: 'My Assigned Trips', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'driver-history', label: 'Trip History', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'schedule-timeline', label: 'Daily Schedule', icon: <CalendarClock className="w-4 h-4" /> },
  ],
};

const PAGE_TITLES: Record<string, string> = {
  'admin-drivers': 'Driver Directory & Licenses',
  'admin-vehicles': 'Fleet Vehicle Registry',
  'admin-users': 'User Accounts & Roles',
  'admin-locations': 'Locations & Demo Controls',
  'dispatch-dashboard': 'Dispatch Operations Overview',
  'dispatch-trips': 'Trip Requests & Driver Assignment',
  'fleet-reports': 'Fleet Utilization & Analytics',
  'fleet-trips': 'Fleet Trip Log & Export',
  'driver-dashboard': 'Driver Workspace',
  'driver-history': 'Completed & Past Trips',
  'schedule-timeline': 'Daily Driver Timeline',
};

interface AppShellProps {
  children: React.ReactNode;
}

/**
 * Responsive application shell with role-filtered sidebar, top bar, notifications bell, and Access Denied guard.
 */
export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    currentUser,
    activePage,
    setActivePage,
    logout,
    dataset,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  if (!currentUser) return null;

  const navItems = ROLE_NAV_ITEMS[currentUser.role] || [];
  const allowedPages = getAllowedPagesForRole(currentUser.role);
  const isAuthorized = allowedPages.includes(activePage);

  // Filter notifications relevant to the logged-in Driver or Dispatcher
  const relevantNotifications = useMemo(() => {
    if (currentUser.role === 'Dispatcher') {
      return dataset.notifications.filter((n) => n.recipientRole === 'Dispatcher');
    }
    if (currentUser.role === 'Driver' && currentUser.driverId) {
      return dataset.notifications.filter(
        (n) => n.recipientRole === 'Driver' && n.recipientDriverId === currentUser.driverId
      );
    }
    return [];
  }, [currentUser, dataset.notifications]);

  const unreadCount = relevantNotifications.filter((n) => !n.read).length;
  const showBell = currentUser.role === 'Dispatcher' || currentUser.role === 'Driver';

  const handleSelectNav = (pageId: string) => {
    setActivePage(pageId);
    setMobileMenuOpen(false);
  };

  const handleNotificationClick = (notifId: string) => {
    markNotificationRead(notifId);
    setNotifOpen(false);
    if (currentUser.role === 'Dispatcher') {
      setActivePage('dispatch-trips');
    } else if (currentUser.role === 'Driver') {
      setActivePage('driver-dashboard');
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100">
      <div className="relative overflow-hidden border-b border-slate-800">
        <img
          src="/src/assets/images/fleet_dispatch_backdrop_1795443909837.jpg"
          alt="Urban transport interchange network"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/80 to-slate-900/75 pointer-events-none" />
        <div className="relative px-5 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-xs">
              <Truck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold tracking-tight text-white block truncate">
                FleetDispatch
              </span>
              <span className="text-xs text-slate-300 block truncate">{currentUser.role} Portal</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white p-1"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/90 bg-slate-950/90">
        <div className="text-xs text-slate-400">
          <p className="font-medium text-slate-200 truncate">{currentUser.fullName}</p>
          <p className="truncate mt-0.5">@{currentUser.username} · {currentUser.role}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-dispatch-canvas flex">
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {isAuthorized ? PAGE_TITLES[activePage] || 'Workspace' : 'Access Denied'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Notification Bell for Driver & Dispatcher */}
            {showBell && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setNotifOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
                      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900">
                          Notifications ({unreadCount} unread)
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="text-xs font-medium text-sky-700 hover:text-sky-900 cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {relevantNotifications.length === 0 ? (
                          <div className="p-6 text-center text-sm text-slate-500">
                            No notifications yet.
                          </div>
                        ) : (
                          relevantNotifications.slice(0, 12).map((notif) => (
                            <button
                              key={notif.id}
                              type="button"
                              onClick={() => handleNotificationClick(notif.id)}
                              className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                                !notif.read ? 'bg-sky-50/50' : 'bg-white'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={`text-xs leading-relaxed ${
                                    !notif.read
                                      ? 'font-semibold text-slate-900'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {notif.message}
                                </p>
                                {!notif.read && (
                                  <span className="text-[11px] font-medium text-sky-700 shrink-0">
                                    New
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                                {new Date(notif.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="hidden sm:flex flex-col items-end text-right">
              <span className="text-sm font-medium text-slate-900 leading-tight">
                {currentUser.fullName}
              </span>
              <span className="text-xs text-slate-500 leading-tight">{currentUser.role}</span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Main content area */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {isAuthorized ? (
            children
          ) : (
            <div className="max-w-lg mx-auto mt-12 bg-white border border-slate-200 rounded-xl p-8 text-center">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Access denied</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Your current role (<strong>{currentUser.role}</strong>) does not have permission to view{' '}
                <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                  {activePage}
                </code>
                .
              </p>
              <button
                type="button"
                onClick={() => setActivePage(getDefaultPageForRole(currentUser.role))}
                className="mt-6 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Return to {currentUser.role} Home
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
