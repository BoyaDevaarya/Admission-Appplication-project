import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle2, Clock, PenLine, BookOpen, Upload, MapPin, Megaphone, Bell } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { formatDate, friendlyError } from '../../lib/utils';
import StatCard from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';
import Img from '../../components/Img';
import { IMAGES } from '../../lib/images';

export default function StudentDashboard() {
  const { profile, user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const [apps, notes, news] = await Promise.all([
      supabase.from('applications').select('*, course:courses(name)').eq('student_id', user.id).order('updated_at', { ascending: false }),
      supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
      supabase.from('announcements').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(3),
    ]);
    const failed = apps.error || notes.error || news.error;
    if (failed) return setError(friendlyError(failed));
    setData({ apps: apps.data, notes: notes.data, news: news.data });
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <PageLoader />;

  const { apps, notes, news } = data;
  const draft = apps.find((a) => a.status === 'draft' || a.status === 'documents_pending');
  const latest = apps[0];
  const inProgress = apps.filter((a) => ['submitted', 'under_review', 'documents_pending'].includes(a.status)).length;

  return (
    <>
      <section className="welcome-banner">
        <Img src={IMAGES.campus} alt="" className="welcome-img" />
        <div className="welcome-shade" />
        <div className="welcome-copy">
          <span className="eyebrow">Student portal</span>
          <h1>Welcome back, {(profile.full_name || 'Student').split(' ')[0]} 👋</h1>
          <p>Here is where your admission stands today.</p>
          <Link to="/student/courses" className="btn btn-light"><BookOpen size={16} /> Apply to a course</Link>
        </div>
      </section>

      <div className="stats-grid">
        <StatCard icon={FileText} label="Total applications" value={apps.length} />
        <StatCard icon={Clock} label="In progress" value={inProgress} tone="amber" />
        <StatCard icon={CheckCircle2} label="Approved" value={apps.filter((a) => a.status === 'approved').length} tone="green" />
        <StatCard icon={PenLine} label="Drafts" value={apps.filter((a) => a.status === 'draft').length} tone="grey" />
      </div>

      <div className="two-col">
        <div className="card">
          <h3 className="card-title">Latest application status</h3>
          {latest ? (
            <div className="latest">
              <div>
                <strong>{latest.course?.name}</strong>
                <small className="block muted">{latest.application_no} · updated {formatDate(latest.updated_at)}</small>
              </div>
              <StatusBadge status={latest.status} />
            </div>
          ) : (
            <EmptyState icon={FileText} title="No applications yet" text="Choose a course to start your first application." />
          )}
          {latest && <Link to="/student/tracking" className="link">View full progress</Link>}

          <h3 className="card-title mt">Quick actions</h3>
          <div className="quick-grid">
            <Link to="/student/courses" className="quick"><BookOpen size={18} /> Browse courses</Link>
            {draft && <Link to={`/student/apply/${draft.course_id}`} className="quick"><PenLine size={18} /> Continue application</Link>}
            <Link to="/student/documents" className="quick"><Upload size={18} /> Upload documents</Link>
            <Link to="/student/tracking" className="quick"><MapPin size={18} /> Track application</Link>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <h3 className="card-title"><Megaphone size={18} /> Announcements</h3>
            {news.length === 0 ? <p className="muted">No announcements right now.</p> : news.map((n) => (
              <div className="list-item" key={n.id}>
                <strong>{n.title}</strong>
                <p className="muted">{n.body}</p>
                <small className="muted">{formatDate(n.created_at)}</small>
              </div>
            ))}
          </div>
          <div className="card">
            <h3 className="card-title"><Bell size={18} /> Recent activity</h3>
            {notes.length === 0 ? <p className="muted">Updates about your application will show up here.</p> : notes.map((n) => (
              <div className="list-item" key={n.id}>
                <strong>{n.title}</strong>
                <small className="muted block">{formatDate(n.created_at, true)}</small>
              </div>
            ))}
            {notes.length > 0 && <Link to="/student/notifications" className="link">See all notifications</Link>}
          </div>
        </div>
      </div>
    </>
  );
}
