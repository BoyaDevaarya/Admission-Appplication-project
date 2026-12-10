import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { formatDate, friendlyError } from '../../lib/utils';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

export default function AdminStudents() {
  const [students, setStudents] = useState(null);
  const [apps, setApps] = useState([]);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const [s, a] = await Promise.all([
      supabase.from('profiles').select('*').eq('role', 'student').order('created_at', { ascending: false }),
      supabase.from('applications').select('id, student_id, status, application_no, course:courses(name)'),
    ]);
    if (s.error || a.error) return setError(friendlyError(s.error || a.error));
    setStudents(s.data); setApps(a.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => (students || []).filter((s) =>
    `${s.full_name} ${s.email} ${s.phone || ''}`.toLowerCase().includes(q.toLowerCase())), [students, q]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!students) return <PageLoader />;

  const appsOf = (id) => apps.filter((a) => a.student_id === id);

  return (
    <>
      <div className="page-header">
        <div><h1>Students</h1><p className="muted">{students.length} registered student(s)</p></div>
        <div className="search-box"><Search size={16} /><input placeholder="Search students" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {filtered.length === 0 ? (
        <div className="card"><EmptyState icon={Users} title="No students found" text="Students appear here after they register." /></div>
      ) : (
        <div className="card table-card"><div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Phone</th><th>Registered</th><th>Applications</th><th className="right">Details</th></tr></thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.full_name}</strong><small className="block muted">{s.email}</small></td>
                  <td>{s.phone || '—'}</td>
                  <td>{formatDate(s.created_at)}</td>
                  <td>{appsOf(s.id).length}</td>
                  <td className="right"><button className="btn btn-outline btn-sm" onClick={() => setSelected(s)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      )}

      {selected && (
        <Modal title={selected.full_name} onClose={() => setSelected(null)} wide>
          <dl className="detail-grid">
            <div><dt>Email</dt><dd>{selected.email}</dd></div>
            <div><dt>Phone</dt><dd>{selected.phone || '—'}</dd></div>
            <div><dt>Date of birth</dt><dd>{formatDate(selected.date_of_birth)}</dd></div>
            <div><dt>Gender</dt><dd>{selected.gender || '—'}</dd></div>
            <div><dt>Address</dt><dd>{[selected.address_line, selected.city, selected.state, selected.pincode].filter(Boolean).join(', ') || '—'}</dd></div>
            <div><dt>Last qualification</dt><dd>{selected.last_qualification || '—'} {selected.percentage ? `· ${selected.percentage}%` : ''}</dd></div>
          </dl>
          <h4 className="mt">Applications</h4>
          {appsOf(selected.id).length === 0 ? <p className="muted">No applications yet.</p> : appsOf(selected.id).map((a) => (
            <div className="list-item row-between" key={a.id}>
              <span>{a.course?.name}<small className="block muted">{a.application_no}</small></span>
              <span className="row-actions"><StatusBadge status={a.status} />{a.status !== 'draft' && <Link className="link" to={`/admin/applications/${a.id}`}>Open</Link>}</span>
            </div>
          ))}
        </Modal>
      )}
    </>
  );
}
