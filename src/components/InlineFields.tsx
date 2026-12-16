import React, { useEffect, useRef } from 'react';
import { Calendar } from 'lucide-react';
import { formatIndonesianDate } from '../data/templates';

interface InlineDateInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export const InlineDateInput: React.FC<InlineDateInputProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const formatted = value ? formatIndonesianDate(value) : '';

  const handleOpenPicker = () => {
    const el = inputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
      } catch {
        // Fallback: native indicator click handles cross-origin iframes
      }
    }
  };

  return (
    <>
      <span
        title="Klik untuk memilih tanggal"
        className={`inline-input no-print relative inline-flex items-center justify-between gap-1.5 cursor-pointer whitespace-nowrap !w-auto min-w-[155px] pr-1.5 ${className}`}
      >
        <span
          className={`pointer-events-none select-none ${
            formatted ? 'text-black' : 'text-slate-400 italic'
          }`}
        >
          {formatted || 'Pilih tanggal...'}
        </span>
        <Calendar className="w-3.5 h-3.5 text-amber-700 shrink-0 pointer-events-none" />
        <input
          ref={inputRef}
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onClick={handleOpenPicker}
          aria-label="Pilih tanggal"
          className="date-picker-native"
        />
      </span>
      <span className="print-only whitespace-nowrap">
        {formatIndonesianDate(value)}
      </span>
    </>
  );
};

interface InlineTimeInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export const InlineTimeInput: React.FC<InlineTimeInputProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`inline-input no-print !w-auto ${className}`}
      />
      <span className="print-only">{value ? value : '......'}</span>
    </>
  );
};

interface InlineSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  printClassName?: string;
}

export const InlineSelect: React.FC<InlineSelectProps> = ({
  value,
  onChange,
  options,
  className = '',
  printClassName = '',
}) => {
  const selectedLabel =
    options.find((opt) => opt.value === value)?.label ?? value;

  return (
    <>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`inline-input no-print ${className}`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <span className={`print-only ${printClassName}`}>{selectedLabel}</span>
    </>
  );
};

interface AutoGrowTextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const AutoGrowTextarea: React.FC<AutoGrowTextareaProps> = ({
  value,
  onChange,
  placeholder,
  className = '',
}) => {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.style.height = 'auto';
      ref.current.style.height = `${Math.max(ref.current.scrollHeight, 60)}px`;
    }
  }, [value]);

  return (
    <>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`inline-textarea no-print w-full min-h-[60px] ${className}`}
      />
      <div className="print-only print-only-block whitespace-pre-wrap min-h-[60px] leading-[1.15]">
        {value}
      </div>
    </>
  );
};
