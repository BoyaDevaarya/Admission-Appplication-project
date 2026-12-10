import { useEffect, useState } from 'react';
import { Pencil, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { emptyToNull, friendlyError, isTenDigits, toNumberOrNull } from '../../lib/utils';
import Field from '../../components/Field';
import { Spinner } from '../../components/Loader';

const FIELDS = ['full_name', 'phone', 'date_of_birth', 'gender', 'address_line', 'city', 'state', 'pincode', 'last_qualification', 'school_name', 'passing_year', 'percentage'];

export default function Profile() {
  const { profile, refreshProfile } = useAuth();
  const [form, setForm] = useState({});
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const reset = () => setForm(Object.fromEntries(FIELDS.map((f) => [f, profile[f] ?? ''])));
  useEffect(reset, [profile]); // eslint-disable-line react-hooks/exhaustive-deps

  const bind = (name) => ({
    value: form[name] ?? '',
    disabled: !editing,
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  const save = async (e) => {
    e.preventDefault();
    if (form.full_name.trim().length < 3) return toast.error('Enter your full name.');
    if (form.phone && !isTenDigits(form.phone)) return toast.error('Phone number must be 10 digits.');
    if (form.pincode && !/^\d{6}$/.test(form.pincode)) return toast.error('PIN code must be 6 digits.');
    if (form.percentage !== '' && (form.percentage < 0 || form.percentage > 100)) return toast.error('Percentage must be between 0 and 100.');
    setBusy(true);
    const payload = {
      full_name: form.full_name.trim(),
      phone: emptyToNull(form.phone), date_of_birth: emptyToNull(form.date_of_birth), gender: emptyToNull(form.gender),
      address_line: emptyToNull(form.address_line), city: emptyToNull(form.city), state: emptyToNull(form.state), pincode: emptyToNull(form.pincode),
      last_qualification: emptyToNull(form.last_qualification), school_name: emptyToNull(form.school_name),
      passing_year: toNumberOrNull(form.passing_year), percentage: toNumberOrNull(form.percentage),
    };
    const { error } = await supabase.from('profiles').update(payload).eq('id', profile.id);
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    await refreshProfile();
    toast.success('Profile updated');
    setEditing(false);
  };

  return (
    <>
      <div className="page-header">
        <div><h1>My profile</h1><p className="muted">Keep your details up to date. They pre-fill your application form.</p></div>
        {!editing && <button className="btn btn-primary" onClick={() => setEditing(true)}><Pencil size={16} /> Edit profile</button>}
      </div>
      <form className="card" onSubmit={save}>
        <h3 className="card-title">Personal information</h3>
        <div className="form-grid">
          <Field label="Full name" required><input {...bind('full_name')} /></Field>
          <Field label="Email"><input value={profile.email} disabled /></Field>
          <Field label="Phone number"><input inputMode="numeric" maxLength={10} {...bind('phone')} /></Field>
          <Field label="Date of birth"><input type="date" {...bind('date_of_birth')} /></Field>
          <Field label="Gender">
            <select {...bind('gender')}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select>
          </Field>
        </div>

        <h3 className="card-title mt">Address</h3>
        <div className="form-grid">
          <Field label="Address" full><input {...bind('address_line')} placeholder="House no., street, area" /></Field>
          <Field label="City"><input {...bind('city')} /></Field>
          <Field label="State"><input {...bind('state')} /></Field>
          <Field label="PIN code"><input inputMode="numeric" maxLength={6} {...bind('pincode')} /></Field>
        </div>

        <h3 className="card-title mt">Academic information</h3>
        <div className="form-grid">
          <Field label="Last qualification"><input {...bind('last_qualification')} placeholder="e.g. 12th (Science)" /></Field>
          <Field label="School / college"><input {...bind('school_name')} /></Field>
          <Field label="Year of passing"><input type="number" min="1990" max="2100" {...bind('passing_year')} /></Field>
          <Field label="Percentage"><input type="number" step="0.01" min="0" max="100" {...bind('percentage')} /></Field>
        </div>

        {editing && (
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => { reset(); setEditing(false); }}><X size={16} /> Cancel</button>
            <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner size={16} /> : <Save size={16} />} Save changes</button>
          </div>
        )}
      </form>
    </>
  );
}
