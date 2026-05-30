import React, { useState } from 'react';
import { clubPhotos, resolveMediaUrl } from '../utils/clubMedia';
import { colors } from './ui';

export default function ClubGallery({ club }) {
  const photos = clubPhotos(club).map(resolveMediaUrl);
  const [index, setIndex] = useState(0);

  if (!photos.length) {
    return (
      <div className={`h-48 rounded-2xl border ${colors.cardBorder} bg-gray-100 dark:bg-[#1A1A1E] flex items-center justify-center`}>
        <span className={`text-xs ${colors.textMuted}`}>—</span>
      </div>
    );
  }

  if (photos.length === 1) {
    return (
      <div className="relative h-48 rounded-2xl overflow-hidden border border-gray-200 dark:border-[#1F1F23]">
        <img src={photos[0]} alt={club.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      </div>
    );
  }

  const prev = () => setIndex((i) => (i === 0 ? photos.length - 1 : i - 1));
  const next = () => setIndex((i) => (i + 1) % photos.length);

  return (
    <div className="space-y-2">
      <div className="relative h-48 rounded-2xl overflow-hidden border border-gray-200 dark:border-[#1F1F23]">
        <img src={photos[index]} alt={club.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white text-sm font-bold"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white text-sm font-bold"
            >
              ›
            </button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
              {photos.map((_, i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${i === index ? 'bg-[#D4AF37]' : 'bg-white/40'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="grid grid-cols-4 gap-1.5">
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition ${
                i === index ? 'border-[#D4AF37]' : 'border-transparent opacity-70'
              }`}
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
