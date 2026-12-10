import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabaseClient';
import { friendlyError } from '../../lib/utils';
import Field from '../../components/Field';
import { ConfirmDialog, Modal } from '../../components/Modal';
import { PageLoader, Spinner } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';

const EMPTY = { code: '', name: '', description: '', eligibility: '', duration: '', total_seats: 60, is_active: true };

export default function AdminCourses() {
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // course object or EMPTY
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    const { data, error: err } = await supabase.from('courses').select('*').order('name');
    if (err) setError(friendlyError(err));
    else setCourses(data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const f = editing;
    if (!f.code.trim() || !f.name.trim() || !f.duration.trim()) return toast.error('Code, name and duration are required.');
    if (Number(f.total_seats) < 0 || Number.isNaN(Number(f.total_seats))) return toast.error('Seats must be 0 or more.');
    setBusy(true);
    const payload = {
      code: f.code.trim().toUpperCase(), name: f.name.trim(), description: f.description || null, eligibility: f.eligibility || null,
      duration: f.duration.trim(), total_seats: Number(f.total_seats), is_active: f.is_active,
    };
    const { error: err } = f.id ? await supabase.from('courses').update(payload).eq('id', f.id) : await supabase.from('courses').insert(payload);
    setBusy(false);
    if (err) return toast.error(err.code === '23505' ? 'A course with this code already exists.' : friendlyError(err));
    toast.success(f.id ? 'Course updated' : 'Course added');
    setEditing(null);
    load();
  };

  const remove = async () => {
    const { error: err } = await supabase.from('courses').delete().eq('id', deleting.id);
    setDeleting(null);
    if (err) return toast.error(err.code === '23503' ? 'This course has applications. Deactivate it instead of deleting.' : friendlyError(err));
    toast.success('Course deleted');
    load();
  };

  const set = (k) => (e) => setEditing((c) => ({ ...c, [k]: e.target.value }));

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!courses) return <PageLoader />;

  return (
    <>
      <div className="page-header">
        <div><h1>Course management</h1><p className="muted">Add programmes, set seats and control availability.</p></div>
        <button className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}><Plus size={16} /> Add course</button>
      </div>

      {courses.length === 0 ? (
        <div className="card"><EmptyState icon={BookOpen} title="No courses yet" text="Add your first course so students can apply." /></div>
      ) : (
        <div className="card table-card"><div className="table-wrap">
          <table className="table">
            <thead><tr><th>Course</th><th>Duration</th><th>Seats (filled / total)</th><th>Status</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong><small className="block muted">{c.code}</small></td>
                  <td>{c.duration}</td>
                  <td>{c.filled_seats} / {c.total_seats}</td>
                  <td><span className={`badge ${c.is_active ? 'badge-green' : 'badge-grey'}`}>{c.is_active ? 'Open' : 'Closed'}</span></td>
                  <td className="right"><div className="row-actions">
                    <button className="icon-btn" title="Edit" onClick={() => setEditing({ ...c })}><Pencil size={16} /></button>
                    <button className="icon-btn bad" title="Delete" onClick={() => setDeleting(c)}><Trash2 size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Edit course' : 'Add course'} onClose={() => setEditing(null)} wide
          footer={<>
            <button className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={save} disabled={busy}>{busy && <Spinner size={16} />} Save course</button>
          </>}>
          <div className="form-grid">
            <Field label="Course code" required><input value={editing.code} onChange={set('code')} placeholder="e.g. BCA" /></Field>
            <Field label="Duration" required><input value={editing.duration} onChange={set('duration')} placeholder="e.g. 3 Years" /></Field>
            <Field label="Course name" required full><input value={editing.name} onChange={set('name')} /></Field>
            <Field label="Description" full><textarea rows={3} value={editing.description || ''} onChange={set('description')} /></Field>
            <Field label="Eligibility criteria" full><textarea rows={2} value={editing.eligibility || ''} onChange={set('eligibility')} /></Field>
            <Field label="Total seats" required><input type="number" min="0" value={editing.total_seats} onChange={set('total_seats')} /></Field>
            <Field label="Admissions">
              <select value={editing.is_active ? 'open' : 'closed'} onChange={(e) => setEditing((c) => ({ ...c, is_active: e.target.value === 'open' }))}>
                <option value="open">Open</option><option value="closed">Closed</option>
              </select>
            </Field>
          </div>
        </Modal>
      )}
      {deleting && <ConfirmDialog title="Delete course?" message={`"${deleting.name}" will be removed permanently.`} confirmText="Delete" danger onConfirm={remove} onCancel={() => setDeleting(null)} />}
    </>
  );
}
