import React, { useState, useEffect } from 'react';
import { Outlet, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { notificationAPI } from '../../utils/api';
import Sidebar from './Sidebar';
import MobileBottomTabBar from './MobileBottomTabBar';
import Loader from '../ui/Loader';
import { Sheet, SheetContent, SheetTrigger } from '../ui/Sheet';

export default function DashboardShell() {
  const { user, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;
    notificationAPI
      .getUnreadCount()
      .then((res) => {
        const count =
          res?.data?.unread_count ??
          res?.data?.count ??
          res?.unread_count ??
          res?.count ??
          0;
        setUnreadCount(Number(count) || 0);
      })
      .catch(() => {});
  }, [isAuthenticated, location.pathname]);

  if (loading) {
    return <Loader fullScreen text="Memuat sesi akun..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const roleLabel =
    user?.role === 'admin'
      ? 'Admin'
      : user?.role === 'teacher'
      ? 'Pengajar'
      : 'Pelajar';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Fixed Desktop Sidebar (Full Height) */}
      <div className="hidden lg:block fixed top-0 left-0 bottom-0 w-64 z-30 overflow-y-auto">
        <Sidebar />
      </div>

      {/* Main Content Area (Offset with lg:pl-64 for fixed sidebar) */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Sticky Mobile Header Bar with Brand, Notifications & Animated Hamburger */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
          {/* Left: Brand Logo & Role (no link to landing page) */}
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="TEKA Logo"
              className="w-8 h-8 rounded-lg object-contain shrink-0"
            />
            <div className="leading-tight min-w-0">
              <span className="block text-sm font-extrabold text-slate-900 tracking-tight truncate">
                TEKA
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-purple-600">
                {roleLabel}
              </span>
            </div>
          </div>

          {/* Right: Notification Shortcut + Animated Hamburger Drawer */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Notifikasi"
              onClick={() => navigate('/notifications')}
              className="relative w-10 h-10 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 shadow-sm transition-colors cursor-pointer"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none shadow-sm">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label={mobileSidebarOpen ? 'Tutup menu' : 'Buka menu'}
                  aria-expanded={mobileSidebarOpen}
                  onClick={() => setMobileSidebarOpen((prev) => !prev)}
                  className={`relative flex h-10 w-10 flex-col items-center justify-center rounded-xl border transition-all duration-200 cursor-pointer ${
                    mobileSidebarOpen
                      ? 'border-purple-300 bg-purple-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-purple-300 hover:bg-slate-50 shadow-sm'
                  }`}
                >
                  <span className="sr-only">
                    {mobileSidebarOpen ? 'Tutup menu' : 'Buka menu'}
                  </span>
                  <span
                    className={`block h-0.5 w-5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      mobileSidebarOpen
                        ? 'translate-y-[6px] rotate-45 bg-purple-700'
                        : 'bg-slate-800'
                    }`}
                  />
                  <span
                    className={`my-[4px] block h-0.5 w-5 rounded-full transition-all duration-200 ease-out ${
                      mobileSidebarOpen
                        ? 'scale-x-0 opacity-0 bg-purple-700'
                        : 'scale-x-100 opacity-100 bg-slate-800'
                    }`}
                  />
                  <span
                    className={`block h-0.5 w-5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      mobileSidebarOpen
                        ? '-translate-y-[6px] -rotate-45 bg-purple-700'
                        : 'bg-slate-800'
                    }`}
                  />
                </button>
              </SheetTrigger>

              <SheetContent
                side="left"
                open={mobileSidebarOpen}
                className="flex w-[285px] sm:w-80 flex-col p-0 lg:hidden"
              >
                <div className="flex-1 overflow-y-auto">
                  <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 p-4 pb-28 sm:p-6 sm:pb-28 lg:p-8 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Liquid Glass Navigation */}
      <MobileBottomTabBar />
    </div>
  );
}
