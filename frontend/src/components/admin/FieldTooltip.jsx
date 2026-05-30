import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { colors } from '../ui';

export default function FieldTooltip({ text }) {
  const [open, setOpen] = useState(false);

  if (!text) return null;

  return (
    <span className="relative inline-flex ml-1 align-middle">
      <button
        type="button"
        aria-label="Help"
        className={`text-[#D4AF37] hover:opacity-80 transition ${colors.textMuted}`}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-52 px-3 py-2 rounded-xl text-[10px] leading-snug font-medium bg-[#121214] text-[#F3F4F6] border border-[#2A2A30] shadow-xl pointer-events-none"
        >
          {text}
        </span>
      )}
    </span>
  );
}
