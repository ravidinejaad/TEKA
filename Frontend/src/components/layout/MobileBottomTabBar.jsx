import React, { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LiquidGlassTabBar } from '../ui/liquid-glass-tab-bar';
import {
  LayoutDashboard,
  GraduationCap,
  BookOpen,
  History,
  User,
  Users,
} from 'lucide-react';

export default function MobileBottomTabBar() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const tabs = useMemo(() => {
    if (user?.role === 'admin') {
      return [
        {
          id: 'dashboard',
          label: 'Beranda',
          to: '/admin/dashboard',
          match: ['/admin/dashboard'],
          icon: <LayoutDashboard className="w-[20px] h-[20px]" />,
        },
        {
          id: 'users',
          label: 'Pengguna',
          to: '/admin/users',
          match: ['/admin/users'],
          icon: <Users className="w-[20px] h-[20px]" />,
        },
        {
          id: 'quizzes',
          label: 'Kuis',
          to: '/admin/quizzes',
          match: ['/admin/quizzes'],
          icon: <BookOpen className="w-[20px] h-[20px]" />,
        },
        {
          id: 'classes',
          label: 'Kelas',
          to: '/admin/classes',
          match: ['/admin/classes'],
          icon: <GraduationCap className="w-[20px] h-[20px]" />,
        },
      ];
    }

    if (user?.role === 'teacher') {
      return [
        {
          id: 'dashboard',
          label: 'Beranda',
          to: '/teacher/dashboard',
          match: ['/teacher/dashboard'],
          icon: <LayoutDashboard className="w-[20px] h-[20px]" />,
        },
        {
          id: 'classes',
          label: 'Kelas',
          to: '/teacher/classes',
          match: ['/teacher/classes', '/teacher/class-detail', '/teacher/class'],
          icon: <GraduationCap className="w-[20px] h-[20px]" />,
        },
        {
          id: 'quizzes',
          label: 'Kuis',
          to: '/teacher/quizzes',
          match: ['/teacher/quizzes', '/teacher/quiz', '/teacher/questions'],
          icon: <BookOpen className="w-[20px] h-[20px]" />,
        },
        {
          id: 'profile',
          label: 'Profil',
          to: '/teacher/profile',
          match: ['/teacher/profile'],
          icon: <User className="w-[20px] h-[20px]" />,
        },
      ];
    }

    // Student default
    return [
      {
        id: 'dashboard',
        label: 'Beranda',
        to: '/dashboard',
        match: ['/dashboard'],
        exact: true,
        icon: <LayoutDashboard className="w-[20px] h-[20px]" />,
      },
      {
        id: 'quizzes',
        label: 'Kuis',
        to: '/quizzes',
        match: ['/quizzes'],
        icon: <BookOpen className="w-[20px] h-[20px]" />,
      },
      {
        id: 'classes',
        label: 'Kelas',
        to: '/dashboard/classes',
        match: ['/dashboard/classes', '/dashboard/class-detail'],
        icon: <GraduationCap className="w-[20px] h-[20px]" />,
      },
      {
        id: 'history',
        label: 'Riwayat',
        to: '/dashboard/history',
        match: ['/dashboard/history'],
        icon: <History className="w-[20px] h-[20px]" />,
      },
      {
        id: 'profile',
        label: 'Profil',
        to: '/dashboard/profile',
        match: ['/dashboard/profile'],
        icon: <User className="w-[20px] h-[20px]" />,
      },
    ];
  }, [user?.role]);

  const activeId = useMemo(() => {
    const pathname = location.pathname;
    const found = tabs.find((tab) =>
      tab.match.some((prefix) =>
        tab.exact ? pathname === prefix : pathname === prefix || pathname.startsWith(`${prefix}/`)
      )
    );
    return found?.id || tabs[0]?.id;
  }, [location.pathname, tabs]);

  const handleChange = (id) => {
    const target = tabs.find((t) => t.id === id);
    if (target && target.to !== location.pathname) {
      navigate(target.to);
    }
  };

  return (
    <div
      className="lg:hidden fixed bottom-3 inset-x-0 z-40 px-3 flex justify-center pointer-events-none"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="pointer-events-auto w-full max-w-[430px] flex justify-center">
        <LiquidGlassTabBar
          items={tabs}
          value={activeId}
          onChange={handleChange}
          activeClassName="text-[#7c3aed]"
        />
      </div>
    </div>
  );
}
