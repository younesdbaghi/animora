import { useState } from 'react';
import { Trees } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
}

export function MediaImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
}: MediaImageProps) {
  const [errored, setErrored] = useState(false);

  if (errored || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#102D27] via-[#0B211D] to-[#222725] text-[#F7F4ED]/80 p-6 text-center ${className}`}
      >
        <Trees className="w-8 h-8 text-[#C6A56B] mb-2" strokeWidth={1.5} />
        <span className="font-serif text-sm tracking-wide">{fallbackTitle || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
