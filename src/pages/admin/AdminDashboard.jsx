import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '../../lib/supabaseClient';
import { STATUS } from '../../lib/constants';
import { formatDate, friendlyError } from '../../lib/utils';
import StatCard from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

const countApps = (status) => {
  let q = supabase.from('applications').select('id', { count: 'exact', head: true });
  q = Array.isArray(status) ? q.in('status', status) : q.eq('status', status);
  return q;
};

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const statuses = Object.keys(STATUS).filter((s) => s !== 'draft');
    const [students, recent, ...counts] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('applications').select('id, application_no, status, submitted_at, created_at, course:courses(name), student:profiles!applications_student_id_fkey(full_name)')
        .neq('status', 'draft').order('submitted_at', { ascending: false, nullsFirst: false }).limit(6),
      ...statuses.map((s) => countApps(s)),
    ]);
    const failed = [students, recent, ...counts].find((r) => r.error);
    if (failed) return setError(friendlyError(failed.error));
    const byStatus = Object.fromEntries(statuses.map((s, i) => [s, counts[i].count || 0]));
    setData({ students: students.count || 0, recent: recent.data, byStatus });
  }, []);

  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <PageLoader />;

  const { byStatus } = data;
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const pending = byStatus.submitted + byStatus.under_review + byStatus.documents_pending;
  const chart = Object.keys(byStatus).map((s) => ({ name: STATUS[s].label, count: byStatus[s] }));

  return (
    <>
      <div className="page-header">
        <div><h1>Admin dashboard</h1><p className="muted">Live overview of the admission process.</p></div>
        <Link to="/admin/applications" className="btn btn-primary">Review applications</Link>
      </div>

      <div className="stats-grid stats-5">
        <StatCard icon={Users} label="Registered students" value={data.students} />
        <StatCard icon={FileText} label="Total applications" value={total} tone="indigo" />
        <StatCard icon={Clock} label="Pending" value={pending} tone="amber" />
        <StatCard icon={CheckCircle2} label="Approved" value={byStatus.approved} tone="green" />
        <StatCard icon={XCircle} label="Rejected" value={byStatus.rejected} tone="red" />
      </div>

      <div className="two-col">
        <div className="card">
          <h3 className="card-title">Applications by status</h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip cursor={{ fill: '#eff6ff' }} />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Latest applications</h3>
          {data.recent.length === 0 ? <EmptyState icon={FileText} title="No applications yet" text="Submitted applications will appear here." /> : data.recent.map((a) => (
            <Link className="list-item list-link" key={a.id} to={`/admin/applications/${a.id}`}>
              <div className="row-between">
                <strong>{a.student?.full_name}</strong><StatusBadge status={a.status} />
              </div>
              <small className="muted">{a.course?.name} · {formatDate(a.submitted_at || a.created_at)}</small>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
