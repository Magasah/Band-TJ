import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { colors, Card } from './ui';

const STAFF = ['admin', 'superadmin'];

export default function ProtectedRoute({ role, allow = STAFF, children, fallback = null }) {
  const allowed = Array.isArray(allow) ? allow.includes(role) : role === allow;

  if (allowed) return children;
  if (fallback) return fallback;

  return (
    <Card className="p-8 text-center">
      <div className="w-12 h-12 mx-auto rounded-full bg-red-100 dark:bg-red-950/40 flex items-center justify-center mb-3">
        <ShieldAlert className="w-6 h-6 text-red-500 dark:text-red-400" />
      </div>
      <p className={`text-sm font-bold ${colors.text}`}>Доступ запрещён</p>
      <p className={`text-xs mt-1 ${colors.textMuted}`}>Этот раздел доступен только администраторам.</p>
    </Card>
  );
}
