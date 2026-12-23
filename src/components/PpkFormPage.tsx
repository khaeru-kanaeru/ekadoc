import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { Manpower, PpkPayload } from '../types';
import { BanshuLogoMark } from './BanshuLogoMark';
import { buildMpIndex, filterMpIndex } from './SearchableMpInput';

interface PpkFormPageProps {
  pageNumber?: number;
  mpDatabase: Manpower[];
  customLogo: string | null;
  onLogoUpload: (dataUrl: string) => void;
  onDelete?: () => void;
  payload: PpkPayload;
  onChangePayload?: (updater: (prev: PpkPayload) => PpkPayload) => void;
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

interface RuledLineFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  isDate?: boolean;
}

const RuledLineField: React.FC<RuledLineFieldProps> = ({
  value,
  onChange,
  placeholder = '',
  className = '',
  isDate = false,
}) => {
  const displayVal = isDate ? formatCompactDate(value) : value;
  return (
    <div className={`ppk-ruled-slot min-w-0 ${className}`}>
      <input
        type={isDate ? 'date' : 'text'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="ppk-line-input no-print"
      />
      <span className="print-only w-full text-[7.5pt] leading-[1.15] px-0.5 truncate">
        {displayVal || '\u00A0'}
      </span>
    </div>
  );
};

interface ApprovalBoxProps {
  leftLabel: string;
  rightLabel: string;
  leftName: string;
  rightName: string;
  onChangeLeft: (value: string) => void;
  onChangeRight: (value: string) => void;
}

const PpkApprovalBox: React.FC<ApprovalBoxProps> = ({
  leftLabel,
  rightLabel,
  leftName,
  rightName,
  onChangeLeft,
  onChangeRight,
}) => (
  <div className="w-[196px] shrink-0">
    {/* Separate header box with small gap matching physical PPK scan */}
    <div className="border-[1.1px] border-black grid grid-cols-2 mb-[2px] text-[7.4pt]">
      <div className="border-r border-black text-center py-[1.5px]">
        {leftLabel}
      </div>
      <div className="text-center py-[1.5px]">{rightLabel}</div>
    </div>

    {/* Main wet-ink box + 2 ruled bottom strips */}
    <div className="border-[1.1px] border-black grid grid-cols-2">
      {/* Left column */}
      <div className="border-r border-black flex flex-col">
        <div className="h-[46px]" />
        <div className="border-t border-black h-[15px] px-0.5 flex items-center justify-center">
          <input
            type="text"
            value={leftName}
            onChange={(e) => onChangeLeft(e.target.value)}
            placeholder="Nama..."
            className="ppk-line-input no-print text-center !h-[13px] !text-[6.8pt]"
          />
          {leftName.trim() ? (
            <span className="print-only text-center text-[7pt] font-semibold truncate">
              {leftName}
            </span>
          ) : null}
        </div>
        <div className="border-t border-black h-[13px]" />
      </div>

      {/* Right column */}
      <div className="flex flex-col">
        <div className="h-[46px]" />
        <div className="border-t border-black h-[15px] px-0.5 flex items-center justify-center">
          <input
            type="text"
            value={rightName}
            onChange={(e) => onChangeRight(e.target.value)}
            placeholder="Nama..."
            className="ppk-line-input no-print text-center !h-[13px] !text-[6.8pt]"
          />
          {rightName.trim() ? (
            <span className="print-only text-center text-[7pt] font-semibold truncate">
              {rightName}
            </span>
          ) : null}
        </div>
        <div className="border-t border-black h-[13px]" />
      </div>
    </div>
  </div>
);

export const PpkFormPage: React.FC<PpkFormPageProps> = ({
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
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const mpIndexBundle = useMemo(() => buildMpIndex(mpDatabase), [mpDatabase]);
  const deferredUser = useDeferredValue(payload.userName);

  const filteredUserMp = useMemo(() => {
    if (!showUserDropdown) return [];
    return filterMpIndex(mpIndexBundle.indexed, deferredUser, 20).items;
  }, [showUserDropdown, mpIndexBundle.indexed, deferredUser]);

  const updateField = <K extends keyof PpkPayload>(
    key: K,
    value: PpkPayload[K]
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

  const toggleStatusPerbaikan = (status: 'OK' | 'NG') => {
    updateField(
      'statusPerbaikan',
      payload.statusPerbaikan === status ? '' : status
    );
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
            <span>Form PPK Ukuran A5 (FRM-MIT-012-00)</span>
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

      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        className="hidden no-print"
        onChange={handleLogoFileChange}
      />

      <div className="a4-page ppk-page" data-orientation="portrait">
        {/* SINGLE A5 FORM ON TOP HALF OF A4 PORTRAIT */}
        <div className="ppk-a5-slot">
          <div className="ppk-double-frame">
            <div className="ppk-inner-frame">
              {/* HEADER BAND */}
              <div className="relative border-b-[3px] border-double border-black px-2.5 pt-1.5 pb-1 shrink-0">
                {/* Top-Right Form Code Box tucked directly on top-right inner corner */}
                <div className="absolute top-0 right-0 border-l-[1.2px] border-b-[1.2px] border-black px-3 py-[1.5px] text-[7.6pt] font-medium tracking-[0.02em]">
                  FRM-MIT-012-00
                </div>

                {/* Top-Left Banshu Logo + lowercase geometric brand text */}
                <div className="flex items-center gap-1.5">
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
                  <span className="text-[9.5pt] font-bold tracking-[0.04em] lowercase text-black">
                    banshu electric indonesia
                  </span>
                </div>

                {/* Centered Main Title */}
                <div className="text-center font-bold text-[12.2pt] text-black tracking-[0.01em] leading-tight mt-[1px]">
                  Permintaan Perbaikan Komputer
                </div>

                {/* Bottom-Right No. : */}
                <div className="flex justify-end items-center gap-1 pr-2 text-[7.6pt]">
                  <span className="whitespace-nowrap">No. :</span>
                  <div className="w-[120px]">
                    <input
                      type="text"
                      value={payload.noDokumen}
                      onChange={(e) => updateField('noDokumen', e.target.value)}
                      placeholder="No. dokumen..."
                      className="ppk-line-input no-print"
                    />
                    <span className="print-only text-[7.6pt]">
                      {payload.noDokumen || '\u00A0'}
                    </span>
                  </div>
                </div>
              </div>

              {/* BAND 1: Di isi oleh User */}
              <div className="flex border-b border-black shrink-0">
                <div className="ppk-vertical-strip">
                  <span className="ppk-vertical-label">Di isi oleh User</span>
                </div>

                <div className="flex-1 flex items-start justify-between gap-4 px-2.5 py-1.5">
                  {/* Left User Fields */}
                  <div className="flex-1 space-y-[1.5px] text-[7.6pt]">
                    {/* Computer Name */}
                    <div className="flex items-end gap-1">
                      <span className="w-[92px] shrink-0">Computer Name</span>
                      <span className="shrink-0">:</span>
                      <RuledLineField
                        value={payload.computerName}
                        onChange={(v) => updateField('computerName', v)}
                        placeholder="PC-EXP-01..."
                        className="w-[56%]"
                      />
                    </div>

                    {/* User (with MP autocomplete) */}
                    <div className="flex items-end gap-1">
                      <span className="w-[92px] shrink-0">User</span>
                      <span className="shrink-0">:</span>
                      <div className="autocomplete-wrapper ppk-ruled-slot w-[56%]">
                        <input
                          type="text"
                          value={payload.userName}
                          onFocus={() => setShowUserDropdown(true)}
                          onBlur={() =>
                            setTimeout(() => setShowUserDropdown(false), 150)
                          }
                          onChange={(e) =>
                            updateField('userName', e.target.value)
                          }
                          placeholder="Cari / ketik user..."
                          className="ppk-line-input no-print"
                        />
                        <span className="print-only w-full text-[7.5pt] leading-[1.15] px-0.5 truncate">
                          {payload.userName || '\u00A0'}
                        </span>
                        {showUserDropdown && filteredUserMp.length > 0 && (
                          <ul className="autocomplete-list no-print">
                            {filteredUserMp.map((mp) => (
                              <li
                                key={`ppk-user-${mp.nik}`}
                                onMouseDown={() => {
                                  onChangePayload?.((prev) => ({
                                    ...prev,
                                    userName: mp.nama,
                                    dept: prev.dept || mp.lineDetail || '',
                                  }));
                                  setShowUserDropdown(false);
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
                    </div>

                    {/* Dept. */}
                    <div className="flex items-end gap-1">
                      <span className="w-[92px] shrink-0">Dept.</span>
                      <span className="shrink-0">:</span>
                      <RuledLineField
                        value={payload.dept}
                        onChange={(v) => updateField('dept', v)}
                        placeholder="Produksi Export"
                        className="flex-1"
                      />
                    </div>

                    {/* Tanggal + Jam */}
                    <div className="flex items-end gap-1">
                      <span className="w-[92px] shrink-0">Tanggal</span>
                      <span className="shrink-0">:</span>
                      <RuledLineField
                        value={payload.tanggal}
                        onChange={(v) => updateField('tanggal', v)}
                        isDate
                        className="w-[46%]"
                      />
                      <span className="shrink-0 pl-1.5">Jam :</span>
                      <RuledLineField
                        value={payload.jam}
                        onChange={(v) => updateField('jam', v)}
                        placeholder="08:30"
                        className="flex-1"
                      />
                    </div>

                    {/* Jenis Keluhan (2 lines) */}
                    <div className="flex items-end gap-1">
                      <span className="w-[92px] shrink-0">Jenis Keluhan</span>
                      <span className="shrink-0">:</span>
                      <RuledLineField
                        value={payload.jenisKeluhan1}
                        onChange={(v) => updateField('jenisKeluhan1', v)}
                        placeholder="Keluhan baris 1..."
                        className="flex-1"
                      />
                    </div>
                    <div className="flex items-end gap-1">
                      <span className="w-[92px] shrink-0" />
                      <span className="shrink-0 opacity-0">:</span>
                      <RuledLineField
                        value={payload.jenisKeluhan2}
                        onChange={(v) => updateField('jenisKeluhan2', v)}
                        placeholder="Keluhan baris 2..."
                        className="flex-1"
                      />
                    </div>
                  </div>

                  {/* Right Approval Box: Dept. Head | User */}
                  <PpkApprovalBox
                    leftLabel="Dept. Head"
                    rightLabel="User"
                    leftName={payload.userDeptHeadNama}
                    rightName={payload.userSignNama}
                    onChangeLeft={(v) => updateField('userDeptHeadNama', v)}
                    onChangeRight={(v) => updateField('userSignNama', v)}
                  />
                </div>
              </div>

              {/* BAND 2: Di isi oleh Trouble shouter (exact spelling from physical scan) */}
              <div className="flex border-b-[3px] border-double border-black flex-1 min-h-0">
                <div className="ppk-vertical-strip">
                  <span className="ppk-vertical-label">
                    Di isi oleh Trouble shouter
                  </span>
                </div>

                <div className="flex-1 flex flex-col justify-between min-w-0">
                  {/* Main 2-column ruled grid */}
                  <div className="flex flex-1 min-h-0">
                    {/* Left 63%: Jenis Pengecekan + Counter meassure */}
                    <div className="w-[63%] border-r border-black px-2.5 pt-1 pb-0.5 flex flex-col justify-between text-[7.6pt]">
                      {/* Jenis Pengecekan (2 lines) */}
                      <div className="space-y-[1px]">
                        <div className="flex items-end gap-1">
                          <span className="w-[98px] shrink-0">
                            Jenis Pengecekan
                          </span>
                          <span className="shrink-0">:</span>
                          <RuledLineField
                            value={payload.jenisPengecekan1}
                            onChange={(v) =>
                              updateField('jenisPengecekan1', v)
                            }
                            placeholder="Pengecekan baris 1..."
                            className="flex-1"
                          />
                        </div>
                        <div className="flex items-end gap-1">
                          <span className="w-[98px] shrink-0" />
                          <span className="shrink-0 opacity-0">:</span>
                          <RuledLineField
                            value={payload.jenisPengecekan2}
                            onChange={(v) =>
                              updateField('jenisPengecekan2', v)
                            }
                            className="flex-1"
                          />
                        </div>
                      </div>

                      {/* Counter meassure (5 lines, exact spelling from physical scan) */}
                      <div className="space-y-[1px] mt-0.5">
                        {(
                          [
                            'counterMeasure1',
                            'counterMeasure2',
                            'counterMeasure3',
                            'counterMeasure4',
                            'counterMeasure5',
                          ] as const
                        ).map((key, idx) => (
                          <div key={key} className="flex items-end gap-1">
                            <span className="w-[98px] shrink-0">
                              {idx === 0 ? 'Counter meassure' : ''}
                            </span>
                            <span
                              className={`shrink-0 ${
                                idx === 0 ? '' : 'opacity-0'
                              }`}
                            >
                              :
                            </span>
                            <RuledLineField
                              value={payload[key]}
                              onChange={(v) => updateField(key, v)}
                              placeholder={
                                idx === 0 ? 'Tindakan perbaikan...' : ''
                              }
                              className="flex-1"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right 37%: Jenis Kerusakan : (6 ruled lines) */}
                    <div className="w-[37%] pt-1 pb-0.5 flex flex-col justify-between text-[7.6pt]">
                      <div className="border-b border-black px-2 min-h-[16px] flex items-end pb-[0.5px]">
                        Jenis Kerusakan :
                      </div>
                      {(
                        [
                          'jenisKerusakan1',
                          'jenisKerusakan2',
                          'jenisKerusakan3',
                          'jenisKerusakan4',
                          'jenisKerusakan5',
                          'jenisKerusakan6',
                        ] as const
                      ).map((key, idx) => (
                        <div key={key} className="px-1.5">
                          <RuledLineField
                            value={payload[key]}
                            onChange={(v) => updateField(key, v)}
                            placeholder={idx === 0 ? 'Detail kerusakan...' : ''}
                            className="w-full"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Strip: Tgl Penanganan : | Jam : | s/d : */}
                  <div className="px-2.5 py-1 flex items-center gap-2 text-[7.6pt] shrink-0">
                    <div className="flex items-center gap-1 w-[215px]">
                      <span className="w-[98px] shrink-0">Tgl Penanganan</span>
                      <span className="shrink-0">:</span>
                      <div className="flex-1 min-w-0">
                        <input
                          type="date"
                          value={payload.tglPenanganan}
                          onChange={(e) =>
                            updateField('tglPenanganan', e.target.value)
                          }
                          className="ppk-line-input no-print"
                        />
                        <span className="print-only text-[7.5pt]">
                          {formatCompactDate(payload.tglPenanganan) || '\u00A0'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 w-[130px]">
                      <span className="shrink-0">Jam :</span>
                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          value={payload.jamMulai}
                          onChange={(e) =>
                            updateField('jamMulai', e.target.value)
                          }
                          placeholder="09:00"
                          className="ppk-line-input no-print"
                        />
                        <span className="print-only text-[7.5pt]">
                          {payload.jamMulai || '\u00A0'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 w-[130px]">
                      <span className="shrink-0">s/d :</span>
                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          value={payload.jamSelesai}
                          onChange={(e) =>
                            updateField('jamSelesai', e.target.value)
                          }
                          placeholder="10:30"
                          className="ppk-line-input no-print"
                        />
                        <span className="print-only text-[7.5pt]">
                          {payload.jamSelesai || '\u00A0'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* BAND 3: Verivikasi (exact spelling from physical scan) */}
              <div className="flex shrink-0">
                <div className="ppk-vertical-strip">
                  <span className="ppk-vertical-label">Verivikasi</span>
                </div>

                <div className="flex-1 flex items-start justify-between gap-4 px-2.5 py-1.5">
                  {/* Left: Status Perbaikan + Next plan Table */}
                  <div className="flex-1 min-w-0">
                    <table className="w-full border-collapse border-[1.1px] border-black text-[7.6pt] table-fixed">
                      <colgroup><col className="w-[48px]" /><col className="w-[54px]" /><col /></colgroup>
                      <thead>
                        <tr>
                          <th
                            colSpan={2}
                            className="border border-black font-normal text-center py-[1.5px]"
                          >
                            Status Perbaikan
                          </th>
                          <th className="border border-black font-normal text-left px-1.5 py-[1.5px]">
                            Next plan
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* OK Row */}
                        <tr>
                          <td className="border border-black text-center align-middle py-0.5">
                            <button
                              type="button"
                              onClick={() => toggleStatusPerbaikan('OK')}
                              aria-label="Status Perbaikan OK"
                              className="ppk-checkbox"
                            >
                              {payload.statusPerbaikan === 'OK' ? '✓' : ''}
                            </button>
                          </td>
                          <td className="border border-black text-center align-middle">
                            OK
                          </td>
                          <td className="border border-black p-0 align-top">
                            <div className="border-b border-black px-1 min-h-[15px] flex items-center">
                              <input
                                type="text"
                                value={payload.nextPlanOk1}
                                onChange={(e) =>
                                  updateField('nextPlanOk1', e.target.value)
                                }
                                placeholder="Next plan (OK)..."
                                className="ppk-line-input no-print !h-[13.5px]"
                              />
                              <span className="print-only text-[7.4pt]">
                                {payload.nextPlanOk1 || '\u00A0'}
                              </span>
                            </div>
                            <div className="px-1 min-h-[15px] flex items-center">
                              <input
                                type="text"
                                value={payload.nextPlanOk2}
                                onChange={(e) =>
                                  updateField('nextPlanOk2', e.target.value)
                                }
                                className="ppk-line-input no-print !h-[13.5px]"
                              />
                              <span className="print-only text-[7.4pt]">
                                {payload.nextPlanOk2 || '\u00A0'}
                              </span>
                            </div>
                          </td>
                        </tr>

                        {/* NG Row */}
                        <tr>
                          <td className="border border-black text-center align-middle py-0.5">
                            <button
                              type="button"
                              onClick={() => toggleStatusPerbaikan('NG')}
                              aria-label="Status Perbaikan NG"
                              className="ppk-checkbox"
                            >
                              {payload.statusPerbaikan === 'NG' ? '✓' : ''}
                            </button>
                          </td>
                          <td className="border border-black text-center align-middle">
                            NG
                          </td>
                          <td className="border border-black p-0 align-top">
                            <div className="border-b border-black px-1 min-h-[15px] flex items-center">
                              <input
                                type="text"
                                value={payload.nextPlanNg1}
                                onChange={(e) =>
                                  updateField('nextPlanNg1', e.target.value)
                                }
                                placeholder="Next plan (NG)..."
                                className="ppk-line-input no-print !h-[13.5px]"
                              />
                              <span className="print-only text-[7.4pt]">
                                {payload.nextPlanNg1 || '\u00A0'}
                              </span>
                            </div>
                            <div className="px-1 min-h-[15px] flex items-center">
                              <input
                                type="text"
                                value={payload.nextPlanNg2}
                                onChange={(e) =>
                                  updateField('nextPlanNg2', e.target.value)
                                }
                                className="ppk-line-input no-print !h-[13.5px]"
                              />
                              <span className="print-only text-[7.4pt]">
                                {payload.nextPlanNg2 || '\u00A0'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="mt-1 flex items-center gap-1 text-[7.3pt] text-black">
                      <span>Berikan tanda</span>
                      <span className="inline-flex items-center justify-center w-[11px] h-[11px] border border-black text-[7.5pt] font-bold leading-none">
                        ✓
                      </span>
                      <span>pada status perbaikan yang sesuai.</span>
                    </div>
                  </div>

                  {/* Right Approval Box: User | Trouble Shooter */}
                  <PpkApprovalBox
                    leftLabel="User"
                    rightLabel="Trouble Shooter"
                    leftName={payload.verifikasiUserNama}
                    rightName={payload.verifikasiTsNama}
                    onChangeLeft={(v) => updateField('verifikasiUserNama', v)}
                    onChangeRight={(v) => updateField('verifikasiTsNama', v)}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle left/right A5 midline cut ticks (148.5mm) — bottom half remains blank white */}
        <div className="ppk-a5-cut-ticks" aria-hidden="true" />
      </div>
    </div>
  );
};
