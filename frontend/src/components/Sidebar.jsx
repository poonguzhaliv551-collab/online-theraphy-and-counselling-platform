import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  LayoutDashboard,
  Search,
  Calendar,
  MessageSquare,
  ClipboardList,
  BookOpen,
  UserCheck,
  Users,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useSelector((state) => state.auth);

  if (!user) return null;

  // Define links based on user roles
  const clientLinks = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Find Therapist', path: '/search', icon: Search },
    { name: 'My Bookings', path: '/appointments', icon: Calendar },
    { name: 'Conversations', path: '/chat', icon: MessageSquare },
    { name: 'Self Assessment', path: '/assessments', icon: ClipboardList },
    { name: 'Wellness Library', path: '/resources', icon: BookOpen }
  ];

  const therapistLinks = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Profile Editor', path: '/therapist-profile', icon: ClipboardList },
    { name: 'Appointments', path: '/appointments', icon: Calendar },
    { name: 'Client Chat', path: '/chat', icon: MessageSquare }
  ];

  const adminLinks = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Verify Therapists', path: '/admin-verify', icon: ShieldCheck },
    { name: 'User Management', path: '/admin-users', icon: Users },
    { name: 'Wellness Content', path: '/resources', icon: BookOpen }
  ];

  const getLinks = () => {
    switch (user.role) {
      case 'client':
        return clientLinks;
      case 'therapist':
        return therapistLinks;
      case 'admin':
        return adminLinks;
      default:
        return [];
    }
  };

  const links = getLinks();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden backdrop-blur-sm"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 bg-slate-900 text-slate-300 border-r border-slate-800 transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-auto ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-2.5 h-16 px-6 border-b border-slate-800">
          <Sparkles className="w-5.5 h-5.5 text-accent-400" />
          <span className="font-bold text-lg text-white tracking-wide">Wellness Hub</span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.name}
                to={link.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'bg-primary-600 text-white shadow-md shadow-primary-600/20'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  }`
                }
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span>{link.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {user.role === 'therapist' && user.therapistStatus === 'pending' && (
          <div className="p-4 m-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
            <p className="font-semibold mb-1">Verification Status: Pending</p>
            <p className="text-slate-400 leading-normal">
              Your profile is undergoing license review. Some booking features are locked.
            </p>
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
