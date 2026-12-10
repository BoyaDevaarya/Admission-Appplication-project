import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { friendlyError, isEmail } from '../lib/utils';
import { Spinner } from '../components/Loader';
import Field from '../components/Field';
import AuthShell from '../components/AuthShell';
import { IMAGES } from '../lib/images';

export default function Login() {
  const { signIn, signOut, session, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!loading && session && profile) return <Navigate to={profile.role === 'admin' ? '/admin' : '/student'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isEmail(form.email)) return setError('Enter a valid email address.');
    if (!form.password) return setError('Enter your password.');
    setBusy(true);
    const { error: err } = await signIn(form.email.trim(), form.password);
    setBusy(false);
    if (err) return setError(friendlyError(err));
    toast.success('Welcome back!');
    navigate('/student');
  };

  return (
    <AuthShell image={IMAGES.authStudent} quote="Applying took me ten minutes, and I could see exactly where my application stood the whole time." who="Ananya R. · B.Sc Computer Science">
        <h2>Welcome back</h2>
        <p className="muted">Log in to continue your admission application.</p>
        <form onSubmit={submit} className="stack">
          <Field label="Email" required>
            <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
          </Field>
          <Field label="Password" required>
            <input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" />
          </Field>
          {error && <div className="alert alert-red">{error}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy && <Spinner size={16} />} Log in</button>
        </form>
        <p className="auth-foot">New here? <Link to="/register" className="link">Create a student account</Link></p>
        <p className="auth-foot"><Link to="/admin/login" className="link">Admin login</Link></p>
        {session && !profile && !loading && (
          <button className="btn btn-ghost btn-block" onClick={signOut}>Sign out of the current session</button>
        )}
    </AuthShell>
  );
}
