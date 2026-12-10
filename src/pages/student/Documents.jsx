import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { EDITABLE_STATUSES } from '../../lib/constants';
import { friendlyError } from '../../lib/utils';
import DocumentUploader from '../../components/DocumentUploader';
import { StatusBadge } from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

export default function Documents() {
  const { user } = useAuth();
  const [apps, setApps] = useState(null);
  const [selected, setSelected] = useState('');
  const [docs, setDocs] = useState([]);
  const [error, setError] = useState('');

  const loadApps = useCallback(async () => {
    const { data, error: err } = await supabase.from('applications').select('id, application_no, status, course:courses(name)').eq('student_id', user.id).order('created_at', { ascending: false });
    if (err) return setError(friendlyError(err));
    setApps(data);
    setSelected((cur) => cur || data[0]?.id || '');
  }, [user.id]);

  const loadDocs = useCallback(async () => {
    if (!selected) return;
    const { data, error: err } = await supabase.from('documents').select('*').eq('application_id', selected);
    if (err) setError(friendlyError(err));
    else setDocs(data);
  }, [selected]);

  useEffect(() => { loadApps(); }, [loadApps]);
  useEffect(() => { loadDocs(); }, [loadDocs]);

  if (error) return <ErrorState message={error} onRetry={() => { setError(''); loadApps(); }} />;
  if (!apps) return <PageLoader />;
  if (apps.length === 0) {
    return <div className="card"><EmptyState icon={FileText} title="No applications yet" text="Start an application to upload your documents." action={<Link to="/student/courses" className="btn btn-primary">Browse courses</Link>} /></div>;
  }

  const app = apps.find((a) => a.id === selected) || apps[0];
  const editable = EDITABLE_STATUSES.includes(app.status);

  return (
    <>
      <div className="page-header">
        <div><h1>My documents</h1><p className="muted">Upload, view or replace documents for each application.</p></div>
        <select className="select-inline" value={app.id} onChange={(e) => setSelected(e.target.value)}>
          {apps.map((a) => <option key={a.id} value={a.id}>{a.course?.name} – {a.application_no}</option>)}
        </select>
      </div>
      <div className="card mb row-between">
        <span>Application status</span><StatusBadge status={app.status} />
      </div>
      {!editable && <div className="alert alert-blue">Documents are locked while your application is being processed. You will be asked to update them if anything is missing.</div>}
      <DocumentUploader application={app} documents={docs} editable={editable} onChange={loadDocs} />
    </>
  );
}
