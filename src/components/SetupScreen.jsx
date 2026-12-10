import { Database } from 'lucide-react';

export default function SetupScreen() {
  return (
    <div className="auth-page">
      <div className="card auth-card" style={{ maxWidth: 560 }}>
        <div className="empty-icon"><Database size={26} /></div>
        <h2>Connect Supabase to continue</h2>
        <ol className="setup-list">
          <li>Open the file <code>.env</code> in the project root.</li>
          <li>Paste your <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (Supabase → Project Settings → API).</li>
          <li>Stop the dev server (Ctrl + C) and run <code>npm run dev</code> again.</li>
        </ol>
        <p className="muted">Also run <code>supabase/schema.sql</code> in the Supabase SQL Editor – see README.md.</p>
      </div>
    </div>
  );
}
