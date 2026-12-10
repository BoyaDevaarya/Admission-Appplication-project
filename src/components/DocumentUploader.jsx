import { useRef, useState } from 'react';
import { UploadCloud, FileText, Eye, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { DOC_TYPES, MAX_FILE_MB } from '../lib/constants';
import { validateFile, friendlyError, humanSize } from '../lib/utils';
import { uploadWithProgress, removeFiles } from '../lib/storage';
import { DocBadge } from './StatusBadge';
import DocumentPreview from './DocumentPreview';

function UploadCard({ type, doc, progress, editable, onPick }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState(false);
  const uploading = progress !== undefined;
  const canReplace = editable && doc?.status !== 'verified';

  const handleDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    if (editable && e.dataTransfer.files[0]) onPick(e.dataTransfer.files[0]);
  };

  return (
    <div className={`card upload-card ${doc ? 'has-file' : ''}`}>
      <div className="upload-head">
        <div>
          <h4>{type.label}{type.required && <b className="req"> *</b>}</h4>
          <small className="muted">{type.hint}</small>
        </div>
        {doc && <DocBadge status={doc.status} />}
      </div>

      {doc ? (
        <div className="file-row">
          <FileText size={22} />
          <div className="file-meta">
            <strong>{doc.file_name}</strong>
            <small>{humanSize(doc.file_size)}</small>
          </div>
          <button className="icon-btn" title="View" onClick={() => setPreview(true)}><Eye size={17} /></button>
        </div>
      ) : (
        <div
          className={`dropzone ${drag ? 'drag' : ''} ${!editable ? 'disabled' : ''}`}
          onClick={() => editable && inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); if (editable) setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={handleDrop}
        >
          <UploadCloud size={26} />
          <p>{editable ? 'Drag & drop or click to upload' : 'Not uploaded'}</p>
          <small>Max {MAX_FILE_MB} MB</small>
        </div>
      )}

      {uploading && (
        <div className="progress"><div className="progress-bar" style={{ width: `${progress}%` }} /><span>{progress}%</span></div>
      )}

      {doc?.status === 'rejected' && doc.remarks && <p className="doc-remark">Admin remark: {doc.remarks}</p>}

      {doc && canReplace && !uploading && (
        <button className="btn btn-outline btn-sm" onClick={() => inputRef.current?.click()}>
          <RefreshCw size={14} /> Replace file
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        hidden
        accept={type.imageOnly ? 'image/jpeg,image/png' : 'application/pdf,image/jpeg,image/png'}
        onChange={(e) => { if (e.target.files[0]) onPick(e.target.files[0]); e.target.value = ''; }}
      />
      {preview && <DocumentPreview doc={doc} onClose={() => setPreview(false)} />}
    </div>
  );
}

export default function DocumentUploader({ application, documents, editable, onChange }) {
  const { user } = useAuth();
  const [progress, setProgress] = useState({});

  const upload = async (type, file) => {
    const problem = validateFile(file, type);
    if (problem) return toast.error(problem);

    setProgress((p) => ({ ...p, [type.key]: 0 }));
    const ext = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${user.id}/${application.id}/${type.key}-${Date.now()}.${ext}`;
    const existing = documents.find((d) => d.doc_type === type.key);

    try {
      await uploadWithProgress(path, file, (pct) => setProgress((p) => ({ ...p, [type.key]: pct })));
      const fields = { file_name: file.name, file_path: path, file_size: file.size, mime_type: file.type };
      const { error } = existing
        ? await supabase.from('documents').update(fields).eq('id', existing.id)
        : await supabase.from('documents').insert({ ...fields, application_id: application.id, student_id: user.id, doc_type: type.key });
      if (error) {
        await removeFiles([path]);
        throw error;
      }
      if (existing) await removeFiles([existing.file_path]);
      toast.success(`${type.label} uploaded`);
      onChange();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setProgress((p) => {
        const next = { ...p };
        delete next[type.key];
        return next;
      });
    }
  };

  return (
    <div className="upload-grid">
      {DOC_TYPES.map((type) => (
        <UploadCard
          key={type.key}
          type={type}
          doc={documents.find((d) => d.doc_type === type.key)}
          progress={progress[type.key]}
          editable={editable}
          onPick={(file) => upload(type, file)}
        />
      ))}
    </div>
  );
}
