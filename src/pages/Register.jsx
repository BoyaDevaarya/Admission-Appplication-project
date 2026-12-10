import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { friendlyError, isEmail, isTenDigits } from '../lib/utils';
import { Spinner } from '../components/Loader';
import Field from '../components/Field';
import AuthShell from '../components/AuthShell';
import { IMAGES } from '../lib/images';

export default function Register() {
  const { signUp, session, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', dob: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [sentEmail, setSentEmail] = useState(false);

  if (!loading && session && profile) return <Navigate to={profile.role === 'admin' ? '/admin' : '/student'} replace />;

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  const validate = () => {
    const err = {};
    if (form.fullName.trim().length < 3) err.fullName = 'Enter your full name.';
    if (!isEmail(form.email)) err.email = 'Enter a valid email address.';
    if (!isTenDigits(form.phone)) err.phone = 'Enter a 10-digit phone number.';
    if (!form.dob) err.dob = 'Select your date of birth.';
    else if (new Date(form.dob) > new Date()) err.dob = 'Date of birth cannot be in the future.';
    if (form.password.length < 6) err.password = 'Password must be at least 6 characters.';
    if (form.password !== form.confirm) err.confirm = 'Passwords do not match.';
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    const { data, error } = await signUp({
      email: form.email.trim(), password: form.password, fullName: form.fullName.trim(), phone: form.phone.trim(), dob: form.dob,
    });
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    // Supabase returns no identities when the email is already registered.
    if (data.user && data.user.identities?.length === 0) return toast.error('An account with this email already exists. Please log in.');
    if (!data.session) return setSentEmail(true); // email confirmation is switched on
    toast.success('Account created!');
    navigate('/student');
  };

  if (sentEmail) {
    return (
      <AuthShell image={IMAGES.library} quote="Your future campus is one confirmation click away." who="EduConnect Admissions">
        <h2>Check your email</h2>
        <p className="muted">We sent a confirmation link to <strong>{form.email}</strong>. Click it, then log in.</p>
        <Link className="btn btn-primary btn-block" to="/login">Go to login</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide image={IMAGES.students} quote="Upload your certificates once, apply to as many courses as you like." who="Join thousands of students applying online">
        <h2>Create your student account</h2>
        <p className="muted">It takes a minute. You can apply to any course after signing up.</p>
        <form onSubmit={submit} className="form-grid">
          <Field label="Full name" required error={errors.fullName} full><input value={form.fullName} onChange={set('fullName')} placeholder="As per your certificates" /></Field>
          <Field label="Email" required error={errors.email}><input type="email" value={form.email} onChange={set('email')} /></Field>
          <Field label="Phone number" required error={errors.phone}><input inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} placeholder="10-digit mobile number" /></Field>
          <Field label="Date of birth" required error={errors.dob}><input type="date" value={form.dob} onChange={set('dob')} /></Field>
          <span />
          <Field label="Password" required error={errors.password}><input type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></Field>
          <Field label="Confirm password" required error={errors.confirm}><input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} /></Field>
          <button className="btn btn-primary btn-block field-full" disabled={busy}>{busy && <Spinner size={16} />} Create account</button>
        </form>
        <p className="auth-foot">Already registered? <Link to="/login" className="link">Log in</Link></p>
    </AuthShell>
  );
}
