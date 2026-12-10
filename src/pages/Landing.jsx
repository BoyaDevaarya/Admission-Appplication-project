import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap, UserPlus, BookOpen, UploadCloud, Clock, ShieldCheck, Bell, FileCheck, ArrowRight, CheckCircle2, Star, Users, Award, Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import Img from '../components/Img';
import { IMAGES, courseImage } from '../lib/images';

const FEATURES = [
  { icon: UploadCloud, title: 'Upload documents online', text: 'Submit certificates securely from your phone or laptop. No queues, no photocopies.' },
  { icon: Clock, title: 'Track every step', text: 'See whether your application is submitted, under review, approved or needs action.' },
  { icon: Bell, title: 'Instant updates', text: 'Get a notification the moment a document is verified or your admission is decided.' },
  { icon: ShieldCheck, title: 'Private and secure', text: 'Only you and the admission office can see your application and documents.' },
];

const STEPS = [
  { icon: UserPlus, title: 'Create an account', text: 'Register with your email and phone number.' },
  { icon: BookOpen, title: 'Choose a course', text: 'Check eligibility and seats, then click Apply.' },
  { icon: FileCheck, title: 'Fill the form & upload', text: 'Complete a short multi-step form and add your certificates.' },
  { icon: CheckCircle2, title: 'Get your decision', text: 'Track progress and receive approval updates online.' },
];

const STATS = [
  { icon: Users, value: '10,000+', label: 'Students enrolled' },
  { icon: BookOpen, value: '50+', label: 'Programmes' },
  { icon: Award, value: '98%', label: 'Satisfaction' },
  { icon: Clock, value: '24h', label: 'Average review time' },
];

const REVIEWS = [
  { name: 'Ananya R.', course: 'B.Sc Computer Science', text: 'I uploaded everything from my phone and got my approval in two days. No more standing in queues.' },
  { name: 'Karthik M.', course: 'B.Com Honours', text: 'The tracking timeline told me exactly what was pending. I always knew what to do next.' },
  { name: 'Fatima S.', course: 'BBA', text: 'Clean, fast and simple. The document notifications saved me so many trips to the office.' },
];

export default function Landing() {
  const { session, profile } = useAuth();
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    supabase.from('courses').select('*').eq('is_active', true).order('name').limit(6).then(({ data }) => setCourses(data || []));
  }, []);

  const portal = profile?.role === 'admin' ? '/admin' : '/student';

  return (
    <div className="landing">
      <header className="land-nav">
        <Link to="/" className="auth-brand"><span className="brand-mark"><GraduationCap size={20} /></span> EduConnect</Link>
        <nav className="land-links">
          <a href="#courses">Courses</a>
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#stories">Stories</a>
        </nav>
        <div className="land-actions">
          {session ? (
            <Link to={portal} className="btn btn-primary">Open my portal</Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">Log in</Link>
              <Link to="/register" className="btn btn-primary">Apply now</Link>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <Img src={IMAGES.hero} alt="" className="hero-bg" fetchpriority="high" />
        <div className="hero-shade" />
        <div className="hero-inner">
          <div className="hero-text">
            <span className="eyebrow"><Sparkles size={14} /> Admissions open for 2027</span>
            <h1>Your future campus is <em>one application</em> away.</h1>
            <p>Apply to your course, upload documents and follow your application from submission to approval, all in one place.</p>
            <div className="hero-cta">
              <Link to={session ? portal : '/register'} className="btn btn-accent btn-lg">Start your application <ArrowRight size={18} /></Link>
              <a href="#courses" className="btn btn-glass btn-lg">Browse courses</a>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="glass-card">
              <p className="glass-title">Application status</p>
              <div className="mock-row"><span className="mock-dot done" /> Application submitted</div>
              <div className="mock-row"><span className="mock-dot done" /> Documents verified</div>
              <div className="mock-row"><span className="mock-dot amber" /> Under review</div>
              <div className="mock-row dim"><span className="mock-dot" /> Admission decision</div>
            </div>
            <div className="glass-card float-chip"><CheckCircle2 size={20} /> Admission approved</div>
          </div>
        </div>
      </section>

      <section className="stats-strip">
        {STATS.map(({ icon: Icon, value, label }) => (
          <div className="strip-item" key={label}>
            <span className="strip-icon"><Icon size={20} /></span>
            <div><strong>{value}</strong><small>{label}</small></div>
          </div>
        ))}
      </section>

      <section id="courses" className="land-section">
        <span className="eyebrow dark">Programmes</span>
        <h2>Courses open for admission</h2>
        <p className="section-sub">Pick the programme that fits you. Seats are updated live.</p>
        {courses.length === 0 ? (
          <p className="muted">Courses will appear here once the admission office adds them.</p>
        ) : (
          <div className="course-grid">
            {courses.map((c) => (
              <div className="card course-card has-photo" key={c.id}>
                <div className="course-photo">
                  <Img src={courseImage(c)} alt={c.name} />
                  <div className="course-top"><span className="chip chip-solid">{c.duration}</span></div>
                </div>
                <h3>{c.name}</h3>
                <p className="muted clamp">{c.description}</p>
                <div className="course-foot">
                  <small className="seats">{Math.max(c.total_seats - c.filled_seats, 0)} seats left</small>
                  <Link to={session ? `/student/apply/${c.id}` : '/register'} className="link">Apply <ArrowRight size={14} /></Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section id="how" className="land-section band split">
        <div className="split-photo">
          <Img src={IMAGES.students} alt="Students studying together" />
          <div className="photo-badge"><Star size={16} /> Rated 4.9 by students</div>
        </div>
        <div>
          <span className="eyebrow dark">Simple process</span>
          <h2>How it works</h2>
          <div className="steps-list">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <div className="step-row" key={title}>
                <span className="step-no">{i + 1}</span>
                <div><h4>{title}</h4><p className="muted">{text}</p></div>
                <Icon size={20} className="step-icon" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="land-section">
        <span className="eyebrow dark">Why EduConnect</span>
        <h2>Built to remove the paperwork</h2>
        <div className="feature-grid">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div className="card feature" key={title}>
              <div className="stat-icon tone-blue"><Icon size={22} /></div>
              <h4>{title}</h4>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="stories" className="land-section band">
        <span className="eyebrow dark">Student stories</span>
        <h2>Loved by applicants</h2>
        <div className="review-grid">
          {REVIEWS.map((r) => (
            <figure className="card review" key={r.name}>
              <div className="stars">{[...Array(5)].map((_, i) => <Star key={i} size={16} fill="currentColor" />)}</div>
              <blockquote>“{r.text}”</blockquote>
              <figcaption><span className="avatar">{r.name[0]}</span><div><strong>{r.name}</strong><small>{r.course}</small></div></figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <Img src={IMAGES.cta} alt="" className="cta-bg" />
        <div className="cta-shade" />
        <div className="cta-inner">
          <h2>Ready to start your journey?</h2>
          <p>Create your account in a minute and apply to your dream course today.</p>
          <Link to={session ? portal : '/register'} className="btn btn-accent btn-lg">Create your account <ArrowRight size={18} /></Link>
        </div>
      </section>

      <footer className="land-footer">
        <span>© {new Date().getFullYear()} EduConnect – Smart Admission Portal</span>
        <Link to="/admin/login" className="link">Admin login</Link>
      </footer>
    </div>
  );
}
