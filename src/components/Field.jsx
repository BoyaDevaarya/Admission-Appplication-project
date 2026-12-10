export default function Field({ label, required, error, children, full }) {
  return (
    <label className={`field ${full ? 'field-full' : ''}`}>
      <span>{label}{required && <b className="req"> *</b>}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
