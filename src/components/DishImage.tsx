import React, { useState } from 'react';
import { Fish } from 'lucide-react';

interface DishImageProps {
  src: string;
  alt: string;
  className?: string;
}

export const DishImage: React.FC<DishImageProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B8E9A]/15 via-[#E3F6F8] to-[#F59E0B]/15 text-[#0B252E] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Fish className="w-8 h-8 text-[#0B8E9A] mb-2" />
        <span className="text-xs font-semibold line-clamp-2 max-w-[16ch]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
