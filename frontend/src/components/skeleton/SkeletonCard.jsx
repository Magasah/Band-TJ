import React from 'react';
import { colors } from '../ui';

export default function SkeletonCard() {
  return (
    <div className={`${colors.cardBg} ${colors.cardBorder} rounded-2xl overflow-hidden shadow-sm animate-pulse`}>
      <div className="h-44 bg-gray-200 dark:bg-[#1A1A1E]" />
      <div className="p-4 space-y-3">
        <div className="h-4 w-2/3 rounded-lg bg-gray-200 dark:bg-[#1A1A1E]" />
        <div className="h-3 w-full rounded-lg bg-gray-200 dark:bg-[#1A1A1E]" />
        <div className="h-3 w-4/5 rounded-lg bg-gray-200 dark:bg-[#1A1A1E]" />
        <div className="h-8 w-full rounded-lg bg-gray-200 dark:bg-[#1A1A1E] mt-2" />
      </div>
    </div>
  );
}
