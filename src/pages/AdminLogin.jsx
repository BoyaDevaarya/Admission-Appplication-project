import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { friendlyError, isEmail } from '../lib/utils';
import { Spinner } from '../components/Loader';
import Field from '../components/Field';
import AuthShell from '../components/AuthShell';
import { IMAGES } from '../lib/images';

export default function AdminLogin() {
  const { signIn, signOut, session, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!loading && session && profile?.role === 'admin') return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isEmail(form.email) || !form.password) return setError('Enter your admin email and password.');
    setBusy(true);
    const { data, error: err } = await signIn(form.email.trim(), form.password);
    if (err) {
      setBusy(false);
      return setError(friendlyError(err));
    }
    // Check the role stored in the database. Students are signed out again.
    const { data: p } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
    if (p?.role !== 'admin') {
      await signOut();
      setBusy(false);
      return setError('This account does not have administrator access.');
    }
    setBusy(false);
    toast.success('Welcome, administrator');
    navigate('/admin');
  };

  return (
    <AuthShell icon={ShieldCheck} brand="EduConnect Admin" image={IMAGES.authAdmin} quote="Review, verify and approve applications from one clean console." who="Admission office console">
        <h2>Administrator login</h2>
        <p className="muted">Only authorised staff can access the admin console.</p>
        <form onSubmit={submit} className="stack">
          <Field label="Admin email" required>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Password" required>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          {error && <div className="alert alert-red">{error}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy && <Spinner size={16} />} Log in as admin</button>
        </form>
        <p className="auth-foot"><Link to="/login" className="link">Student login</Link></p>
    </AuthShell>
  );
}
