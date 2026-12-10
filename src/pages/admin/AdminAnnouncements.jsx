import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { formatDate, friendlyError } from '../../lib/utils';
import Field from '../../components/Field';
import { ConfirmDialog } from '../../components/Modal';
import { PageLoader, Spinner } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

export default function AdminAnnouncements() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState({ title: '', body: '' });
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const { data, error: err } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
    if (err) setError(friendlyError(err));
    else setItems(data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const publish = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) return toast.error('Add a title and a message.');
    setBusy(true);
    const { error: err } = await supabase.from('announcements').insert({ title: form.title.trim(), body: form.body.trim(), created_by: user.id });
    setBusy(false);
    if (err) return toast.error(friendlyError(err));
    toast.success('Announcement published to all students');
    setForm({ title: '', body: '' });
    load();
  };

  const toggle = async (a) => {
    const { error: err } = await supabase.from('announcements').update({ is_active: !a.is_active }).eq('id', a.id);
    if (err) return toast.error(friendlyError(err));
    load();
  };

  const remove = async () => {
    const { error: err } = await supabase.from('announcements').delete().eq('id', deleting.id);
    setDeleting(null);
    if (err) return toast.error(friendlyError(err));
    toast.success('Announcement deleted');
    load();
  };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!items) return <PageLoader />;

  return (
    <>
      <div className="page-header"><div><h1>Announcements</h1><p className="muted">Messages appear on every student dashboard and in their notifications.</p></div></div>
      <div className="two-col">
        <form className="card stack" onSubmit={publish}>
          <h3 className="card-title">New announcement</h3>
          <Field label="Title" required><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Message" required><textarea rows={5} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
          <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner size={16} /> : <Send size={16} />} Publish</button>
        </form>
        <div className="card">
          <h3 className="card-title">Published</h3>
          {items.length === 0 ? <EmptyState icon={Megaphone} title="No announcements" text="Your announcements will be listed here." /> : items.map((a) => (
            <div className="list-item" key={a.id}>
              <div className="row-between"><strong>{a.title}</strong>
                <div className="row-actions">
                  <button className={`badge ${a.is_active ? 'badge-green' : 'badge-grey'} badge-btn`} onClick={() => toggle(a)} title="Click to show or hide">{a.is_active ? 'Visible' : 'Hidden'}</button>
                  <button className="icon-btn bad" onClick={() => setDeleting(a)} title="Delete"><Trash2 size={16} /></button>
                </div>
              </div>
              <p className="muted">{a.body}</p>
              <small className="muted">{formatDate(a.created_at, true)}</small>
            </div>
          ))}
        </div>
      </div>
      {deleting && <ConfirmDialog title="Delete announcement?" message={`"${deleting.title}" will be removed.`} confirmText="Delete" danger onConfirm={remove} onCancel={() => setDeleting(null)} />}
    </>
  );
}
