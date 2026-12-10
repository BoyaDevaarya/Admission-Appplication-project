import { Loader2 } from 'lucide-react';

export function Spinner({ size = 18 }) {
  return <Loader2 size={size} className="spin" aria-label="Loading" />;
}

export function PageLoader({ text = 'Loading…' }) {
  return (
    <div className="page-loader">
      <Spinner size={30} />
      <p>{text}</p>
    </div>
  );
}
