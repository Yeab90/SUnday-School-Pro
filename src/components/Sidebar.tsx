import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  Calendar, 
  CheckSquare, 
  Settings, 
  LogOut,
  GraduationCap,
  Baby,
  UserCircle,
  MessageSquare,
  DollarSign
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { cn } from '../lib/utils';

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
    if (onNavigate) onNavigate();
  };

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/', roles: ['admin', 'teacher', 'student', 'parent'] },
    { icon: Users, label: 'Students', path: '/students', roles: ['admin', 'teacher'] },
    { icon: UserCircle, label: 'Teachers', path: '/teachers', roles: ['admin'] },
    { icon: GraduationCap, label: 'Classes', path: '/classes', roles: ['admin', 'teacher'] },
    { icon: BookOpen, label: 'Courses', path: '/courses', roles: ['admin', 'teacher', 'student', 'parent'] },
    { icon: CheckSquare, label: 'Attendance', path: '/attendance', roles: ['admin', 'teacher'] },
    { icon: DollarSign, label: 'Donations', path: '/donations', roles: ['admin', 'student', 'parent'] },
    { icon: Baby, label: 'My Children', path: '/my-children', roles: ['parent'] },
    { icon: Settings, label: 'Settings', path: '/settings', roles: ['admin', 'teacher', 'student', 'parent'] },
  ];

  const filteredMenu = menuItems.filter(item => profile && item.roles.includes(profile.role));

  return (
    <div className="flex flex-col h-full w-full lg:w-64 bg-white border-r border-gray-200 shadow-sm">
      <div className="p-6 hidden lg:flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
          <BookOpen className="text-white w-6 h-6" />
        </div>
        <span className="text-xl font-bold text-gray-900 tracking-tight">SundayPro</span>
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto py-4 lg:py-0">
        {filteredMenu.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => onNavigate?.()}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                isActive 
                  ? "bg-blue-50 text-blue-700 font-medium" 
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <item.icon className={cn(
                "w-5 h-5 transition-colors",
                isActive ? "text-blue-600" : "text-gray-400 group-hover:text-gray-600"
              )} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
            <UserCircle className="text-gray-500 w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{profile?.displayName}</p>
            <p className="text-xs text-gray-500 capitalize">{profile?.role}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 w-full px-4 py-3 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
