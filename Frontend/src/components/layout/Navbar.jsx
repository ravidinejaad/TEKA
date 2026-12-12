import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { notificationAPI } from '../../utils/api';
import { getInitials } from '../../utils/helpers';
import Button from '../ui/Button';
import {
  Sparkles,
  Bell,
  X,
  LogOut,
  ChevronDown,
} from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchUnreadCount();
    }
  }, [isAuthenticated]);

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationAPI.getUnreadCount();
      if (res?.data?.unread_count !== undefined) {
        setUnreadCount(res.data.unread_count);
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  const fetchNotifications = async () => {
    setLoadingNotifications(true);
    try {
      const res = await notificationAPI.getAll({ limit: 10 });
      if (res?.data) {
        setNotifications(Array.isArray(res.data) ? res.data : res.data.notifications || []);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleNotificationClick = async () => {
    setNotificationDropdownOpen(!notificationDropdownOpen);
    if (!notificationDropdownOpen && notifications.length === 0) {
      await fetchNotifications();
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isQuizPlayPage = location.pathname.startsWith('/quiz/play/');

  // If in quiz play mode, show minimal fixed navbar
  if (isQuizPlayPage) {
    return (
      <>
        <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-purple-100 shadow-sm h-16">
          <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 font-bold text-xl text-purple-700">
              <span className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black shadow-md shadow-purple-200">
                T
              </span>
              <span>TEKA</span>
            </Link>
            <div className="text-xs font-bold text-purple-800 bg-purple-100 px-3.5 py-1.5 rounded-full border border-purple-300 flex items-center gap-1.5 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-purple-700" />
              <span>Mode Ujian Berlangsung</span>
            </div>
          </div>
        </header>
        {/* Fixed Navbar Spacer */}
        <div className="h-16 shrink-0" aria-hidden="true" />
      </>
    );
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm transition-all">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-700 to-indigo-500 text-white flex items-center justify-center font-extrabold shadow-md shadow-purple-200 group-hover:scale-105 transition-transform">
              T
            </div>
            <span className="font-bold text-xl text-slate-900 tracking-tight flex items-center gap-1">
              TEKA
              <span className="text-purple-600 text-xs font-black px-1.5 py-0.5 rounded-md bg-purple-50 uppercase tracking-widest border border-purple-100">
                Quiz
              </span>
            </span>
          </Link>

          {/* Right section - Notifications & Logout */}
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                {/* Notification Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={handleNotificationClick}
                    className="relative p-2 rounded-xl bg-slate-100 text-slate-700 hover:text-purple-700 hover:bg-purple-50 border border-slate-200 transition-all focus:outline-none"
                    title="Notifikasi"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                    )}
                  </button>

                  {/* Notification Dropdown Panel */}
                  {notificationDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-96 rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-scale-in z-50">
                      {/* Header */}
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                        <h3 className="font-bold text-slate-900">Notifikasi</h3>
                        <button
                          type="button"
                          onClick={() => setNotificationDropdownOpen(false)}
                          className="p-1 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4 text-slate-600" />
                        </button>
                      </div>

                      {/* Content */}
                      <div className="max-h-96 overflow-y-auto">
                        {loadingNotifications ? (
                          <div className="px-4 py-8 text-center">
                            <div className="inline-block w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                          </div>
                        ) : notifications.length > 0 ? (
                          <div className="divide-y divide-slate-100">
                            {notifications.map((notif) => (
                              <div
                                key={notif.id_notifikasi}
                                className={`px-4 py-3 hover:bg-purple-50 transition-colors cursor-pointer ${
                                  !notif.terbaca ? 'bg-purple-50/50' : ''
                                }`}
                              >
                                <p className="font-semibold text-sm text-slate-900">{notif.judul}</p>
                                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{notif.pesan}</p>
                                <span className="text-[10px] text-slate-400 mt-2 block">
                                  {notif.created_at
                                    ? new Date(notif.created_at).toLocaleDateString('id-ID')
                                    : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="px-4 py-8 text-center text-slate-500">
                            <p className="text-sm">Belum ada notifikasi</p>
                          </div>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex gap-2">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors font-semibold text-sm"
                        >
                          <LogOut className="w-4 h-4" />
                          Keluar
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* User Initials Display (optional, hanya untuk referensi) */}
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
                  <div className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs">
                    {getInitials(user?.nama)}
                  </div>
                  <span className="text-xs font-semibold text-slate-700 max-w-[100px] truncate">
                    {user?.nama}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <Button variant="white" size="sm" onClick={() => navigate('/login')}>
                  Masuk
                </Button>
                <Button variant="primary" size="sm" onClick={() => navigate('/register')}>
                  Daftar
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>
      {/* Fixed Navbar Spacer */}
      <div className="h-16 shrink-0" aria-hidden="true" />
    </>
  );
}
