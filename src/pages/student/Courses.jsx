import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, Users, GraduationCap, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { friendlyError } from '../../lib/utils';
import { StatusBadge } from '../../components/StatusBadge';
import { PageLoader } from '../../components/Loader';
import EmptyState, { ErrorState } from '../../components/EmptyState';
import Img from '../../components/Img';
import { courseImage } from '../../lib/images';

export default function Courses() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState(null);
  const [mine, setMine] = useState({});
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const [c, a] = await Promise.all([
      supabase.from('courses').select('*').eq('is_active', true).order('name'),
      supabase.from('applications').select('id, course_id, status').eq('student_id', user.id),
    ]);
    if (c.error || a.error) return setError(friendlyError(c.error || a.error));
    setCourses(c.data);
    setMine(Object.fromEntries(a.data.map((x) => [x.course_id, x])));
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(
    () => (courses || []).filter((c) => `${c.name} ${c.code}`.toLowerCase().includes(query.toLowerCase())),
    [courses, query]
  );

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!courses) return <PageLoader />;

  return (
    <>
      <div className="page-header">
        <div><h1>Available courses</h1><p className="muted">Check the eligibility, then apply.</p></div>
        <div className="search-box"><Search size={16} /><input placeholder="Search courses" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      </div>

      {filtered.length === 0 ? (
        <div className="card"><EmptyState icon={BookOpen} title="No courses found" text={query ? 'Try a different search.' : 'The admission office has not published any courses yet.'} /></div>
      ) : (
        <div className="course-grid">
          {filtered.map((c) => {
            const left = Math.max(c.total_seats - c.filled_seats, 0);
            const existing = mine[c.id];
            return (
              <div className="card course-card has-photo" key={c.id}>
                <div className="course-photo">
                  <Img src={courseImage(c)} alt={c.name} />
                  <div className="course-top"><span className="chip chip-solid">{c.code}</span>{existing && <StatusBadge status={existing.status} />}</div>
                </div>
                <h3>{c.name}</h3>
                <p className="muted">{c.description}</p>
                <div className="course-meta">
                  <span><Clock size={15} /> {c.duration}</span>
                  <span><Users size={15} /> {left} of {c.total_seats} seats left</span>
                </div>
                <p className="eligibility"><GraduationCap size={15} /> <span><strong>Eligibility:</strong> {c.eligibility || 'See college prospectus'}</span></p>
                {existing ? (
                  ['draft', 'documents_pending'].includes(existing.status) ? (
                    <button className="btn btn-primary btn-block" onClick={() => navigate(`/student/apply/${c.id}`)}>Continue application</button>
                  ) : (
                    <button className="btn btn-outline btn-block" onClick={() => navigate('/student/tracking')}>Track application</button>
                  )
                ) : (
                  <button className="btn btn-primary btn-block" disabled={left === 0} onClick={() => navigate(`/student/apply/${c.id}`)}>
                    {left === 0 ? 'No seats available' : 'Apply now'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
