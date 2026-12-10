import { useState } from 'react';

// Image with a graceful gradient fallback if the photo cannot load.
export default function Img({ src, alt = '', className = '', ...rest }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) return <div className={`img-fallback ${className}`} role="img" aria-label={alt} />;
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} {...rest} />;
}
