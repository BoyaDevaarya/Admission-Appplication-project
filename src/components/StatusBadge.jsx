import { STATUS, DOC_STATUS } from '../lib/constants';

export function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, tone: 'grey' };
  return <span className={`badge badge-${s.tone}`}>{s.label}</span>;
}

export function DocBadge({ status }) {
  const s = DOC_STATUS[status] || { label: status, tone: 'grey' };
  return <span className={`badge badge-${s.tone}`}>{s.label}</span>;
}
