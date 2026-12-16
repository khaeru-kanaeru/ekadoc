import React, {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import { Manpower } from '../types';

export interface IndexedManpower {
  mp: Manpower;
  namaLower: string;
  nikLower: string;
  lineLower: string;
}

export interface MpIndexBundle {
  indexed: IndexedManpower[];
  exactByName: Map<string, Manpower>;
  exactByNik: Map<string, Manpower>;
}

export function buildMpIndex(mpDatabase: Manpower[]): MpIndexBundle {
  const indexed: IndexedManpower[] = new Array(mpDatabase.length);
  const exactByName = new Map<string, Manpower>();
  const exactByNik = new Map<string, Manpower>();

  for (let i = 0; i < mpDatabase.length; i++) {
    const mp = mpDatabase[i];
    const namaLower = mp.nama.trim().toLowerCase();
    const nikLower = mp.nik.trim().toLowerCase();
    const lineLower = (mp.lineDetail ?? '').trim().toLowerCase();

    indexed[i] = { mp, namaLower, nikLower, lineLower };

    if (namaLower && !exactByName.has(namaLower)) {
      exactByName.set(namaLower, mp);
    }
    if (nikLower && !exactByNik.has(nikLower)) {
      exactByNik.set(nikLower, mp);
    }
  }

  return { indexed, exactByName, exactByNik };
}

export function filterMpIndex(
  indexed: IndexedManpower[],
  rawQuery: string,
  limit = 35
): { items: Manpower[]; totalMatches: number; hasMore: boolean } {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    const slice = indexed.slice(0, limit).map((item) => item.mp);
    return {
      items: slice,
      totalMatches: indexed.length,
      hasMore: indexed.length > limit,
    };
  }

  const prefixMatches: Manpower[] = [];
  const containsMatches: Manpower[] = [];
  let totalMatches = 0;

  for (let i = 0; i < indexed.length; i++) {
    const entry = indexed[i];
    if (entry.namaLower.startsWith(q) || entry.nikLower.startsWith(q)) {
      totalMatches++;
      if (prefixMatches.length < limit) {
        prefixMatches.push(entry.mp);
      }
    } else if (
      entry.namaLower.includes(q) ||
      entry.nikLower.includes(q) ||
      entry.lineLower.includes(q)
    ) {
      totalMatches++;
      if (prefixMatches.length + containsMatches.length < limit) {
        containsMatches.push(entry.mp);
      }
    }
  }

  const items =
    prefixMatches.length >= limit
      ? prefixMatches.slice(0, limit)
      : prefixMatches.concat(containsMatches).slice(0, limit);

  return {
    items,
    totalMatches,
    hasMore: totalMatches > items.length,
  };
}

interface SearchableMpInputProps {
  value: string;
  indexedMp: IndexedManpower[];
  onChangeText: (text: string) => void;
  onSelectMp: (mp: Manpower) => void;
  placeholder?: string;
  className?: string;
  compact?: boolean;
  minDropdownWidth?: number;
}

interface DropdownCoords {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

const SearchableMpInputInner: React.FC<SearchableMpInputProps> = ({
  value,
  indexedMp,
  onChangeText,
  onSelectMp,
  placeholder = 'Cari / ketik nama MP...',
  className = '',
  compact = false,
  minDropdownWidth = 280,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);

  const deferredQuery = useDeferredValue(value);

  const { items, totalMatches, hasMore } = useMemo(() => {
    if (!isOpen) {
      return { items: [] as Manpower[], totalMatches: 0, hasMore: false };
    }
    return filterMpIndex(indexedMp, deferredQuery, 35);
  }, [isOpen, indexedMp, deferredQuery]);

  const updatePosition = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(rect.width, minDropdownWidth);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 230 && rect.top > 240;
    const maxLeft = Math.max(8, window.innerWidth - width - 12);
    const left = Math.min(Math.max(8, rect.left), maxLeft);
    const top = openUpward ? rect.top - 4 : rect.bottom + 4;
    setCoords({ top, left, width, openUpward });
  }, [minDropdownWidth]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const handleReposition = () => updatePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    setActiveIdx(0);
  }, [deferredQuery, isOpen]);

  const handlePick = (mp: Manpower) => {
    onSelectMp(mp);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length > 0) {
        setActiveIdx((prev) => (prev + 1) % items.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length > 0) {
        setActiveIdx((prev) => (prev - 1 + items.length) % items.length);
      }
    } else if (e.key === 'Enter') {
      if (items.length > 0 && items[activeIdx]) {
        e.preventDefault();
        handlePick(items[activeIdx]);
      } else {
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative w-full">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onFocus={() => {
          setIsOpen(true);
          updatePosition();
        }}
        onBlur={() => {
          setTimeout(() => setIsOpen(false), 140);
        }}
        onChange={(e) => {
          onChangeText(e.target.value);
          if (!isOpen) setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className={`${className} ${!compact && value ? 'pr-8' : ''}`}
      />
      {!compact && value && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Bersihkan nama"
          onMouseDown={(e) => {
            e.preventDefault();
            onChangeText('');
            inputRef.current?.focus();
            setIsOpen(true);
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {isOpen &&
        coords &&
        indexedMp.length > 0 &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: coords.openUpward ? undefined : coords.top,
              bottom: coords.openUpward
                ? window.innerHeight - coords.top
                : undefined,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
            }}
            className="bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden text-xs"
          >
            <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Search className="w-3 h-3 text-slate-400" />
                {totalMatches === 0
                  ? 'Tidak ditemukan di database MP'
                  : hasMore
                    ? `Menampilkan ${items.length} dari ${totalMatches} MP`
                    : `${totalMatches} MP cocok`}
              </span>
              {hasMore && (
                <span className="text-[10px] text-slate-400">
                  Ketik nama/NIK untuk persempit
                </span>
              )}
            </div>

            {items.length > 0 ? (
              <ul className="max-h-56 overflow-y-auto divide-y divide-slate-100 m-0 p-0 list-none">
                {items.map((mp, i) => {
                  const isActive = i === activeIdx;
                  return (
                    <li
                      key={`${mp.nik}-${mp.nama}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handlePick(mp);
                      }}
                      onMouseEnter={() => setActiveIdx(i)}
                      className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-900'
                          : 'bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-medium truncate">{mp.nama}</span>
                      <span className="font-ui-mono text-[11px] text-slate-500 shrink-0">
                        {mp.nik}
                        {mp.lineDetail ? ` · ${mp.lineDetail}` : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-3 py-2.5 text-[11px] text-slate-500">
                Tidak ada yang cocok — Anda tetap bisa melanjutkan dengan ketikan manual.
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

export const SearchableMpInput = memo(SearchableMpInputInner);
