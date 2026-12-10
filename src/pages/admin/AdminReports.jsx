import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '../../lib/supabaseClient';
import { STATUS } from '../../lib/constants';
import { downloadCSV, friendlyError } from '../../lib/utils';
import { PageLoader } from '../../components/Loader';
import { ErrorState } from '../../components/EmptyState';

const COLORS = { submitted: '#2563eb', under_review: '#f59e0b', documents_pending: '#f97316', approved: '#16a34a', rejected: '#dc2626' };

export default function AdminReports() {
  const [apps, setApps] = useState(null);
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const [a, c] = await Promise.all([
      supabase.from('applications').select('id, status, submitted_at, course_id, course:courses(name)').neq('status', 'draft'),
      supabase.from('courses').select('*').order('name'),
    ]);
    if (a.error || c.error) return setError(friendlyError(a.error || c.error));
    setApps(a.data); setCourses(c.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const charts = useMemo(() => {
    if (!apps) return null;
    const byStatus = Object.keys(COLORS).map((s) => ({ key: s, name: STATUS[s].label, value: apps.filter((a) => a.status === s).length })).filter((x) => x.value > 0);
    const byCourse = courses.map((c) => ({ name: c.code, Applications: apps.filter((a) => a.course_id === c.id).length, Approved: apps.filter((a) => a.course_id === c.id && a.status === 'approved').length }));
    const months = {};
    apps.forEach((a) => {
      if (!a.submitted_at) return;
      const key = new Date(a.submitted_at).toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      months[key] = (months[key] || 0) + 1;
    });
    const timeline = Object.entries(months).map(([name, Applications]) => ({ name, Applications }));
    return { byStatus, byCourse, timeline };
  }, [apps, courses]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!apps) return <PageLoader />;

  const exportSummary = () => downloadCSV(courses.map((c) => {
    const list = apps.filter((a) => a.course_id === c.id);
    return {
      Course: c.name, Code: c.code, 'Total seats': c.total_seats, 'Seats filled': c.filled_seats,
      Applications: list.length, Approved: list.filter((a) => a.status === 'approved').length,
      Rejected: list.filter((a) => a.status === 'rejected').length, Pending: list.filter((a) => ['submitted', 'under_review', 'documents_pending'].includes(a.status)).length,
    };
  }), 'admission-report.csv');

  return (
    <>
      <div className="page-header">
        <div><h1>Reports & analytics</h1><p className="muted">Based on {apps.length} submitted application(s).</p></div>
        <button className="btn btn-outline" onClick={exportSummary} disabled={!courses.length}><Download size={16} /> Export course summary</button>
      </div>

      <div className="two-col">
        <div className="card">
          <h3 className="card-title">Status distribution</h3>
          {charts.byStatus.length === 0 ? <p className="muted">No data yet.</p> : (
            <div className="chart-box"><ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {charts.byStatus.map((s) => <Cell key={s.key} fill={COLORS[s.key]} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer></div>
          )}
        </div>
        <div className="card">
          <h3 className="card-title">Applications by course</h3>
          <div className="chart-box"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.byCourse} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip cursor={{ fill: '#eff6ff' }} /><Legend />
              <Bar dataKey="Applications" fill="#2563eb" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Approved" fill="#16a34a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer></div>
        </div>
      </div>

      <div className="card mb">
        <h3 className="card-title">Applications over time</h3>
        {charts.timeline.length === 0 ? <p className="muted">No submitted applications yet.</p> : (
          <div className="chart-box"><ResponsiveContainer width="100%" height="100%">
            <LineChart data={charts.timeline} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip />
              <Line type="monotone" dataKey="Applications" stroke="#2563eb" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer></div>
        )}
      </div>

      <div className="card table-card">
        <h3 className="card-title pad">Seat utilisation</h3>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Course</th><th>Filled</th><th>Total</th><th>Utilisation</th></tr></thead>
          <tbody>{courses.map((c) => {
            const pct = c.total_seats ? Math.round((c.filled_seats / c.total_seats) * 100) : 0;
            return (
              <tr key={c.id}><td><strong>{c.name}</strong></td><td>{c.filled_seats}</td><td>{c.total_seats}</td>
                <td><div className="progress"><div className="progress-bar" style={{ width: `${pct}%` }} /><span>{pct}%</span></div></td></tr>
            );
          })}</tbody>
        </table></div>
      </div>
    </>
  );
}
