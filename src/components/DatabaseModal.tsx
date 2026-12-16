import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Plus, RefreshCw, Search, X } from 'lucide-react';
import { DEFAULT_GSHEET_URL } from '../services/googleSheetMp';
import { Manpower } from '../types';
import { buildMpIndex, filterMpIndex } from './SearchableMpInput';

interface DatabaseModalProps {
  isOpen: boolean;
  mpDatabase: Manpower[];
  isSyncing: boolean;
  syncError: string | null;
  onRefreshFromSheet: () => void;
  onClose: () => void;
  onSaveDatabase: (nextDb: Manpower[]) => void;
}

export const DatabaseModal: React.FC<DatabaseModalProps> = ({
  isOpen,
  mpDatabase,
  isSyncing,
  syncError,
  onRefreshFromSheet,
  onClose,
  onSaveDatabase,
}) => {
  const [newNik, setNewNik] = useState('');
  const [newNama, setNewNama] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(80);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteNik, setConfirmDeleteNik] = useState<string | null>(null);
  const [pendingMpData, setPendingMpData] = useState<Manpower[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showManualTools, setShowManualTools] = useState(false);

  const deferredSearch = useDeferredValue(searchQuery);
  const mpIndexBundle = useMemo(() => buildMpIndex(mpDatabase), [mpDatabase]);

  useEffect(() => {
    setVisibleLimit(80);
  }, [deferredSearch, isOpen]);

  const { items: visibleRows, totalMatches, hasMore } = useMemo(() => {
    if (!isOpen) {
      return { items: [] as Manpower[], totalMatches: 0, hasMore: false };
    }
    return filterMpIndex(mpIndexBundle.indexed, deferredSearch, visibleLimit);
  }, [isOpen, mpIndexBundle.indexed, deferredSearch, visibleLimit]);

  if (!isOpen) return null;

  const handleAddMp = () => {
    const nik = newNik.trim();
    const nama = newNama.trim();
    if (!nik || !nama) {
      setErrorMsg('Peringatan: NIK dan Nama harus diisi.');
      return;
    }
    if (mpDatabase.some((mp) => mp.nik === nik)) {
      setErrorMsg('Peringatan: NIK sudah terdaftar.');
      return;
    }
    setErrorMsg(null);
    onSaveDatabase([...mpDatabase, { nik, nama }]);
    setNewNik('');
    setNewNama('');
  };

  const handleDeleteMp = (nik: string) => {
    onSaveDatabase(mpDatabase.filter((mp) => mp.nik !== nik));
    setConfirmDeleteNik(null);
  };

  const handlePreviewBulk = () => {
    const text = bulkText.trim();
    if (!text) return;

    const lines = text.split('\n');
    const parsed: Manpower[] = [];

    lines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) return;

      const parts = line.split('\t');
      if (parts.length >= 2) {
        const isNik0 = /^\d+$/.test(parts[0].replace(/\s/g, ''));
        const isNik1 = /^\d+$/.test(parts[1].replace(/\s/g, ''));
        if (isNik0) {
          parsed.push({
            nik: parts[0].trim().replace(/\s/g, ''),
            nama: parts[1].trim(),
          });
        } else if (isNik1) {
          parsed.push({
            nik: parts[1].trim().replace(/\s/g, ''),
            nama: parts[0].trim(),
          });
        }
      } else {
        const matchNikFirst = line.match(/^(\d{5,})\s+(.+)$/);
        const matchNameFirst = line.match(/^(.+?)\s+(\d{5,})$/);
        if (matchNikFirst) {
          parsed.push({
            nik: matchNikFirst[1].trim(),
            nama: matchNikFirst[2].trim(),
          });
        } else if (matchNameFirst) {
          parsed.push({
            nik: matchNameFirst[2].trim(),
            nama: matchNameFirst[1].trim(),
          });
        }
      }
    });

    if (parsed.length === 0) {
      setErrorMsg(
        'Format data tidak terdeteksi. Gunakan format [NIK] [Spasi/Tab] [Nama] atau sebaliknya (NIK minimal 5 digit angka).'
      );
      return;
    }

    setErrorMsg(null);
    setPendingMpData(parsed);
    setShowConfirmModal(true);
  };

  const handleRemovePending = (index: number) => {
    const next = pendingMpData.filter((_, i) => i !== index);
    setPendingMpData(next);
    if (next.length === 0) {
      setShowConfirmModal(false);
    }
  };

  const handleSaveBulk = () => {
    const existingNiks = new Set(mpDatabase.map((mp) => mp.nik));
    const additions: Manpower[] = [];
    pendingMpData.forEach((item) => {
      if (!existingNiks.has(item.nik)) {
        existingNiks.add(item.nik);
        additions.push(item);
      }
    });

    onSaveDatabase([...mpDatabase, ...additions]);
    setBulkText('');
    setPendingMpData([]);
    setShowConfirmModal(false);
  };

  if (showConfirmModal) {
    return (
      <div className="no-print fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-4">
        <div className="bg-white rounded-xl border border-slate-200 w-[520px] max-w-full max-h-[90vh] shadow-xl flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-ui-display m-0 text-base font-bold text-slate-900">
              Konfirmasi Data Ditemukan ({pendingMpData.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setPendingMpData([]);
                setShowConfirmModal(false);
              }}
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 flex flex-col overflow-hidden">
            <p className="text-xs text-slate-600 mb-3">
              Periksa daftar manpower yang berhasil dideteksi sebelum disimpan.
            </p>

            <div className="max-h-[300px] overflow-y-auto border border-slate-200 rounded-lg">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600">
                      NIK
                    </th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600">
                      Nama
                    </th>
                    <th className="px-3 py-2.5 text-center text-xs font-semibold text-slate-600 w-[76px]">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingMpData.map((item, idx) => (
                    <tr key={`${item.nik}-${idx}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-ui-mono text-xs text-slate-700">
                        {item.nik}
                      </td>
                      <td className="px-3 py-2 text-slate-900">{item.nama}</td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemovePending(idx)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs font-semibold px-2 py-1 rounded cursor-pointer"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-2.5 mt-5 justify-end">
              <button
                type="button"
                onClick={() => {
                  setPendingMpData([]);
                  setShowConfirmModal(false);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveBulk}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
              >
                Simpan Data
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="no-print fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-4">
      <div className="bg-white rounded-xl border border-slate-200 w-[700px] max-w-full max-h-[90vh] shadow-xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-ui-display m-0 text-base font-bold text-slate-900">
              Database Manpower (MP)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span>Google Sheets</span>
              <span aria-hidden="true">·</span>
              <span>Employee ID & Employee Name</span>
              <span aria-hidden="true">·</span>
              <span className="font-ui-mono font-medium text-slate-700">
                {mpDatabase.length} data
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setConfirmDeleteNik(null);
              onClose();
            }}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col flex-1 overflow-hidden gap-4">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <a
              href={DEFAULT_GSHEET_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Buka Google Sheets Sumber
            </a>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefreshFromSheet}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                />
                {isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Google Sheet'}
              </button>
              <button
                type="button"
                onClick={() => setShowManualTools((prev) => !prev)}
                className="inline-flex items-center gap-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold px-3 py-1.5 rounded-lg text-xs cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {showManualTools ? 'Tutup Input Manual' : 'Tambah Manual'}
              </button>
            </div>
          </div>

          {(syncError || errorMsg) && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {errorMsg || syncError}
            </div>
          )}

          {showManualTools && (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNik}
                  onChange={(e) => setNewNik(e.target.value)}
                  placeholder="Ketik NIK..."
                  className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:border-blue-600 text-xs bg-white font-ui-mono"
                />
                <input
                  type="text"
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddMp();
                  }}
                  placeholder="Ketik Nama..."
                  className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:border-blue-600 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddMp}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-3.5 py-1.5 rounded-lg text-xs cursor-pointer shrink-0"
                >
                  Tambah
                </button>
              </div>

              <div className="border-t border-slate-200 pt-2.5">
                <p className="text-xs font-semibold mb-1.5 text-slate-700">
                  Smart Paste (Import Tambahan Lokal)
                </p>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  rows={3}
                  placeholder={
                    'Contoh Paste:\n00606250005   Tio Rifansyah\nBudi Santoso  0011223344'
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-600 font-ui-mono text-xs bg-white resize-y"
                />
                <button
                  type="button"
                  onClick={handlePreviewBulk}
                  className="w-full mt-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold py-2 px-3 rounded-lg text-xs cursor-pointer transition-colors"
                >
                  Pratinjau Data
                </button>
              </div>
            </div>
          )}

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau NIK..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-blue-600 text-sm text-slate-900"
            />
          </div>

          {/* Data Table */}
          <div className="flex-1 overflow-y-auto border border-slate-200 rounded-lg min-h-[220px]">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600 sticky top-0 bg-slate-50 w-[170px]">
                    NIK (Employee ID)
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600 sticky top-0 bg-slate-50">
                    Nama (Employee Name)
                  </th>
                  <th className="px-3 py-2.5 text-center text-xs font-semibold text-slate-600 sticky top-0 bg-slate-50 w-[104px]">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isSyncing && mpDatabase.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-8 text-center text-slate-500 text-sm"
                    >
                      Mengambil data manpower dari Google Sheets...
                    </td>
                  </tr>
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-8 text-center text-slate-400 text-sm"
                    >
                      {searchQuery
                        ? 'Tidak ada manpower yang cocok dengan pencarian.'
                        : 'Belum ada data manpower.'}
                    </td>
                  </tr>
                ) : (
                  <>
                    {visibleRows.map((mp) => (
                      <tr key={mp.nik} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 font-ui-mono text-xs text-slate-700">
                          {mp.nik}
                        </td>
                        <td className="px-3 py-2 text-slate-900 text-[13px]">
                          {mp.nama}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {confirmDeleteNik === mp.nik ? (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteMp(mp.nik)}
                                className="bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold px-2 py-1 rounded cursor-pointer"
                              >
                                Ya
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteNik(null)}
                                className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-semibold px-2 py-1 rounded cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteNik(mp.nik)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs font-semibold px-2.5 py-1 rounded cursor-pointer transition-colors"
                            >
                              Hapus
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {hasMore && (
                      <tr>
                        <td colSpan={3} className="px-3 py-2.5 text-center bg-slate-50">
                          <button
                            type="button"
                            onClick={() => setVisibleLimit((prev) => prev + 80)}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                          >
                            Tampilkan 80 data berikutnya ({visibleRows.length} / {totalMatches})
                          </button>
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
