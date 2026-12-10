import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Save, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { BOARDS, CATEGORIES, DOC_TYPES, EDITABLE_STATUSES, REQUIRED_DOCS, docLabel } from '../../lib/constants';
import { emptyToNull, friendlyError, isEmail, isTenDigits, toNumberOrNull } from '../../lib/utils';
import Field from '../../components/Field';
import DocumentUploader from '../../components/DocumentUploader';
import { DocBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/Modal';
import { PageLoader, Spinner } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

const STEPS = ['Personal', 'Parent / Guardian', 'Education', 'Documents', 'Review'];

const TEXT_FIELDS = [
  'full_name', 'date_of_birth', 'gender', 'category', 'phone', 'email', 'address_line', 'city', 'state', 'pincode',
  'father_name', 'mother_name', 'guardian_phone', 'guardian_occupation',
  'tenth_school', 'tenth_board', 'tenth_year', 'tenth_percentage',
  'twelfth_school', 'twelfth_board', 'twelfth_year', 'twelfth_percentage', 'previous_institution',
];
const NUMERIC = ['tenth_year', 'tenth_percentage', 'twelfth_year', 'twelfth_percentage'];

const blank = () => Object.fromEntries(TEXT_FIELDS.map((f) => [f, '']));

function validateStep(step, f) {
  const e = {};
  const need = (k, msg) => { if (!String(f[k] ?? '').trim()) e[k] = msg; };
  const percent = (k) => { if (f[k] === '' || f[k] < 0 || f[k] > 100) e[k] = 'Enter a value between 0 and 100.'; };
  const year = (k) => { if (!(f[k] >= 1990 && f[k] <= new Date().getFullYear() + 1)) e[k] = 'Enter a valid year.'; };

  if (step === 0) {
    need('full_name', 'Full name is required.');
    need('date_of_birth', 'Date of birth is required.');
    need('gender', 'Select a gender.');
    need('category', 'Select a category.');
    if (!isTenDigits(f.phone)) e.phone = 'Enter a 10-digit phone number.';
    if (!isEmail(f.email)) e.email = 'Enter a valid email.';
    need('address_line', 'Address is required.');
    need('city', 'City is required.');
    need('state', 'State is required.');
    if (!/^\d{6}$/.test(f.pincode)) e.pincode = 'Enter a 6-digit PIN code.';
  }
  if (step === 1) {
    need('father_name', "Father's name is required.");
    need('mother_name', "Mother's name is required.");
    if (!isTenDigits(f.guardian_phone)) e.guardian_phone = 'Enter a 10-digit phone number.';
  }
  if (step === 2) {
    need('tenth_school', 'School name is required.'); need('tenth_board', 'Select a board.'); year('tenth_year'); percent('tenth_percentage');
    need('twelfth_school', 'School / college name is required.'); need('twelfth_board', 'Select a board.'); year('twelfth_year'); percent('twelfth_percentage');
  }
  return e;
}

export default function ApplicationForm() {
  const { courseId } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [state, setState] = useState('loading'); // loading | ready | locked | error | missing
  const [errorMsg, setErrorMsg] = useState('');
  const [course, setCourse] = useState(null);
  const [app, setApp] = useState(null);
  const [docs, setDocs] = useState([]);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const loadDocs = useCallback(async (applicationId) => {
    const { data, error } = await supabase.from('documents').select('*').eq('application_id', applicationId);
    if (error) toast.error(friendlyError(error));
    else setDocs(data);
  }, []);

  useEffect(() => {
    (async () => {
      const [c, a] = await Promise.all([
        supabase.from('courses').select('*').eq('id', courseId).maybeSingle(),
        supabase.from('applications').select('*').eq('student_id', user.id).eq('course_id', courseId).maybeSingle(),
      ]);
      if (c.error || a.error) { setErrorMsg(friendlyError(c.error || a.error)); return setState('error'); }
      if (!c.data || !c.data.is_active) return setState('missing');
      setCourse(c.data);

      if (a.data) {
        setApp(a.data);
        if (!EDITABLE_STATUSES.includes(a.data.status)) return setState('locked');
        setForm({ ...blank(), ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, a.data[k] ?? ''])) });
        await loadDocs(a.data.id);
        if (a.data.status === 'documents_pending') setStep(3);
      } else {
        setForm({
          ...blank(),
          full_name: profile.full_name || '', date_of_birth: profile.date_of_birth || '', gender: profile.gender || '',
          phone: profile.phone || '', email: profile.email || '', address_line: profile.address_line || '',
          city: profile.city || '', state: profile.state || '', pincode: profile.pincode || '',
        });
      }
      setState('ready');
    })();
  }, [courseId, user.id, profile, loadDocs]);

  const bind = (name) => ({
    value: form[name] ?? '',
    onChange: (e) => { setForm((f) => ({ ...f, [name]: e.target.value })); setErrors((x) => ({ ...x, [name]: undefined })); },
  });

  // Save (create or update) the draft in Supabase.
  const saveDraft = async () => {
    const payload = {};
    TEXT_FIELDS.forEach((k) => { payload[k] = NUMERIC.includes(k) ? toNumberOrNull(form[k]) : emptyToNull(form[k]); });
    if (app) {
      const { data, error } = await supabase.from('applications').update(payload).eq('id', app.id).select().single();
      if (error) throw error;
      setApp(data);
      return data;
    }
    const { data, error } = await supabase
      .from('applications').insert({ ...payload, student_id: user.id, course_id: courseId, status: 'draft' }).select().single();
    if (error) throw error;
    setApp(data);
    return data;
  };

  const next = async () => {
    if (step <= 2) {
      const e = validateStep(step, form);
      setErrors(e);
      if (Object.keys(e).length) return toast.error('Please fix the highlighted fields.');
      setBusy(true);
      try {
        await saveDraft();
        toast.success('Progress saved');
        setStep(step + 1);
      } catch (err) {
        toast.error(friendlyError(err));
      }
      return setBusy(false);
    }
    if (step === 3) {
      const missing = REQUIRED_DOCS.filter((k) => !docs.some((d) => d.doc_type === k));
      if (missing.length) return toast.error(`Please upload: ${missing.map(docLabel).join(', ')}`);
    }
    setStep(step + 1);
  };

  const saveAndExit = async () => {
    setBusy(true);
    try {
      await saveDraft();
      toast.success('Draft saved');
      navigate('/student/history');
    } catch (err) {
      toast.error(friendlyError(err));
    }
    setBusy(false);
  };

  const submit = async () => {
    setBusy(true);
    const { error } = await supabase.from('applications').update({ status: 'submitted' }).eq('id', app.id);
    setBusy(false);
    setConfirming(false);
    if (error) return toast.error(friendlyError(error));
    toast.success('Application submitted!');
    navigate('/student/tracking');
  };

  if (state === 'loading') return <PageLoader />;
  if (state === 'error') return <ErrorState message={errorMsg} onRetry={() => window.location.reload()} />;
  if (state === 'missing') return <div className="card"><EmptyState title="Course not available" text="This course is closed or does not exist." action={<Link className="btn btn-primary" to="/student/courses">Back to courses</Link>} /></div>;
  if (state === 'locked') return <div className="card"><EmptyState title="Application already submitted" text="You can follow its progress on the tracking page." action={<Link className="btn btn-primary" to="/student/tracking">Track application</Link>} /></div>;

  const field = (label, name, extra = {}, props = {}) => (
    <Field label={label} required={extra.required !== false} error={errors[name]} full={extra.full}>
      <input {...bind(name)} {...props} />
    </Field>
  );
  const select = (label, name, options) => (
    <Field label={label} required error={errors[name]}>
      <select {...bind(name)}>
        <option value="">Select</option>
        {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>))}
      </select>
    </Field>
  );

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Admission application</h1>
          <p className="muted">{course.name} ({course.code}){app && <> · {app.application_no}</>}</p>
        </div>
      </div>

      <ol className="stepper">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'current' : i < step ? 'done' : ''}>
            <span>{i < step ? <Check size={14} /> : i + 1}</span> {s}
          </li>
        ))}
      </ol>

      {app?.status === 'documents_pending' && (
        <div className="alert alert-orange"><div><strong>The admission office asked for more documents</strong><p>{app.admin_remarks}</p></div></div>
      )}

      <div className="card">
        {step === 0 && (
          <div className="form-grid">
            {field('Full name', 'full_name', { full: true })}
            {field('Date of birth', 'date_of_birth', {}, { type: 'date' })}
            {select('Gender', 'gender', [{ v: 'male', l: 'Male' }, { v: 'female', l: 'Female' }, { v: 'other', l: 'Other' }])}
            {select('Category', 'category', CATEGORIES)}
            {field('Phone number', 'phone', {}, { inputMode: 'numeric', maxLength: 10 })}
            {field('Email', 'email', {}, { type: 'email' })}
            {field('Address', 'address_line', { full: true }, { placeholder: 'House no., street, area' })}
            {field('City', 'city')}
            {field('State', 'state')}
            {field('PIN code', 'pincode', {}, { inputMode: 'numeric', maxLength: 6 })}
          </div>
        )}

        {step === 1 && (
          <div className="form-grid">
            {field("Father's name", 'father_name')}
            {field("Mother's name", 'mother_name')}
            {field('Guardian phone number', 'guardian_phone', {}, { inputMode: 'numeric', maxLength: 10 })}
            {field('Guardian occupation', 'guardian_occupation', { required: false })}
          </div>
        )}

        {step === 2 && (
          <>
            <h3 className="card-title">10th standard</h3>
            <div className="form-grid">
              {field('School name', 'tenth_school')}
              {select('Board', 'tenth_board', BOARDS)}
              {field('Year of passing', 'tenth_year', {}, { type: 'number' })}
              {field('Percentage', 'tenth_percentage', {}, { type: 'number', step: '0.01' })}
            </div>
            <h3 className="card-title mt">12th standard / equivalent</h3>
            <div className="form-grid">
              {field('School / college name', 'twelfth_school')}
              {select('Board', 'twelfth_board', BOARDS)}
              {field('Year of passing', 'twelfth_year', {}, { type: 'number' })}
              {field('Percentage', 'twelfth_percentage', {}, { type: 'number', step: '0.01' })}
            </div>
            <h3 className="card-title mt">Previous academic information</h3>
            <div className="form-grid">
              {field('Previous institution (if any)', 'previous_institution', { required: false, full: true })}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <p className="muted mb">Upload clear scans. Allowed: PDF, JPG, PNG up to 2 MB. Fields marked * are required.</p>
            <DocumentUploader application={app} documents={docs} editable onChange={() => loadDocs(app.id)} />
          </>
        )}

        {step === 4 && (
          <div className="review">
            <h3 className="card-title">Review your application</h3>
            <dl className="detail-grid">
              <div><dt>Course</dt><dd>{course.name}</dd></div>
              <div><dt>Name</dt><dd>{form.full_name}</dd></div>
              <div><dt>Date of birth</dt><dd>{form.date_of_birth}</dd></div>
              <div><dt>Phone / email</dt><dd>{form.phone} · {form.email}</dd></div>
              <div><dt>Address</dt><dd>{form.address_line}, {form.city}, {form.state} {form.pincode}</dd></div>
              <div><dt>Parents</dt><dd>{form.father_name} &amp; {form.mother_name}</dd></div>
              <div><dt>10th</dt><dd>{form.tenth_school} · {form.tenth_board} · {form.tenth_year} · {form.tenth_percentage}%</dd></div>
              <div><dt>12th</dt><dd>{form.twelfth_school} · {form.twelfth_board} · {form.twelfth_year} · {form.twelfth_percentage}%</dd></div>
            </dl>
            <h4 className="mt">Documents</h4>
            <ul className="doc-summary">
              {DOC_TYPES.map((t) => {
                const d = docs.find((x) => x.doc_type === t.key);
                return <li key={t.key}><span>{t.label}</span>{d ? <DocBadge status={d.status} /> : <span className="muted">{t.required ? 'Missing' : 'Not provided'}</span>}</li>;
              })}
            </ul>
            <p className="muted">After you submit, you cannot edit the application unless the admission office asks for changes.</p>
          </div>
        )}

        <div className="form-actions between">
          <div>
            {step > 0 && <button className="btn btn-outline" onClick={() => setStep(step - 1)} disabled={busy}><ArrowLeft size={16} /> Back</button>}
          </div>
          <div className="row-actions">
            {app && <button className="btn btn-ghost" onClick={saveAndExit} disabled={busy}><Save size={16} /> Save & exit</button>}
            {step < 4 ? (
              <button className="btn btn-primary" onClick={next} disabled={busy}>{busy ? <Spinner size={16} /> : null} Save & continue <ArrowRight size={16} /></button>
            ) : (
              <button className="btn btn-primary" onClick={() => setConfirming(true)} disabled={busy}><Send size={16} /> Submit application</button>
            )}
          </div>
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Submit application?"
          message="Please make sure all details and documents are correct. You will not be able to edit them after submitting."
          confirmText="Yes, submit"
          loading={busy}
          onConfirm={submit}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
