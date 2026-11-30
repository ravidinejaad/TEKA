import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut } from 'lucide-react';

export default function TopNavbar({ tabs = [] }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActiveTab = (path) => location.pathname === path;

  return (
    <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-4 shadow-lg sticky top-0 z-40">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo & Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center font-bold text-lg">
            T
          </div>
          <div>
            <h1 className="font-bold text-base">TEKA</h1>
            <p className="text-xs opacity-90">Platform Kuis Pembelajaran Interaktif</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        {tabs.length > 0 && (
          <div className="hidden md:flex items-center gap-1 bg-white/10 backdrop-blur-sm rounded-full p-1">
            {tabs.map((tab) => (
              <button
                key={tab.path}
                onClick={() => navigate(tab.path)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  isActiveTab(tab.path)
                    ? 'bg-white text-purple-700 shadow-lg'
                    : 'text-white hover:bg-white/20'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          <button className="relative p-2 hover:bg-white/20 rounded-lg transition-colors">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-400 rounded-full"></span>
          </button>

          <div className="flex items-center gap-3 pl-4 border-l border-white/20">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold">{user?.nama || 'Pengguna'}</p>
              <p className="text-xs opacity-90 capitalize">
                {user?.role === 'teacher' ? 'Tenaga Pengajar' : user?.role === 'admin' ? 'Administrator' : 'Pelajar'}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center font-bold">
              {user?.nama?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
