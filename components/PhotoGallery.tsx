'use client';
import { useState } from 'react';

interface Photo { url: string; caption: string | null }

export function PhotoGallery({ photos }: { photos: Photo[] }) {
  const [active, setActive] = useState<number | null>(null);
  if (!photos.length) return null;
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {photos.map((p, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            className="aspect-square overflow-hidden rounded border hover:opacity-90"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.caption ?? ''} className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
      {active !== null && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setActive(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[active].url} alt="" className="max-h-full max-w-full" />
        </div>
      )}
    </>
  );
}
