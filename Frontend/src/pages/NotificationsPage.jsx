import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, Check, CheckCheck, Trash2, Info, CheckCircle, AlertTriangle, ArrowLeft, LogOut } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { notificationAPI } from '../utils/api';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { toast } from '../components/ui/Toast';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [filter, setFilter] = useState('all'); // all, unread, read

  const { data: notificationsData, loading, error, refetch } = useApi(
    () => notificationAPI.getAll(),
    []
  );

  const notifications = Array.isArray(notificationsData)
    ? notificationsData
    : Array.isArray(notificationsData?.data)
      ? notificationsData.data
      : [];

  const unreadCount = notifications.filter((n) => !n.terbaca).length;

  // Filter notifications
  const filteredNotifications = notifications.filter(notif => {
    if (filter === 'unread') return !notif.terbaca;
    if (filter === 'read') return notif.terbaca;
    return true;
  });

  const handleMarkAsRead = async (id) => {
    try {
      await notificationAPI.markAsRead(id);
      toast.success('Notifikasi ditandai sudah dibaca');
      refetch();
    } catch (error) {
      console.error('Mark as read error:', error);
      toast.error(error.message || 'Gagal menandai notifikasi');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      toast.success('Semua notifikasi ditandai sudah dibaca');
      refetch();
    } catch (error) {
      console.error('Mark all as read error:', error);
      toast.error(error.message || 'Gagal menandai semua notifikasi');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus notifikasi ini?')) {
      return;
    }

    try {
      await notificationAPI.delete(id);
      toast.success('Notifikasi berhasil dihapus');
      refetch();
    } catch (error) {
      console.error('Delete notification error:', error);
      toast.error(error.message || 'Gagal menghapus notifikasi');
    }
  };

  const getNotificationIcon = (tipe) => {
    switch (tipe) {
      case 'sukses':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'peringatan':
        return <AlertTriangle className="w-5 h-5 text-amber-600" />;
      default:
        return <Info className="w-5 h-5 text-blue-600" />;
    }
  };

  const getNotificationBg = (tipe, terbaca) => {
    if (terbaca) return 'bg-slate-50';
    switch (tipe) {
      case 'sukses':
        return 'bg-green-50 border-green-200';
      case 'peringatan':
        return 'bg-amber-50 border-amber-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Memuat notifikasi...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <div className="text-red-600 mb-4">Error: {error.message || 'Gagal memuat notifikasi'}</div>
        <Button onClick={refetch}>Coba Lagi</Button>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6 animate-fade-in">
      {/* Tombol Kembali */}
      <div className="mb-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Bell className="w-7 h-7 text-purple-600" />
            Notifikasi
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca` : 'Semua notifikasi sudah dibaca'}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            icon={CheckCheck}
            onClick={handleMarkAllAsRead}
          >
            Tandai Semua Dibaca
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 font-medium transition-colors border-b-2 ${
            filter === 'all'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Semua ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`px-4 py-2 font-medium transition-colors border-b-2 ${
            filter === 'unread'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Belum Dibaca ({unreadCount})
        </button>
        <button
          onClick={() => setFilter('read')}
          className={`px-4 py-2 font-medium transition-colors border-b-2 ${
            filter === 'read'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Sudah Dibaca ({notifications.length - unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      {filteredNotifications.length > 0 ? (
        <div className="space-y-3">
          {filteredNotifications.map((notif) => (
            <div
              key={notif.id_notifikasi}
              className={`rounded-xl border p-4 transition-all hover:shadow-md ${getNotificationBg(
                notif.tipe,
                notif.terbaca
              )}`}
            >
              <div className="flex gap-3">
                {/* Icon */}
                <div className="flex-shrink-0 mt-0.5">
                  {getNotificationIcon(notif.tipe)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className={`font-bold ${notif.terbaca ? 'text-slate-700' : 'text-slate-900'}`}>
                      {notif.judul}
                    </h3>
                    {!notif.terbaca && (
                      <Badge variant="primary" size="xs">Baru</Badge>
                    )}
                  </div>
                  
                  <p className={`text-sm mb-2 ${notif.terbaca ? 'text-slate-600' : 'text-slate-700'}`}>
                    {notif.pesan}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{notif.tanggal_format}</span>
                    
                    <div className="flex gap-2">
                      {!notif.terbaca && (
                        <button
                          onClick={() => handleMarkAsRead(notif.id_notifikasi)}
                          className="text-xs text-purple-600 hover:text-purple-700 font-medium flex items-center gap-1"
                          title="Tandai sudah dibaca"
                        >
                          <Check className="w-4 h-4" />
                          Tandai Dibaca
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(notif.id_notifikasi)}
                        className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
                        title="Hapus notifikasi"
                      >
                        <Trash2 className="w-4 h-4" />
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">
            {filter === 'unread' && 'Tidak Ada Notifikasi Baru'}
            {filter === 'read' && 'Tidak Ada Notifikasi yang Sudah Dibaca'}
            {filter === 'all' && 'Belum Ada Notifikasi'}
          </h3>
          <p className="text-sm text-slate-500">
            {filter === 'unread' && 'Semua notifikasi sudah Anda baca'}
            {filter === 'read' && 'Belum ada notifikasi yang sudah dibaca'}
            {filter === 'all' && 'Notifikasi Anda akan muncul di sini'}
          </p>
        </div>
      )}

  
    </div>
  );
}
