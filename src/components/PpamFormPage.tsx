import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { Manpower, PpamPayload } from '../types';
import { BanshuLogoMark } from './BanshuLogoMark';
import { buildMpIndex, filterMpIndex } from './SearchableMpInput';

interface PpamFormPageProps {
  pageNumber?: number;
  mpDatabase: Manpower[];
  customLogo: string | null;
  onLogoUpload: (dataUrl: string) => void;
  onDelete?: () => void;
  payload: PpamPayload;
  onChangePayload?: (updater: (prev: PpamPayload) => PpamPayload) => void;
  hidePageBar?: boolean;
}

function formatCompactDate(val: string): string {
  const trimmed = val.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return trimmed;
}

interface CompactCellInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  align?: 'left' | 'center';
  isDate?: boolean;
}

const CompactCellInput: React.FC<CompactCellInputProps> = ({
  value,
  onChange,
  placeholder = '',
  align = 'left',
  isDate = false,
}) => {
  const displayVal = isDate ? formatCompactDate(value) : value;
  return (
    <div className="flex-1 min-w-0 flex items-center">
      <input
        type={isDate ? 'date' : 'text'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`ppam-cell-input no-print ${
          align === 'center' ? 'text-center' : 'text-left'
        }`}
      />
      <span
        className={`print-only w-full text-[8.3pt] leading-[1.2] ${
          align === 'center' ? 'text-center' : 'text-left'
        }`}
      >
        {displayVal || '\u00A0'}
      </span>
    </div>
  );
};

