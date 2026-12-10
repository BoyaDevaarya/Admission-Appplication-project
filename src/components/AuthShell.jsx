import { Link } from 'react-router-dom';
import { GraduationCap, Quote } from 'lucide-react';
import Img from './Img';

export default function AuthShell({ image, quote, who, icon: Icon = GraduationCap, brand = 'EduConnect', wide = false, children }) {
  return (
    <div className="auth-split">
      <aside className="auth-photo">
        <Img src={image} alt="" className="auth-photo-img" />
        <div className="auth-photo-shade" />
        <div className="auth-photo-copy">
          <Link to="/" className="auth-brand light"><span className="brand-mark"><Icon size={20} /></span> {brand}</Link>
          <div>
            <Quote size={30} className="auth-quote-icon" />
            <p className="auth-quote">{quote}</p>
            <small>{who}</small>
          </div>
        </div>
      </aside>
      <main className="auth-form-side">
        <div className={`auth-panel ${wide ? 'auth-panel-wide' : ''}`}>
          <Link to="/" className="auth-brand mobile-only"><span className="brand-mark"><Icon size={20} /></span> {brand}</Link>
          {children}
        </div>
      </main>
    </div>
  );
}
