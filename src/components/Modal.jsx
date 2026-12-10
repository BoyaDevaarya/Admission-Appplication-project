import { useState } from 'react';
import { X } from 'lucide-react';
import { Spinner } from './Loader';

export function Modal({ title, onClose, children, footer, wide }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmText = 'Confirm', danger, loading, onConfirm, onCancel }) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button className="btn btn-outline" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={loading}>
            {loading && <Spinner size={16} />} {confirmText}
          </button>
        </>
      }
    >
      <p className="muted">{message}</p>
    </Modal>
  );
}

// A dialog that asks for a text (remarks / reason) before continuing.
export function RemarksDialog({ title, label, placeholder, required, confirmText = 'Save', danger, onSubmit, onCancel }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (required && !text.trim()) return setError(`${label} is required.`);
    setBusy(true);
    await onSubmit(text.trim());
    setBusy(false);
  };

  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button className="btn btn-outline" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={submit} disabled={busy}>
            {busy && <Spinner size={16} />} {confirmText}
          </button>
        </>
      }
    >
      <label className="field">
        <span>{label}{required && <b className="req"> *</b>}</span>
        <textarea rows={4} value={text} placeholder={placeholder} onChange={(e) => { setText(e.target.value); setError(''); }} />
        {error && <small className="field-error">{error}</small>}
      </label>
    </Modal>
  );
}