export const PpamFormPage: React.FC<PpamFormPageProps> = ({
  pageNumber = 1,
  mpDatabase,
  customLogo,
  onLogoUpload,
  onDelete,
  payload,
  onChangePayload,
  hidePageBar = false,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [showDibuatDropdown, setShowDibuatDropdown] = useState(false);

  const mpIndexBundle = useMemo(() => buildMpIndex(mpDatabase), [mpDatabase]);
  const deferredDibuat = useDeferredValue(payload.dibuatOleh);

  const filteredDibuatMp = useMemo(() => {
    if (!showDibuatDropdown) return [];
    return filterMpIndex(mpIndexBundle.indexed, deferredDibuat, 25).items;
  }, [showDibuatDropdown, mpIndexBundle.indexed, deferredDibuat]);

  const updateField = <K extends keyof PpamPayload>(
    key: K,
    value: PpamPayload[K]
  ) => {
    onChangePayload?.((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLogoUpload(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleSparePartCondition = (choice: 'baru' | 'bekas') => {
    updateField(
      'sparePartCondition',
      payload.sparePartCondition === choice ? '' : choice
    );
  };

  const toggleHasilStatus = (status: 'OK' | 'NG') => {
    updateField('hasilStatus', payload.hasilStatus === status ? '' : status);
  };

  return (
    <div className="page-wrapper">
      {!hidePageBar && (
        <div className="page-bar no-print">
          <div className="text-xs font-medium text-slate-600 flex items-center gap-2">
            <span className="font-ui-mono text-slate-500">
              Halaman {pageNumber}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>Form PPAM (FRM-EXP-PRD-019 REV. 00)</span>
          </div>
          {onDelete && (
            <button
              type="button"
              className="btn-delete-page"
              onClick={onDelete}
            >
              Hapus Halaman
            </button>
          )}
        </div>
      )}

      <div className="a4-page ppam-page" data-orientation="portrait">
        {/* Top-Right Document Code Tab sitting directly above outer frame */}
        <div className="ppam-doc-tab">FRM-EXP-PRD-019 REV. 00</div>

        {/* Main Outer Bordered Frame */}
        <div className="ppam-outer-box">
          {/* HEADER BAND */}
          <div className="border-b border-black px-2.5 pt-1.5 pb-2 shrink-0">
            <div className="flex items-center gap-1.5 mb-1">
              <div
                title="Klik untuk ganti logo perusahaan"
                onClick={() => logoInputRef.current?.click()}
                className="cursor-pointer inline-flex items-center shrink-0"
              >
                {customLogo ? (
                  <img
                    src={customLogo}
                    alt="Logo Perusahaan"
                    className="w-[22px] h-[22px] object-contain"
                  />
                ) : (
                  <BanshuLogoMark className="w-[22px] h-[22px]" />
                )}
              </div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden no-print"
                onChange={handleLogoFileChange}
              />
              <span className="text-[7.6pt] font-semibold tracking-[0.02em] text-black uppercase">
                PT BANSHU ELECTRIC INDONESIA
              </span>
            </div>

            <div className="text-center font-bold text-[10.8pt] tracking-[0.02em] text-black uppercase">
              PERMINTAAN PERBAIKAN / PEMBUATAN ALAT / MESIN
            </div>
          </div>

          {/* BLOCK 1A: 8 Metadata Rows + Diketahui/Dibuat (Left 42%) | URAIAN PERMINTAAN / PROBLEM (Right 58%) */}
          <div className="flex border-b border-black shrink-0">
            {/* Left 42% */}
            <div className="w-[42%] border-r border-black flex flex-col">
              <table className="w-full border-collapse text-[8.2pt]">
                <tbody>
                  <tr className="border-b border-black">
                    <td className="w-[106px] px-1.5 py-[3.5px] whitespace-nowrap">
                      Nama Alat / Mesin
                    </td>
                    <td className="w-[8px] py-[3.5px]">:</td>
                    <td className="pr-1.5 py-[2px]">
                      <CompactCellInput
                        value={payload.namaAlatMesin}
                        onChange={(v) => updateField('namaAlatMesin', v)}
                        placeholder="Nama alat / mesin..."
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="px-1.5 py-[3.5px] whitespace-nowrap">
                      No Seri Alat / Mesin
                    </td>
                    <td className="py-[3.5px]">:</td>
                    <td className="pr-1.5 py-[2px]">
                      <CompactCellInput
                        value={payload.noSeriAlatMesin}
                        onChange={(v) => updateField('noSeriAlatMesin', v)}
                        placeholder="No. seri..."
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="px-1.5 py-[3.5px] whitespace-nowrap">
                      No.BEI Alat / Mesin
                    </td>
                    <td className="py-[3.5px]">:</td>
                    <td className="pr-1.5 py-[2px]">
                      <CompactCellInput
                        value={payload.noBeiAlatMesin}
                        onChange={(v) => updateField('noBeiAlatMesin', v)}
                        placeholder="No. BEI..."
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="px-1.5 py-[3.5px] whitespace-nowrap">
                      Bagian Line / Shift
                    </td>
                    <td className="py-[3.5px]">:</td>
                    <td className="pr-1.5 py-[2px]">
                      <CompactCellInput
                        value={payload.bagianLineShift}
                        onChange={(v) => updateField('bagianLineShift', v)}
                        placeholder="Contoh: Export / Shift 1"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="px-1.5 py-[3.5px] whitespace-nowrap">
                      DIBUAT
                    </td>
                    <td className="py-[3.5px]">:</td>
                    <td className="pr-1.5 py-[2px]">
                      <div className="autocomplete-wrapper">
                        <input
                          type="text"
                          value={payload.dibuatOleh}
                          onFocus={() => setShowDibuatDropdown(true)}
                          onBlur={() =>
                            setTimeout(() => setShowDibuatDropdown(false), 150)
                          }
                          onChange={(e) =>
                            updateField('dibuatOleh', e.target.value)
                          }
                          placeholder="Nama pembuat..."
                          className="ppam-cell-input no-print"
                        />
                        <span className="print-only text-[8.2pt]">
                          {payload.dibuatOleh || '\u00A0'}
                        </span>
                        {showDibuatDropdown && filteredDibuatMp.length > 0 && (
                          <ul className="autocomplete-list no-print">
                            {filteredDibuatMp.map((mp) => (
                              <li
                                key={`ppam-dibuat-${mp.nik}`}
                                onMouseDown={() => {
                                  onChangePayload?.((prev) => ({
                                    ...prev,
                                    dibuatOleh: mp.nama,
                                    bagianLineShift:
                                      prev.bagianLineShift ||
                                      mp.lineDetail ||
                                      '',
                                  }));
                                  setShowDibuatDropdown(false);
                                }}
                                className="flex items-center justify-between gap-2"
                              >
                                <span className="truncate">{mp.nama}</span>
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {mp.nik}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="px-1.5 py-[3.5px] whitespace-nowrap">
                      Tanggal
                    </td>
                    <td className="py-[3.5px]">:</td>
                    <td className="pr-1.5 py-[2px]">
                      <CompactCellInput
                        value={payload.tanggal}
                        onChange={(v) => updateField('tanggal', v)}
                        isDate
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="px-1.5 py-[3.5px] whitespace-nowrap">Jam</td>
                    <td className="py-[3.5px]">:</td>
                    <td className="pr-1.5 py-[2px]">
                      <CompactCellInput
                        value={payload.jam}
                        onChange={(v) => updateField('jam', v)}
                        placeholder="08:00"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="px-1.5 py-[3.5px] whitespace-nowrap">
                      No. Dok.
                    </td>
                    <td className="py-[3.5px]">:</td>
                    <td className="pr-1.5 py-[2px]">
                      <CompactCellInput
                        value={payload.noDok}
                        onChange={(v) => updateField('noDok', v)}
                        placeholder="Nomor dokumen..."
                      />
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Diketahui | Dibuat Sign-off Box (Blank for wet-ink signature) */}
              <div className="grid grid-cols-2 flex-1">
                <div className="border-r border-black flex flex-col">
                  <div className="h-[58px] px-1 pb-0.5 flex items-end justify-center">
                    <input
                      type="text"
                      value={payload.diketahuiPemohonNama}
                      onChange={(e) =>
                        updateField('diketahuiPemohonNama', e.target.value)
                      }
                      placeholder="Nama (opsional)"
                      className="ppam-cell-input no-print text-center !text-[7.6pt]"
                    />
                    {payload.diketahuiPemohonNama.trim() ? (
                      <span className="print-only text-center text-[7.8pt] font-semibold">
                        {payload.diketahuiPemohonNama}
                      </span>
                    ) : null}
                  </div>
                  <div className="border-t border-black text-center py-[2.5px] text-[8.2pt]">
                    Diketahui
                  </div>
                </div>
                <div className="flex flex-col">
                  <div className="h-[58px] px-1 pb-0.5 flex items-end justify-center">
                    <input
                      type="text"
                      value={payload.dibuatPemohonNama}
                      onChange={(e) =>
                        updateField('dibuatPemohonNama', e.target.value)
                      }
                      placeholder="Nama (opsional)"
                      className="ppam-cell-input no-print text-center !text-[7.6pt]"
                    />
                    {payload.dibuatPemohonNama.trim() ? (
                      <span className="print-only text-center text-[7.8pt] font-semibold">
                        {payload.dibuatPemohonNama}
                      </span>
                    ) : null}
                  </div>
                  <div className="border-t border-black text-center py-[2.5px] text-[8.2pt]">
                    Dibuat
                  </div>
                </div>
              </div>
            </div>

            {/* Right 58%: URAIAN PERMINTAAN / PROBLEM */}
            <div className="w-[58%] flex flex-col p-1.5">
              <div className="text-[8.3pt] text-black mb-1 shrink-0">
                URAIAN PERMINTAAN / PROBLEM
              </div>
              <div className="flex-1 min-h-[210px] flex flex-col">
                <textarea
                  value={payload.uraianPermintaan}
                  onChange={(e) =>
                    updateField('uraianPermintaan', e.target.value)
                  }
                  placeholder="Jelaskan uraian permintaan perbaikan / pembuatan alat atau problem yang terjadi..."
                  className="ppam-cell-textarea no-print flex-1"
                />
                <div className="print-only print-only-block whitespace-pre-wrap text-[8.4pt] leading-[1.35] flex-1">
                  {payload.uraianPermintaan}
                </div>
              </div>
            </div>
          </div>

          {/* BLOCK 1B: DITERIMA (MTC) (Left 42%) | Tanggal & Jam Target Perbaikan (Right 58%) */}
          <div className="flex border-b border-black shrink-0 border-t-[2px] border-t-black">
            {/* Left 42%: DITERIMA (MTC) */}
            <div className="w-[42%] border-r border-black grid grid-cols-2">
              <div className="border-r border-black flex flex-col">
                <div className="border-b border-black px-1.5 py-1 flex-1 flex flex-col justify-between min-h-[38px]">
                  <div className="text-[8.1pt]">DITERIMA :</div>
                  <div className="text-center text-[8.2pt]">(MTC)</div>
                </div>
                <div className="border-b border-black px-1.5 py-[2.5px] flex items-center gap-1 text-[8.1pt]">
                  <span className="whitespace-nowrap">Tanggal :</span>
                  <CompactCellInput
                    value={payload.diterimaTanggal}
                    onChange={(v) => updateField('diterimaTanggal', v)}
                    isDate
                  />
                </div>
                <div className="px-1.5 py-[2.5px] flex items-center gap-1 text-[8.1pt]">
                  <span className="whitespace-nowrap">Jam :</span>
                  <CompactCellInput
                    value={payload.diterimaJam}
                    onChange={(v) => updateField('diterimaJam', v)}
                    placeholder="08:30"
                  />
                </div>
              </div>
              <div className="flex flex-col">
                <div className="flex-1 min-h-[58px] px-1 pb-0.5 flex items-end justify-center">
                  <input
                    type="text"
                    value={payload.diterimaMtcNama}
                    onChange={(e) =>
                      updateField('diterimaMtcNama', e.target.value)
                    }
                    placeholder="Nama MTC (opsional)"
                    className="ppam-cell-input no-print text-center !text-[7.6pt]"
                  />
                  {payload.diterimaMtcNama.trim() ? (
                    <span className="print-only text-center text-[7.8pt] font-semibold">
                      {payload.diterimaMtcNama}
                    </span>
                  ) : null}
                </div>
                <div className="border-t border-black text-center py-[2.5px] text-[8.2pt]">
                  Diterima
                </div>
              </div>
            </div>

            {/* Right 58%: Tanggal & Jam Target Perbaikan */}
            <div className="w-[58%] p-1.5 flex flex-col">
              <div className="text-[8.2pt] text-black mb-1 shrink-0">
                Tanggal &amp; Jam Target Perbaikan
              </div>
              <div className="flex-1 flex flex-col">
                <textarea
                  value={payload.targetPerbaikan}
                  onChange={(e) =>
                    updateField('targetPerbaikan', e.target.value)
                  }
                  placeholder="Contoh: 23/12/2026 — 14:00 WIB"
                  className="ppam-cell-textarea no-print flex-1"
                />
                <div className="print-only print-only-block whitespace-pre-wrap text-[8.4pt] leading-[1.3]">
                  {payload.targetPerbaikan}
                </div>
              </div>
            </div>
          </div>

          {/* BLOCK 2: TINDAKAN PELAKSANAAN : */}
          <div className="border-b border-black shrink-0">
            <div className="border-b border-black px-1.5 py-[3.5px] text-[8.3pt] text-black">
              TINDAKAN PELAKSANAAN :
            </div>
            <div className="flex">
              {/* Left: Perbaikan Start/Finish Table */}
              <div className="w-[35%] border-r border-black">
                <table className="w-full border-collapse text-[8pt] table-fixed">
                  <colgroup><col className="w-[28%]" /><col className="w-[36%]" /><col className="w-[36%]" /></colgroup>
                  <tbody>
                    <tr className="border-b border-black">
                      <td
                        colSpan={3}
                        className="text-center py-[3px] text-[8.2pt]"
                      >
                        Perbaikan
                      </td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black text-center py-[3px]">
                        Waktu
                      </td>
                      <td className="border-r border-black text-center py-[3px]">
                        Start
                      </td>
                      <td className="text-center py-[3px]">Finish</td>
                    </tr>
                    <tr className="border-b border-black">
                      <td className="border-r border-black px-1.5 py-[4px]">
                        Tanggal
                      </td>
                      <td className="border-r border-black px-1 py-[2px]">
                        <CompactCellInput
                          value={payload.perbaikanStartTanggal}
                          onChange={(v) =>
                            updateField('perbaikanStartTanggal', v)
                          }
                          align="center"
                          isDate
                        />
                      </td>
                      <td className="px-1 py-[2px]">
                        <CompactCellInput
                          value={payload.perbaikanFinishTanggal}
                          onChange={(v) =>
                            updateField('perbaikanFinishTanggal', v)
                          }
                          align="center"
                          isDate
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="border-r border-black px-1.5 py-[4px]">
                        Jam
                      </td>
                      <td className="border-r border-black px-1 py-[2px]">
                        <CompactCellInput
                          value={payload.perbaikanStartJam}
                          onChange={(v) => updateField('perbaikanStartJam', v)}
                          placeholder="08:30"
                          align="center"
                        />
                      </td>
                      <td className="px-1 py-[2px]">
                        <CompactCellInput
                          value={payload.perbaikanFinishJam}
                          onChange={(v) => updateField('perbaikanFinishJam', v)}
                          placeholder="10:00"
                          align="center"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Right: PENYEBAB : */}
              <div className="w-[65%] p-1.5 flex flex-col">
                <div className="text-[8.2pt] text-black mb-1 shrink-0">
                  PENYEBAB :
                </div>
                <div className="flex-1 min-h-[68px] flex flex-col">
                  <textarea
                    value={payload.penyebab}
                    onChange={(e) => updateField('penyebab', e.target.value)}
                    placeholder="Uraikan analisa penyebab kerusakan..."
                    className="ppam-cell-textarea no-print flex-1"
                  />
                  <div className="print-only print-only-block whitespace-pre-wrap text-[8.3pt] leading-[1.3]">
                    {payload.penyebab}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* BLOCK 3: URAIAN PERBAIKAN (Left 56%) | PENGGANTI SPARE PART + Sign-Off (Right 44%) */}
          <div className="flex border-b border-black flex-[1.25] min-h-[210px]">
            {/* Left 56%: URAIAN PERBAIKAN : */}
            <div className="w-[56%] border-r border-black p-1.5 flex flex-col">
              <div className="text-[8.2pt] text-black mb-1 shrink-0">
                URAIAN PERBAIKAN :
              </div>
              <div className="flex-1 flex flex-col">
                <textarea
                  value={payload.uraianPerbaikan}
                  onChange={(e) =>
                    updateField('uraianPerbaikan', e.target.value)
                  }
                  placeholder="Tuliskan langkah perbaikan yang dilakukan..."
                  className="ppam-cell-textarea no-print flex-1"
                />
                <div className="print-only print-only-block whitespace-pre-wrap text-[8.4pt] leading-[1.35] flex-1">
                  {payload.uraianPerbaikan}
                </div>
              </div>
            </div>

            {/* Right 44%: PENGGANTI SPARE PART + Diketahui / Dikerjakan */}
            <div className="w-[44%] flex flex-col">
              <div className="flex-1 p-1.5 flex flex-col justify-between">
                <div className="text-[8.2pt] text-black mb-1 shrink-0">
                  PENGGANTI SPARE PART :
                </div>
                <div className="flex-1 flex flex-col min-h-[84px]">
                  <textarea
                    value={payload.penggantiSparePart}
                    onChange={(e) =>
                      updateField('penggantiSparePart', e.target.value)
                    }
                    placeholder="Nama / spesifikasi spare part yang diganti..."
                    className="ppam-cell-textarea no-print flex-1"
                  />
                  <div className="print-only print-only-block whitespace-pre-wrap text-[8.3pt] leading-[1.3] flex-1">
                    {payload.penggantiSparePart}
                  </div>
                </div>

                {/* Baru / Bekas Interactive Selector */}
                <div className="text-center pt-1.5 text-[8.5pt] flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSparePartCondition('baru')}
                    className={`ppam-choice-btn ${
                      payload.sparePartCondition === 'baru'
                        ? 'is-active'
                        : payload.sparePartCondition === 'bekas'
                        ? 'is-struck'
                        : ''
                    }`}
                  >
                    Baru
                  </button>
                  <span>/</span>
                  <button
                    type="button"
                    onClick={() => toggleSparePartCondition('bekas')}
                    className={`ppam-choice-btn ${
                      payload.sparePartCondition === 'bekas'
                        ? 'is-active'
                        : payload.sparePartCondition === 'baru'
                        ? 'is-struck'
                        : ''
                    }`}
                  >
                    Bekas
                  </button>
                </div>
              </div>

              {/* Diketahui | Dikerjakan Sign-Off Box */}
              <div className="border-t-[3px] border-double border-black grid grid-cols-2 shrink-0">
                <div className="border-r border-black flex flex-col">
                  <div className="h-[52px] px-1 pb-0.5 flex items-end justify-center">
                    <input
                      type="text"
                      value={payload.diketahuiPerbaikanNama}
                      onChange={(e) =>
                        updateField('diketahuiPerbaikanNama', e.target.value)
                      }
                      placeholder="Nama (opsional)"
                      className="ppam-cell-input no-print text-center !text-[7.6pt]"
                    />
                    {payload.diketahuiPerbaikanNama.trim() ? (
                      <span className="print-only text-center text-[7.8pt] font-semibold">
                        {payload.diketahuiPerbaikanNama}
                      </span>
                    ) : null}
                  </div>
                  <div className="border-t border-black text-center py-[2.5px] text-[8.2pt]">
                    Diketahui
                  </div>
                </div>
                <div className="flex flex-col">
                  <div className="h-[52px] px-1 pb-0.5 flex items-end justify-center">
                    <input
                      type="text"
                      value={payload.dikerjakanNama}
                      onChange={(e) =>
                        updateField('dikerjakanNama', e.target.value)
                      }
                      placeholder="Nama (opsional)"
                      className="ppam-cell-input no-print text-center !text-[7.6pt]"
                    />
                    {payload.dikerjakanNama.trim() ? (
                      <span className="print-only text-center text-[7.8pt] font-semibold">
                        {payload.dikerjakanNama}
                      </span>
                    ) : null}
                  </div>
                  <div className="border-t border-black text-center py-[2.5px] text-[8.2pt]">
                    Dikerjakan
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* BLOCK 4: VERIVIKASI : (exact spelling from physical form) */}
          <div className="flex-1 flex flex-col justify-between p-1.5 min-h-[155px]">
            <div className="flex-1 flex flex-col mb-2">
              <div className="text-[8.2pt] text-black mb-1 shrink-0">
                VERIVIKASI :
              </div>
              <div className="flex-1 min-h-[42px] flex flex-col">
                <textarea
                  value={payload.verifikasiCatatan}
                  onChange={(e) =>
                    updateField('verifikasiCatatan', e.target.value)
                  }
                  placeholder="Catatan hasil verifikasi alat / mesin setelah perbaikan..."
                  className="ppam-cell-textarea no-print flex-1"
                />
                <div className="print-only print-only-block whitespace-pre-wrap text-[8.3pt] leading-[1.3]">
                  {payload.verifikasiCatatan}
                </div>
              </div>
            </div>

            {/* Bottom Two Inner Boxes: KETERANGAN HASIL + OK/NG (Left) | Diketahui/Diperiksa (Right) */}
            <div className="flex items-end justify-between gap-4 px-1 pb-1 shrink-0">
              {/* Bottom-Left: KETERANGAN HASIL + OK / NG */}
              <div className="w-[55%] border border-black flex">
                <div className="flex-1 border-r border-black flex flex-col">
                  <div className="border-b border-black text-center py-[3px] text-[8.1pt]">
                    KETERANGAN HASIL
                  </div>
                  <div className="border-b border-black px-1.5 py-[3.5px] flex items-center gap-1 text-[8.1pt]">
                    <span className="whitespace-nowrap">Tanggal :</span>
                    <CompactCellInput
                      value={payload.verifikasiTanggal}
                      onChange={(v) => updateField('verifikasiTanggal', v)}
                      isDate
                    />
                  </div>
                  <div className="px-1.5 py-[3.5px] flex items-center gap-1 text-[8.1pt]">
                    <span className="whitespace-nowrap">Jam :</span>
                    <CompactCellInput
                      value={payload.verifikasiJam}
                      onChange={(v) => updateField('verifikasiJam', v)}
                      placeholder="10:30"
                    />
                  </div>
                </div>
                <div className="w-[94px] grid grid-cols-2 shrink-0">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleHasilStatus('OK')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleHasilStatus('OK');
                      }
                    }}
                    title="Klik untuk menandai hasil OK"
                    className="ppam-okng-cell border-r border-black flex items-center justify-center text-[9.5pt]"
                  >
                    <span
                      className={
                        payload.hasilStatus === 'OK'
                          ? 'inline-flex items-center justify-center w-[32px] h-[32px] rounded-full border-[1.8px] border-black font-bold'
                          : ''
                      }
                    >
                      OK
                    </span>
                  </div>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleHasilStatus('NG')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleHasilStatus('NG');
                      }
                    }}
                    title="Klik untuk menandai hasil NG"
                    className="ppam-okng-cell flex items-center justify-center text-[9.5pt]"
                  >
                    <span
                      className={
                        payload.hasilStatus === 'NG'
                          ? 'inline-flex items-center justify-center w-[32px] h-[32px] rounded-full border-[1.8px] border-black font-bold'
                          : ''
                      }
                    >
                      NG
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom-Right: Diketahui | Diperiksa */}
              <div className="w-[41%] border border-black grid grid-cols-2">
                <div className="border-r border-black flex flex-col">
                  <div className="h-[46px] px-1 pb-0.5 flex items-end justify-center">
                    <input
                      type="text"
                      value={payload.diketahuiVerifikasiNama}
                      onChange={(e) =>
                        updateField('diketahuiVerifikasiNama', e.target.value)
                      }
                      placeholder="Nama (opsional)"
                      className="ppam-cell-input no-print text-center !text-[7.6pt]"
                    />
                    {payload.diketahuiVerifikasiNama.trim() ? (
                      <span className="print-only text-center text-[7.8pt] font-semibold">
                        {payload.diketahuiVerifikasiNama}
                      </span>
                    ) : null}
                  </div>
                  <div className="border-t border-black text-center py-[2.5px] text-[8.2pt]">
                    Diketahui
                  </div>
                </div>
                <div className="flex flex-col">
                  <div className="h-[46px] px-1 pb-0.5 flex items-end justify-center">
                    <input
                      type="text"
                      value={payload.diperiksaVerifikasiNama}
                      onChange={(e) =>
                        updateField('diperiksaVerifikasiNama', e.target.value)
                      }
                      placeholder="Nama (opsional)"
                      className="ppam-cell-input no-print text-center !text-[7.6pt]"
                    />
                    {payload.diperiksaVerifikasiNama.trim() ? (
                      <span className="print-only text-center text-[7.8pt] font-semibold">
                        {payload.diperiksaVerifikasiNama}
                      </span>
                    ) : null}
                  </div>
                  <div className="border-t border-black text-center py-[2.5px] text-[8.2pt]">
                    Diperiksa
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
