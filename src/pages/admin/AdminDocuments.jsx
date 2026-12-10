import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { friendlyError } from '../../lib/utils';
import DocVerifyTable from '../../components/DocVerifyTable';
import { PageLoader } from '../../components/Loader';
import { ErrorState } from '../../components/EmptyState';

const TABS = [['pending', 'Pending'], ['verified', 'Verified'], ['rejected', 'Rejected'], ['', 'All']];

export default function AdminDocuments() {
  const [tab, setTab] = useState('pending');
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    let q = supabase.from('documents')
      .select('*, application:applications(application_no, status), student:profiles!documents_student_id_fkey(full_name)')
      .order('updated_at', { ascending: false }).limit(200);
    if (tab) q = q.eq('status', tab);
    const { data, error: err } = await q;
    if (err) setError(friendlyError(err));
    else setDocs(data);
  }, [tab]);

  useEffect(() => { setDocs(null); load(); }, [load]);

  return (
    <>
      <div className="page-header"><div><h1>Document verification</h1><p className="muted">Preview each file, then verify it or reject it with a reason.</p></div></div>
      <div className="tabs">
        {TABS.map(([k, label]) => <button key={label} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      {error ? <ErrorState message={error} onRetry={load} /> : !docs ? <PageLoader /> : (
        <div className="card table-card"><DocVerifyTable documents={docs} onChanged={load} showStudent /></div>
      )}
    </>
  );
}
