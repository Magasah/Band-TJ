import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImagePlus, X, Upload } from 'lucide-react';
import { uploadFiles } from '../../api';
import { resolveMediaUrl } from '../../utils/clubMedia';
import { colors } from '../ui';

export default function PhotoDropzone({ photos = [], onChange, adminHeaders, onToast, lang, max = 4 }) {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const slotsLeft = max - photos.filter(Boolean).length;

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).slice(0, slotsLeft);
    if (!files.length) return;

    setUploading(true);
    try {
      const data = await uploadFiles(files, adminHeaders);
      const merged = [...photos.filter(Boolean), ...(data.paths || [])].slice(0, max);
      while (merged.length < max) merged.push('');
      onChange(merged);
      onToast?.(t('admin.photosUploaded', { count: data.count }), 'success');
    } catch (e) {
      onToast?.(e.message || t('common.offline'), 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt = (idx) => {
    const next = [...photos];
    next.splice(idx, 1);
    while (next.length < max) next.push('');
    onChange(next.slice(0, max));
  };

  const filled = photos.filter(Boolean);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1">
        <span className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>{t('admin.photos')}</span>
        <span className={`text-[10px] ${colors.textMuted}`}>({filled.length}/{max})</span>
      </div>

      {filled.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {filled.map((url, i) => (
            <div key={`${url}-${i}`} className="relative aspect-video rounded-xl overflow-hidden border border-[#D4AF37]/30">
              <img src={resolveMediaUrl(url)} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="absolute top-1 right-1 p-1 rounded-lg bg-black/60 text-white hover:bg-red-600 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {slotsLeft > 0 && (
        <div
          role="button"
          tabIndex={0}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          className={`flex flex-col items-center justify-center gap-2 py-8 rounded-2xl border-2 border-dashed cursor-pointer transition ${
            dragOver
              ? 'border-[#D4AF37] bg-[#D4AF37]/10'
              : `${colors.cardBorder} hover:border-[#D4AF37]/60`
          }`}
        >
          {uploading ? (
            <Upload className="w-8 h-8 text-[#D4AF37] animate-pulse" />
          ) : (
            <ImagePlus className="w-8 h-8 text-[#D4AF37]" />
          )}
          <p className={`text-xs font-semibold ${colors.text}`}>{t('admin.dropPhotos')}</p>
          <p className={`text-[10px] ${colors.textMuted}`}>{t('admin.dropPhotosHint')}</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
