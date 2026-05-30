import React from 'react';

export default function SkeletonSlotGrid({ count = 9 }) {
  return (
    <div className="grid grid-cols-3 gap-2 mt-2 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-12 rounded-xl bg-gray-200 dark:bg-[#1A1A1E]"
        />
      ))}
    </div>
  );
}
