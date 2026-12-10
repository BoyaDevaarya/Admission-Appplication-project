import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Inbox, Search } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { STATUS } from '../../lib/constants';
import { downloadCSV, formatDate, friendlyError } from '../../lib/utils';
import { StatusBadge } from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

const PAGE_SIZE = 10;

export default function AdminApplications() {
  const [apps, setApps] = useState(null);
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [course, setCourse] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setError('');
    const [a, c] = await Promise.all([
      supabase.from('applications').select('id, application_no, status, submitted_at, created_at, course_id, email, phone, course:courses(name, code), student:profiles!applications_student_id_fkey(full_name, email)')
        .neq('status', 'draft').order('submitted_at', { ascending: false, nullsFirst: false }),
      supabase.from('courses').select('id, name').order('name'),
    ]);
    if (a.error || c.error) return setError(friendlyError(a.error || c.error));
    setApps(a.data);
    setCourses(c.data);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => setPage(1), [q, status, course]);

  const filtered = useMemo(() => (apps || []).filter((a) => {
    const text = `${a.application_no} ${a.student?.full_name} ${a.student?.email} ${a.phone}`.toLowerCase();
    return text.includes(q.toLowerCase()) && (!status || a.status === status) && (!course || a.course_id === course);
  }), [apps, q, status, course]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!apps) return <PageLoader />;

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const exportCsv = () => downloadCSV(filtered.map((a) => ({
    'Application No': a.application_no, Student: a.student?.full_name, Email: a.student?.email, Phone: a.phone,
    Course: a.course?.name, Status: STATUS[a.status].label, 'Submitted on': formatDate(a.submitted_at),
  })), 'applications.csv');

  return (
    <>
      <div className="page-header">
        <div><h1>Applications</h1><p className="muted">{filtered.length} application(s)</p></div>
        <button className="btn btn-outline" onClick={exportCsv} disabled={!filtered.length}><Download size={16} /> Export CSV</button>
      </div>

      <div className="card filters">
        <div className="search-box grow"><Search size={16} /><input placeholder="Search by name, email, phone or application no." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS).filter(([k]) => k !== 'draft').map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="">All courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card"><EmptyState icon={Inbox} title="No applications match" text="Change the search or filters." /></div>
      ) : (
        <div className="card table-card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Application</th><th>Student</th><th>Course</th><th>Submitted</th><th>Status</th><th className="right">Action</th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.application_no}</strong></td>
                    <td>{a.student?.full_name}<small className="block muted">{a.student?.email}</small></td>
                    <td>{a.course?.name}</td>
                    <td>{formatDate(a.submitted_at)}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="right"><Link className="btn btn-outline btn-sm" to={`/admin/applications/${a.id}`}>Review</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span className="muted">Page {page} of {pages}</span>
            <div className="row-actions">
              <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn btn-outline btn-sm" disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
