import React from 'react';
import { useTranslation } from 'react-i18next';

// ─────────────────────────────────────────────
// Color token system - consistent in both themes
// Dark  → bg-[#0B0B0C] cards bg-[#121214]
// Light → bg-[#F4F5F7] cards bg-white
// ─────────────────────────────────────────────

export const colors = {
  pageBg: 'bg-[#F4F5F7] dark:bg-[#0B0B0C]',
  cardBg: 'bg-white dark:bg-[#121214]',
  cardBorder: 'border border-gray-200 dark:border-[#1F1F23]',
  text: 'text-gray-900 dark:text-[#F3F4F6]',
  textMuted: 'text-gray-500 dark:text-[#9CA3AF]',
  textGold: 'text-[#D4AF37]',
  inputBg: 'bg-gray-50 dark:bg-[#0B0B0C] border border-gray-300 dark:border-[#1F1F23] text-gray-900 dark:text-white focus:border-[#D4AF37] outline-none transition',
  divider: 'border-gray-200 dark:border-[#1F1F23]',
};

// ─── Reusable Components ─────────────────────

export function GoldButton({ children, onClick, type = 'button', className = '', disabled = false }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`gradient-gold text-[#0B0B0C] font-bold text-sm py-3.5 px-6 rounded-xl active:scale-95 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed w-full ${className}`}
    >
      {children}
    </button>
  );
}

export function OutlineButton({ children, onClick, type = 'button', className = '', active = false }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all active:scale-95 ${
        active
          ? 'gradient-gold text-[#0B0B0C] border-transparent'
          : `${colors.cardBg} ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '', onClick, ...rest }) {
  const interactive = typeof onClick === 'function';
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={interactive ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(e); } } : undefined}
      className={`${colors.cardBg} ${colors.cardBorder} rounded-2xl shadow-sm ${interactive ? 'cursor-pointer active:scale-[0.99] touch-manipulation' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function PageTitle({ children, subtitle }) {
  return (
    <div className="mb-4">
      <h2 className={`text-2xl font-extrabold tracking-tight ${colors.text}`}>{children}</h2>
      {subtitle && <p className={`text-xs mt-0.5 ${colors.textMuted}`}>{subtitle}</p>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const { t } = useTranslation();
  const map = {
    pending:   { label: t('booking.statusPending'),   cls: 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-500/20' },
    confirmed: { label: t('booking.statusConfirmed'), cls: 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/20' },
    cancelled: { label: t('booking.statusCancelled'), cls: 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-300 dark:border-red-500/20' },
    completed: { label: t('booking.statusCompleted'), cls: 'bg-sky-100 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border-sky-300 dark:border-sky-500/20' },
  };
  const cfg = map[status] || map.pending;
  return (
    <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function SectionLabel({ children }) {
  return <span className={`text-[10px] uppercase font-bold tracking-widest ${colors.textMuted}`}>{children}</span>;
}

export function Loader() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
      <span className={`text-sm ${colors.textMuted}`}>Загрузка...</span>
    </div>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 border text-sm font-medium ${
      toast.type === 'success'
        ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-300 dark:border-emerald-600/30 text-emerald-700 dark:text-emerald-300'
        : 'bg-red-50 dark:bg-red-950/90 border-red-300 dark:border-red-600/30 text-red-700 dark:text-red-300'
    }`}>
      {toast.message}
    </div>
  );
}
