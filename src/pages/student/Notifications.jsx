import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { formatDate, friendlyError } from '../../lib/utils';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

export default function Notifications() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const { data, error: err } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (err) setError(friendlyError(err));
    else setItems(data);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const markRead = async (n) => {
    if (n.is_read) return;
    setItems((list) => list.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    await supabase.from('notifications').update({ is_read: true }).eq('id', n.id);
  };

  const markAll = async () => {
    const { error: err } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    if (err) return toast.error(friendlyError(err));
    load();
  };

  const remove = async (id) => {
    const { error: err } = await supabase.from('notifications').delete().eq('id', id);
    if (err) return toast.error(friendlyError(err));
    setItems((list) => list.filter((x) => x.id !== id));
  };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!items) return <PageLoader />;

  return (
    <>
      <div className="page-header">
        <div><h1>Notifications</h1><p className="muted">Updates about your application and announcements.</p></div>
        {items.some((n) => !n.is_read) && <button className="btn btn-outline" onClick={markAll}><CheckCheck size={16} /> Mark all as read</button>}
      </div>
      {items.length === 0 ? (
        <div className="card"><EmptyState icon={Bell} title="You are all caught up" text="New updates will appear here." /></div>
      ) : (
        <div className="card notif-list">
          {items.map((n) => (
            <div key={n.id} className={`notif ${n.is_read ? '' : 'unread'}`} onClick={() => markRead(n)}>
              <span className="notif-dot" />
              <div className="notif-body">
                <strong>{n.title}</strong>
                <p className="muted">{n.message}</p>
                <small className="muted">{formatDate(n.created_at, true)}</small>
              </div>
              <button className="icon-btn bad" title="Delete" onClick={(e) => { e.stopPropagation(); remove(n.id); }}><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
