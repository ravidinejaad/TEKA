import React, { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notificationAPI } from '../utils/api';
import Badge from './ui/Badge';

export default function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchUnreadCount = async () => {
    try {
      setLoading(true);
      const response = await notificationAPI.getUnreadCount();
      const count = response?.count || response?.data?.count || 0;
      setUnreadCount(count);
    } catch (error) {
      console.error('Fetch unread count error:', error);
      // Don't show error to user, just log it
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Fetch on mount
    fetchUnreadCount();

    // Poll every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleClick = () => {
    navigate('/notifications');
  };

  return (
    <button
      onClick={handleClick}
      className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors"
      title={`${unreadCount} notifikasi belum dibaca`}
      disabled={loading}
    >
      <Bell className="w-6 h-6 text-slate-700" />
      
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
}
