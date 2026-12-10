import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Download, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { docLabel } from '../lib/constants';
import { formatDate, friendlyError, humanSize } from '../lib/utils';
import { getSignedUrl } from '../lib/storage';
import { DocBadge } from './StatusBadge';
import DocumentPreview from './DocumentPreview';
import { RemarksDialog } from './Modal';
import EmptyState from './EmptyState';

// Admin table: preview / download / verify / reject documents.
export default function DocVerifyTable({ documents, onChanged, showStudent }) {
  const { user } = useAuth();
  const [preview, setPreview] = useState(null);
  const [rejecting, setRejecting] = useState(null);

  const setStatus = async (doc, status, remarks) => {
    const { error } = await supabase
      .from('documents')
      .update({ status, remarks: remarks || null, verified_by: user.id, verified_at: new Date().toISOString() })
      .eq('id', doc.id);
    if (error) return toast.error(friendlyError(error));
    toast.success(status === 'verified' ? 'Document verified' : 'Document rejected');
    onChanged();
  };

  const download = async (doc) => {
    try {
      window.open(await getSignedUrl(doc.file_path, doc.file_name), '_blank');
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  if (!documents.length) {
    return <EmptyState title="No documents found" text="Documents uploaded by students will appear here." />;
  }

  return (
    <>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Document</th>
              {showStudent && <th>Student</th>}
              <th>File</th>
              <th>Uploaded</th>
              <th>Status</th>
              <th className="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((d) => (
              <tr key={d.id}>
                <td><strong>{docLabel(d.doc_type)}</strong></td>
                {showStudent && (
                  <td>
                    <Link className="link" to={`/admin/applications/${d.application_id}`}>{d.student?.full_name || 'Student'}</Link>
                    <small className="block muted">{d.application?.application_no}</small>
                  </td>
                )}
                <td>{d.file_name}<small className="block muted">{humanSize(d.file_size)}</small></td>
                <td>{formatDate(d.updated_at)}</td>
                <td>
                  <DocBadge status={d.status} />
                  {d.remarks && <small className="block muted">{d.remarks}</small>}
                </td>
                <td className="right">
                  <div className="row-actions">
                    <button className="icon-btn" title="Preview" onClick={() => setPreview(d)}><Eye size={17} /></button>
                    <button className="icon-btn" title="Download" onClick={() => download(d)}><Download size={17} /></button>
                    <button className="icon-btn ok" title="Verify" disabled={d.status === 'verified'} onClick={() => setStatus(d, 'verified')}><CheckCircle2 size={17} /></button>
                    <button className="icon-btn bad" title="Reject" disabled={d.status === 'rejected'} onClick={() => setRejecting(d)}><XCircle size={17} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {preview && <DocumentPreview doc={preview} onClose={() => setPreview(null)} />}
      {rejecting && (
        <RemarksDialog
          title={`Reject: ${docLabel(rejecting.doc_type)}`}
          label="Reason for rejection"
          placeholder="e.g. Image is blurry, please upload a clear scan."
          required
          danger
          confirmText="Reject document"
          onCancel={() => setRejecting(null)}
          onSubmit={async (text) => { await setStatus(rejecting, 'rejected', text); setRejecting(null); }}
        />
      )}
    </>
  );
}
