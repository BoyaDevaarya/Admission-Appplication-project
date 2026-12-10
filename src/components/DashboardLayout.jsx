import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  GraduationCap, LayoutDashboard, BookOpen, User, FileText, Clock, History as HistoryIcon, Bell, LogOut, Menu, X,
  Users, BarChart3, Megaphone, FileCheck, Inbox,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

const STUDENT_NAV = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/courses', label: 'Courses', icon: BookOpen },
  { to: '/student/profile', label: 'My Profile', icon: User },
  { to: '/student/documents', label: 'Documents', icon: FileText },
  { to: '/student/tracking', label: 'Track Application', icon: Clock },
  { to: '/student/history', label: 'Application History', icon: HistoryIcon },
  { to: '/student/notifications', label: 'Notifications', icon: Bell, badge: true },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/applications', label: 'Applications', icon: Inbox },
  { to: '/admin/documents', label: 'Document Verification', icon: FileCheck },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

export default function DashboardLayout({ role }) {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const nav = role === 'admin' ? ADMIN_NAV : STUDENT_NAV;

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (role !== 'student' || !user) return;
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false)
      .then(({ count }) => setUnread(count || 0));
  }, [role, user, location.pathname]);

  const logout = async () => {
    await signOut();
    navigate(role === 'admin' ? '/admin/login' : '/login');
  };

  return (
    <div className="layout">
      {open && <div className="sidebar-overlay" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-mark"><GraduationCap size={20} /></span>
          <div><strong>EduConnect</strong><small>{role === 'admin' ? 'Admin Console' : 'Student Portal'}</small></div>
          <button className="icon-btn sidebar-close" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        <nav>
          {nav.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} /> <span>{label}</span>
              {badge && unread > 0 && <em className="nav-badge">{unread}</em>}
            </NavLink>
          ))}
        </nav>
        <button className="nav-link logout" onClick={logout}><LogOut size={18} /> <span>Log out</span></button>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="topbar-space" />
          <div className="user-chip">
            <span className="avatar">{(profile?.full_name || 'U').charAt(0).toUpperCase()}</span>
            <div><strong>{profile?.full_name || 'User'}</strong><small>{role === 'admin' ? 'Administrator' : 'Student'}</small></div>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
