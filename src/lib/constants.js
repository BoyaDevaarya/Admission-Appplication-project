export const STATUS = {
  draft: { label: 'Draft', tone: 'grey' },
  submitted: { label: 'Submitted', tone: 'blue' },
  under_review: { label: 'Under Review', tone: 'amber' },
  documents_pending: { label: 'Documents Pending', tone: 'orange' },
  approved: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const DOC_STATUS = {
  pending: { label: 'Pending review', tone: 'amber' },
  verified: { label: 'Verified', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const DOC_TYPES = [
  { key: 'photo', label: 'Passport-size photograph', hint: 'JPG or PNG, clear face, plain background', required: true, imageOnly: true },
  { key: 'id_proof', label: 'Aadhaar card / identity proof', hint: 'PDF, JPG or PNG', required: true },
  { key: 'marks_10', label: '10th marks card', hint: 'PDF, JPG or PNG', required: true },
  { key: 'marks_12', label: '12th marks card', hint: 'PDF, JPG or PNG', required: true },
  { key: 'transfer_certificate', label: 'Transfer certificate', hint: 'PDF, JPG or PNG', required: true },
  { key: 'caste_certificate', label: 'Caste certificate (if applicable)', hint: 'Optional – PDF, JPG or PNG', required: false },
];

export const REQUIRED_DOCS = DOC_TYPES.filter((d) => d.required).map((d) => d.key);
export const docLabel = (key) => DOC_TYPES.find((d) => d.key === key)?.label || key;

export const MAX_FILE_MB = 2;
export const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const IMAGE_TYPES = ['image/jpeg', 'image/png'];

export const EDITABLE_STATUSES = ['draft', 'documents_pending'];
export const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Other'];
export const BOARDS = ['CBSE', 'ICSE', 'State Board', 'Other'];
