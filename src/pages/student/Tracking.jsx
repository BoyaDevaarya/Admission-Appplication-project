import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { docLabel } from '../../lib/constants';
import { formatDate, friendlyError } from '../../lib/utils';
import Timeline from '../../components/Timeline';
import { DocBadge, StatusBadge } from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

export default function Tracking() {
  const { user } = useAuth();
  const [apps, setApps] = useState(null);
  const [selected, setSelected] = useState('');
  const [detail, setDetail] = useState({ history: [], docs: [] });
  const [error, setError] = useState('');

  const loadApps = useCallback(async () => {
    const { data, error: err } = await supabase.from('applications').select('*, course:courses(name, code)').eq('student_id', user.id).order('updated_at', { ascending: false });
    if (err) return setError(friendlyError(err));
    setApps(data);
    setSelected((cur) => cur || (data.find((a) => a.status !== 'draft') || data[0])?.id || '');
  }, [user.id]);

  useEffect(() => { loadApps(); }, [loadApps]);

  useEffect(() => {
    if (!selected) return;
    (async () => {
      const [h, d] = await Promise.all([
        supabase.from('application_status_history').select('*').eq('application_id', selected).order('created_at'),
        supabase.from('documents').select('*').eq('application_id', selected),
      ]);
      if (h.error || d.error) return setError(friendlyError(h.error || d.error));
      setDetail({ history: h.data, docs: d.data });
    })();
  }, [selected]);

  if (error) return <ErrorState message={error} onRetry={() => { setError(''); loadApps(); }} />;
  if (!apps) return <PageLoader />;
  if (apps.length === 0) {
    return <div className="card"><EmptyState icon={MapPin} title="Nothing to track yet" text="Once you start an application, its progress appears here." action={<Link to="/student/courses" className="btn btn-primary">Browse courses</Link>} /></div>;
  }

  const app = apps.find((a) => a.id === selected) || apps[0];

  return (
    <>
      <div className="page-header">
        <div><h1>Track application</h1><p className="muted">{app.course?.name} · {app.application_no}</p></div>
        {apps.length > 1 && (
          <select className="select-inline" value={app.id} onChange={(e) => setSelected(e.target.value)}>
            {apps.map((a) => <option key={a.id} value={a.id}>{a.course?.name} – {a.application_no}</option>)}
          </select>
        )}
      </div>

      <div className="two-col">
        <div className="card">
          <div className="row-between mb"><h3 className="card-title">Progress</h3><StatusBadge status={app.status} /></div>
          <Timeline application={app} history={detail.history} />
          {app.status === 'draft' && <Link className="btn btn-primary mt" to={`/student/apply/${app.course_id}`}>Continue application</Link>}
          {app.status === 'documents_pending' && <Link className="btn btn-primary mt" to={`/student/apply/${app.course_id}`}>Update documents</Link>}
        </div>

        <div className="stack">
          <div className="card">
            <h3 className="card-title">Document status</h3>
            {detail.docs.length === 0 ? <p className="muted">No documents uploaded yet.</p> : (
              <ul className="doc-summary">
                {detail.docs.map((d) => (
                  <li key={d.id}>
                    <span>{docLabel(d.doc_type)}{d.remarks && <small className="block muted">{d.remarks}</small>}</span>
                    <DocBadge status={d.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card">
            <h3 className="card-title">Activity log</h3>
            {detail.history.map((h) => (
              <div className="list-item" key={h.id}>
                <div className="row-between"><StatusBadge status={h.new_status} /><small className="muted">{formatDate(h.created_at, true)}</small></div>
                {h.note && <p className="muted">{h.note}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
