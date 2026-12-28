import { Routes, Route, Navigate } from 'react-router-dom';
import { LayoutDashboard, FilePlus2, FileText, Search, Bell, Bookmark, Star, UserCircle, Settings as Cog, ClipboardList, BarChart3, Map as MapIcon, Users, UserCog, Building2, Tags, Megaphone, ScrollText } from 'lucide-react';
import Layout from './components/Layout.jsx';
import DashLayout from './components/DashLayout.jsx';
import ComplaintList from './components/ComplaintList.jsx';
import Home from './pages/Home.jsx';
import { About, HowItWorks } from './pages/Static.jsx';
import Explorer from './pages/Explorer.jsx';
import Track from './pages/Track.jsx';
import Contact from './pages/Contact.jsx';
import { Login, Register, Forgot, Reset, VerifyEmail } from './pages/Auth.jsx';
import { NotFound, Unauthorized, RequireRole } from './pages/Misc.jsx';
import Profile from './pages/Profile.jsx';
import ComplaintDetail from './pages/ComplaintDetail.jsx';
import CitizenOverview from './pages/citizen/Overview.jsx';
import Report from './pages/citizen/Report.jsx';
import Notifications from './pages/citizen/Notifications.jsx';
import Saved from './pages/citizen/Saved.jsx';
import Feedback from './pages/citizen/Feedback.jsx';
import Settings from './pages/citizen/Settings.jsx';
import OfficerOverview from './pages/officer/Overview.jsx';
import Performance from './pages/officer/Performance.jsx';
import AdminDashboard from './pages/admin/Dashboard.jsx';
import { Citizens, Officers } from './pages/admin/Users.jsx';
import { Departments, Categories } from './pages/admin/Manage.jsx';
import Reports from './pages/admin/Reports.jsx';
import MapPage from './pages/admin/MapPage.jsx';
import { FeedbackAdmin, Announcements, Logs, SystemSettings } from './pages/admin/Misc.jsx';

const citizenMenu = [
  { to: '/citizen', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/citizen/report', label: 'Report New Issue', icon: FilePlus2 }, { to: '/citizen/complaints', label: 'My Complaints', icon: FileText },
  { to: '/track', label: 'Track Complaint', icon: Search }, { to: '/citizen/notifications', label: 'Notifications', icon: Bell }, { to: '/citizen/saved', label: 'Saved Issues', icon: Bookmark },
  { to: '/citizen/feedback', label: 'Feedback & Reviews', icon: Star }, { to: '/citizen/profile', label: 'My Profile', icon: UserCircle }, { to: '/citizen/settings', label: 'Settings', icon: Cog }];
const officerMenu = [
  { to: '/officer', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/officer/complaints', label: 'Assigned Complaints', icon: FileText }, { to: '/officer/tasks', label: 'Task Management', icon: ClipboardList },
  { to: '/officer/performance', label: 'Performance', icon: BarChart3 }, { to: '/officer/notifications', label: 'Notifications', icon: Bell }, { to: '/officer/profile', label: 'My Profile', icon: UserCircle }];
const adminMenu = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/admin/complaints', label: 'Complaints', icon: FileText }, { to: '/admin/map', label: 'Complaint Map', icon: MapIcon },
  { to: '/admin/citizens', label: 'Citizens', icon: Users }, { to: '/admin/officers', label: 'Officers', icon: UserCog }, { to: '/admin/departments', label: 'Departments', icon: Building2 },
  { to: '/admin/categories', label: 'Categories', icon: Tags }, { to: '/admin/reports', label: 'Reports', icon: BarChart3 }, { to: '/admin/feedback', label: 'Feedback', icon: Star },
  { to: '/admin/notifications', label: 'My Notifications', icon: Bell }, { to: '/admin/announcements', label: 'Announcements', icon: Megaphone }, { to: '/admin/logs', label: 'Activity Logs', icon: ScrollText },
  { to: '/admin/settings', label: 'System Settings', icon: Cog }, { to: '/admin/profile', label: 'My Profile', icon: UserCircle }];
const TABS = [{ label: 'New', params: { status: 'Assigned', scope: 'mine' }, sort: 'deadline' }, { label: 'Active', params: { status: 'In Progress', scope: 'mine' }, sort: 'deadline' },
  { label: 'Completed', params: { status: 'Resolved', scope: 'mine' }, sort: 'newest' }, { label: 'Overdue', params: { overdue: 'true', scope: 'mine' }, sort: 'deadline' }];

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} /><Route path="about" element={<About />} /><Route path="how-it-works" element={<HowItWorks />} />
        <Route path="complaints" element={<Explorer />} /><Route path="track" element={<Track />} /><Route path="track/:id" element={<Track />} /><Route path="contact" element={<Contact />} />
        <Route path="login" element={<Login />} /><Route path="register" element={<Register />} /><Route path="forgot-password" element={<Forgot />} /><Route path="verify-email" element={<VerifyEmail />} /><Route path="reset-password" element={<Reset />} />
        <Route path="unauthorized" element={<Unauthorized />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="citizen" element={<RequireRole role="citizen"><DashLayout menu={citizenMenu} base="/citizen" /></RequireRole>}>
        <Route index element={<CitizenOverview />} /><Route path="report" element={<Report />} />
        <Route path="complaints" element={<ComplaintList title="My Complaints" endpoint="/citizens/complaints" base="/citizen/complaints" />} />
        <Route path="complaints/:id" element={<ComplaintDetail />} /><Route path="notifications" element={<Notifications />} /><Route path="saved" element={<Saved />} />
        <Route path="feedback" element={<Feedback />} /><Route path="profile" element={<Profile />} /><Route path="settings" element={<Settings />} /><Route path="*" element={<Navigate to="/citizen" replace />} />
      </Route>
      <Route path="officer" element={<RequireRole role="officer"><DashLayout menu={officerMenu} base="/officer" /></RequireRole>}>
        <Route index element={<OfficerOverview />} />
        <Route path="complaints" element={<ComplaintList title="Assigned Complaints" endpoint="/officer/complaints" base="/officer/complaints" extra fixed={{ scope: 'mine' }} />} />
        <Route path="tasks" element={<ComplaintList title="Task Management" endpoint="/officer/complaints" base="/officer/complaints" tabs={TABS} />} />
        <Route path="complaints/:id" element={<ComplaintDetail />} /><Route path="performance" element={<Performance />} /><Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} /><Route path="*" element={<Navigate to="/officer" replace />} />
      </Route>
      <Route path="admin" element={<RequireRole role="admin"><DashLayout menu={adminMenu} base="/admin" /></RequireRole>}>
        <Route index element={<AdminDashboard />} />
        <Route path="complaints" element={<ComplaintList title="Complaint Management" endpoint="/admin/complaints" base="/admin/complaints" extra adminFilters />} />
        <Route path="complaints/:id" element={<ComplaintDetail />} /><Route path="map" element={<MapPage />} /><Route path="citizens" element={<Citizens />} /><Route path="officers" element={<Officers />} />
        <Route path="departments" element={<Departments />} /><Route path="categories" element={<Categories />} /><Route path="reports" element={<Reports />} /><Route path="feedback" element={<FeedbackAdmin />} />
        <Route path="notifications" element={<Notifications />} /><Route path="announcements" element={<Announcements />} /><Route path="logs" element={<Logs />} /><Route path="settings" element={<SystemSettings />} />
        <Route path="profile" element={<Profile />} /><Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
