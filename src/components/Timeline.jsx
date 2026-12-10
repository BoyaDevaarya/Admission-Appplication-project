import { Check, AlertTriangle, X } from 'lucide-react';
import { STATUS } from '../lib/constants';
import { formatDate } from '../lib/utils';

// Progress tracker: Draft -> Submitted -> Under Review -> Decision
export default function Timeline({ application, history = [] }) {
  const status = application.status;
  const current = { draft: 0, submitted: 1, under_review: 2, documents_pending: 2, approved: 3, rejected: 3 }[status];
  const lastDate = (s) => history.filter((h) => h.new_status === s).slice(-1)[0]?.created_at;

  const steps = [
    { title: 'Draft saved', date: lastDate('draft') || application.created_at },
    { title: 'Submitted', date: application.submitted_at },
    { title: 'Under review', date: lastDate('under_review') },
    { title: status === 'rejected' ? 'Rejected' : status === 'approved' ? 'Approved' : 'Final decision', date: lastDate('approved') || lastDate('rejected') },
  ];

  return (
    <div>
      <ol className="timeline">
        {steps.map((s, i) => {
          const done = i < current || (i === current && ['approved', 'rejected'].includes(status));
          const active = i === current && !done;
          const bad = i === 3 && status === 'rejected';
          const warn = active && status === 'documents_pending';
          return (
            <li key={s.title} className={`tl-step ${done ? 'done' : ''} ${active ? 'active' : ''} ${bad ? 'bad' : ''} ${warn ? 'warn' : ''}`}>
              <span className="tl-dot">
                {bad ? <X size={14} /> : warn ? <AlertTriangle size={14} /> : done ? <Check size={14} /> : i + 1}
              </span>
              <div>
                <strong>{s.title}</strong>
                <small>{done || active ? formatDate(s.date, true) : 'Waiting'}</small>
              </div>
            </li>
          );
        })}
      </ol>
      {status === 'documents_pending' && (
        <div className="alert alert-orange">
          <AlertTriangle size={18} />
          <div><strong>{STATUS[status].label}</strong><p>{application.admin_remarks || 'Please update the documents requested by the admission office.'}</p></div>
        </div>
      )}
      {status === 'rejected' && (
        <div className="alert alert-red"><X size={18} /><div><strong>Reason for rejection</strong><p>{application.rejection_reason}</p></div></div>
      )}
      {status === 'approved' && (
        <div className="alert alert-green"><Check size={18} /><div><strong>Admission approved</strong><p>{application.admin_remarks || 'Congratulations! Please visit the college office for the next steps.'}</p></div></div>
      )}
    </div>
  );
}
