import React from 'react';
import { colors } from '../ui';

export default function SkeletonBookingRow() {
  return (
    <div className={`${colors.cardBg} ${colors.cardBorder} rounded-2xl p-4 animate-pulse space-y-3`}>
      <div className="flex justify-between">
        <div className="h-4 w-24 rounded bg-gray-200 dark:bg-[#1A1A1E]" />
        <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-[#1A1A1E]" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="h-8 rounded bg-gray-200 dark:bg-[#1A1A1E]" />
        <div className="h-8 rounded bg-gray-200 dark:bg-[#1A1A1E]" />
      </div>
    </div>
  );
}
