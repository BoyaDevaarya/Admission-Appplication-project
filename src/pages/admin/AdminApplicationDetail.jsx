import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FileWarning, Search, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabaseClient';
import { REQUIRED_DOCS } from '../../lib/constants';
import { formatDate, friendlyError } from '../../lib/utils';
import { StatusBadge } from '../../components/StatusBadge';
import DocVerifyTable from '../../components/DocVerifyTable';
import { ConfirmDialog, RemarksDialog } from '../../components/Modal';
import { PageLoader } from '../../components/Loader';
import { ErrorState } from '../../components/EmptyState';

const Item = ({ label, children }) => <div><dt>{label}</dt><dd>{children || '—'}</dd></div>;

export default function AdminApplicationDetail() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [docs, setDocs] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null); // 'review' | 'request' | 'approve' | 'reject'

  const load = useCallback(async () => {
    setError('');
    const [a, d, h] = await Promise.all([
      supabase.from('applications').select('*, course:courses(name, code), student:profiles!applications_student_id_fkey(full_name, email, phone)').eq('id', id).maybeSingle(),
      supabase.from('documents').select('*').eq('application_id', id).order('created_at'),
      supabase.from('application_status_history').select('*').eq('application_id', id).order('created_at', { ascending: false }),
    ]);
    if (a.error || d.error || h.error) return setError(friendlyError(a.error || d.error || h.error));
    if (!a.data) return setError('Application not found.');
    setApp(a.data); setDocs(d.data); setHistory(h.data);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (status, fields = {}) => {
    const { error: err } = await supabase.from('applications').update({ status, ...fields }).eq('id', id);
    setDialog(null);
    if (err) return toast.error(friendlyError(err));
    toast.success('Application updated and student notified');
    load();
  };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!app) return <PageLoader />;

  const verifiedAll = REQUIRED_DOCS.every((k) => docs.some((d) => d.doc_type === k && d.status === 'verified'));
  const decided = ['approved', 'rejected'].includes(app.status);

  return (
    <>
      <Link to="/admin/applications" className="back-link"><ArrowLeft size={16} /> All applications</Link>
      <div className="page-header">
        <div><h1>{app.student?.full_name}</h1><p className="muted">{app.application_no} · {app.course?.name}</p></div>
        <StatusBadge status={app.status} />
      </div>

      <div className="card mb">
        <h3 className="card-title">Decision</h3>
        <div className="action-bar">
          <button className="btn btn-outline" disabled={app.status === 'under_review'} onClick={() => setDialog('review')}><Search size={16} /> Mark under review</button>
          <button className="btn btn-outline" onClick={() => setDialog('request')}><FileWarning size={16} /> Request documents</button>
          <button className="btn btn-success" disabled={app.status === 'approved'} onClick={() => setDialog('approve')}><CheckCircle2 size={16} /> Approve</button>
          <button className="btn btn-danger" disabled={app.status === 'rejected'} onClick={() => setDialog('reject')}><XCircle size={16} /> Reject</button>
        </div>
        {!verifiedAll && !decided && <p className="muted mt">Approval needs all required documents to be verified first.</p>}
        {app.admin_remarks && <p className="mt"><strong>Last remark:</strong> {app.admin_remarks}</p>}
        {app.rejection_reason && app.status === 'rejected' && <p className="mt"><strong>Rejection reason:</strong> {app.rejection_reason}</p>}
      </div>

      <div className="card mb">
        <h3 className="card-title">Documents</h3>
        <DocVerifyTable documents={docs} onChanged={load} />
      </div>

      <div className="two-col">
        <div className="card">
          <h3 className="card-title">Student details</h3>
          <dl className="detail-grid">
            <Item label="Full name">{app.full_name}</Item>
            <Item label="Date of birth">{formatDate(app.date_of_birth)}</Item>
            <Item label="Gender">{app.gender}</Item>
            <Item label="Category">{app.category}</Item>
            <Item label="Phone">{app.phone}</Item>
            <Item label="Email">{app.email}</Item>
            <Item label="Address">{[app.address_line, app.city, app.state, app.pincode].filter(Boolean).join(', ')}</Item>
            <Item label="Father">{app.father_name}</Item>
            <Item label="Mother">{app.mother_name}</Item>
            <Item label="Guardian phone">{app.guardian_phone}</Item>
            <Item label="Guardian occupation">{app.guardian_occupation}</Item>
          </dl>
          <h3 className="card-title mt">Education</h3>
          <dl className="detail-grid">
            <Item label="10th">{app.tenth_school && `${app.tenth_school} · ${app.tenth_board} · ${app.tenth_year} · ${app.tenth_percentage}%`}</Item>
            <Item label="12th">{app.twelfth_school && `${app.twelfth_school} · ${app.twelfth_board} · ${app.twelfth_year} · ${app.twelfth_percentage}%`}</Item>
            <Item label="Previous institution">{app.previous_institution}</Item>
          </dl>
        </div>
        <div className="card">
          <h3 className="card-title">Status history</h3>
          {history.map((h) => (
            <div className="list-item" key={h.id}>
              <div className="row-between"><StatusBadge status={h.new_status} /><small className="muted">{formatDate(h.created_at, true)}</small></div>
              {h.note && <p className="muted">{h.note}</p>}
            </div>
          ))}
        </div>
      </div>

      {dialog === 'review' && <ConfirmDialog title="Mark as under review?" message="The student will be notified that the review has started." confirmText="Mark under review" onConfirm={() => changeStatus('under_review')} onCancel={() => setDialog(null)} />}
      {dialog === 'request' && (
        <RemarksDialog title="Request missing documents" label="What is needed?" placeholder="e.g. Please re-upload a clearer 12th marks card." required confirmText="Send request"
          onCancel={() => setDialog(null)} onSubmit={(t) => changeStatus('documents_pending', { admin_remarks: t })} />
      )}
      {dialog === 'approve' && (
        <RemarksDialog title="Approve admission" label="Remarks for the student (optional)" placeholder="e.g. Please visit the office with original documents." confirmText="Approve admission"
          onCancel={() => setDialog(null)} onSubmit={(t) => changeStatus('approved', { admin_remarks: t || null, rejection_reason: null })} />
      )}
      {dialog === 'reject' && (
        <RemarksDialog title="Reject application" label="Reason for rejection" placeholder="Explain clearly so the student understands." required danger confirmText="Reject application"
          onCancel={() => setDialog(null)} onSubmit={(t) => changeStatus('rejected', { rejection_reason: t })} />
      )}
    </>
  );
}
