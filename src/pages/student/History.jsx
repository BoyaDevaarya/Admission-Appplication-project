import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { History as HistoryIcon, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { formatDate, friendlyError } from '../../lib/utils';
import { removeFiles } from '../../lib/storage';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/Modal';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

export default function History() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [apps, setApps] = useState(null);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setError('');
    const { data, error: err } = await supabase.from('applications').select('*, course:courses(name)').eq('student_id', user.id).order('created_at', { ascending: false });
    if (err) setError(friendlyError(err));
    else setApps(data);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const remove = async () => {
    const { data: files } = await supabase.from('documents').select('file_path').eq('application_id', deleting.id);
    if (files?.length) await removeFiles(files.map((f) => f.file_path));
    const { error: err } = await supabase.from('applications').delete().eq('id', deleting.id);
    setDeleting(null);
    if (err) return toast.error(friendlyError(err));
    toast.success('Draft deleted');
    load();
  };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!apps) return <PageLoader />;

  return (
    <>
      <div className="page-header"><div><h1>Application history</h1><p className="muted">All the applications you have started.</p></div></div>
      {apps.length === 0 ? (
        <div className="card"><EmptyState icon={HistoryIcon} title="No applications yet" text="Your applications will be listed here." action={<Link to="/student/courses" className="btn btn-primary">Browse courses</Link>} /></div>
      ) : (
        <div className="card table-card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Application ID</th><th>Course</th><th>Applied on</th><th>Status</th><th className="right">Actions</th></tr></thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.application_no}</strong></td>
                    <td>{a.course?.name}</td>
                    <td>{formatDate(a.submitted_at || a.created_at)}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="right">
                      <div className="row-actions">
                        {['draft', 'documents_pending'].includes(a.status)
                          ? <button className="btn btn-outline btn-sm" onClick={() => navigate(`/student/apply/${a.course_id}`)}>Continue</button>
                          : <button className="btn btn-outline btn-sm" onClick={() => navigate('/student/tracking')}>Track</button>}
                        {a.status === 'draft' && <button className="icon-btn bad" title="Delete draft" onClick={() => setDeleting(a)}><Trash2 size={16} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {deleting && <ConfirmDialog title="Delete draft?" message={`The draft for ${deleting.course?.name} and its uploaded documents will be removed.`} confirmText="Delete" danger onConfirm={remove} onCancel={() => setDeleting(null)} />}
    </>
  );
}
