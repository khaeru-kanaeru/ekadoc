import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { CutiPayload, CutiTypeKey, Manpower } from '../types';
import { InlineDateInput } from './InlineFields';
import { buildMpIndex, filterMpIndex } from './SearchableMpInput';

interface CutiFormPageProps {
  pageNumber?: number;
  mpDatabase: Manpower[];
  customLogo: string | null;
  onLogoUpload: (dataUrl: string) => void;
  onDelete?: () => void;
  payload: CutiPayload;
  onChangePayload?: (updater: (prev: CutiPayload) => CutiPayload) => void;
  hidePageBar?: boolean;
}

const DEFAULT_LOGO = `${import.meta.env.BASE_URL}logo.svg`;

const CUTI_KHUSUS_OPTIONS: { key: CutiTypeKey; label: string }[] = [
  { key: 'menikah', label: 'Pekerja Menikah' },
  { key: 'menikahkan', label: 'Menikahkan anak' },
  { key: 'khitan', label: 'Mengkhitankan anak/Membabtiskan anak' },
  {
    key: 'istri_melahirkan',
    label: 'Isteri melahirkan atau keguguran kandungan',
  },
  {
    key: 'meninggal_inti',
    label: 'Suami/isteri/orang tua/mertua/anak/menantu meninggal dunia',
  },
  {
    key: 'meninggal_serumah',
    label: 'anggota keluarga dalam satu rumah meninggal dunia',
  },
  { key: 'bencana', label: 'Bencana alam (banjir, kebakaran dll)' },
];

function computeInclusiveDays(startIso: string, endIso: string): string | null {
  if (!startIso || !endIso) return null;
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  if (
    Number.isNaN(sy) ||
    Number.isNaN(sm) ||
    Number.isNaN(sd) ||
    Number.isNaN(ey) ||
    Number.isNaN(em) ||
    Number.isNaN(ed)
  ) {
    return null;
  }
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  if (endUtc < startUtc) return null;
  const diffDays = Math.round((endUtc - startUtc) / 86400000) + 1;
  return String(diffDays);
}

interface DottedTextFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  listId?: string;
  className?: string;
  printClassName?: string;
  emptyFallback?: string;
}

const DottedTextField: React.FC<DottedTextFieldProps> = ({
  value,
  onChange,
  placeholder,
  readOnly = false,
  listId,
  className = '',
  printClassName = '',
  emptyFallback = '\u00A0',
}) => (
  <div className="cuti-dotted-slot flex-1 min-w-0 flex items-center">
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      list={listId}
      tabIndex={readOnly ? -1 : 0}
      className={`inline-input no-print !py-0 !px-1 text-[8.8pt] ${className}`}
    />
    <span
      className={`print-only w-full text-[8.8pt] leading-[1.2] ${printClassName}`}
    >
      {value.trim() ? value : emptyFallback}
    </span>
  </div>
);

interface InlineShortSlotProps {
  value: string;
  onChange: (value: string) => void;
  widthClass?: string;
  placeholder?: string;
  emptyDots?: string;
}

const InlineShortSlot: React.FC<InlineShortSlotProps> = ({
  value,
  onChange,
  widthClass = 'w-[46px]',
  placeholder = '',
  emptyDots = '..........',
}) => (
  <span className="inline-flex items-baseline align-baseline">
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`inline-input no-print text-center !py-0 !px-1 text-[8.6pt] ${widthClass}`}
    />
    <span className="print-only border-b border-dotted border-black text-center px-1 min-w-[28px]">
      {value.trim() ? value : emptyDots}
    </span>
  </span>
);

export const CutiFormPage: React.FC<CutiFormPageProps> = ({
  pageNumber = 1,
  mpDatabase,
  customLogo,
  onLogoUpload,
  onDelete,
  payload,
  onChangePayload,
  hidePageBar = false,
}) => {
  const namaInputRef = useRef<HTMLInputElement>(null);
  const dialihkanInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [nikReadOnly, setNikReadOnly] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showDialihkanDropdown, setShowDialihkanDropdown] = useState(false);
  const [lamaCutiManual, setLamaCutiManual] = useState(false);

  const updateField = <K extends keyof CutiPayload>(
    key: K,
    value: CutiPayload[K]
  ) => {
    onChangePayload?.((prev) => ({ ...prev, [key]: value }));
  };

  const effectiveLogo = customLogo || DEFAULT_LOGO;
  const mpIndexBundle = useMemo(() => buildMpIndex(mpDatabase), [mpDatabase]);
  const deferredNama = useDeferredValue(payload.nama);
  const deferredDialihkan = useDeferredValue(payload.dialihkanKe);

  const lineDetailOptions = useMemo(
    () =>
      Array.from(
        new Set(
          mpDatabase
            .map((mp) => mp.lineDetail?.trim() ?? '')
            .filter((val) => val !== '')
        )
      ).sort((a, b) => a.localeCompare(b)),
    [mpDatabase]
  );

  const filteredMp = useMemo(() => {
    if (!showDropdown) return [];
    return filterMpIndex(mpIndexBundle.indexed, deferredNama, 35).items;
  }, [showDropdown, mpIndexBundle.indexed, deferredNama]);

  const filteredDialihkanMp = useMemo(() => {
    if (!showDialihkanDropdown) return [];
    return filterMpIndex(mpIndexBundle.indexed, deferredDialihkan, 35).items;
  }, [showDialihkanDropdown, mpIndexBundle.indexed, deferredDialihkan]);

  const handleNamaChange = (value: string) => {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed) {
      onChangePayload?.((prev) => ({
        ...prev,
        nama: value,
        nik: '',
        bagianDept: '',
        mulaiBekerja: '',
      }));
      setNikReadOnly(false);
      return;
    }
    const exactMatch = mpIndexBundle.exactByName.get(trimmed);
    if (exactMatch) {
      onChangePayload?.((prev) => ({
        ...prev,
        nama: value,
        nik: exactMatch.nik,
        bagianDept: exactMatch.lineDetail ?? prev.bagianDept,
        mulaiBekerja: exactMatch.joinDate ?? prev.mulaiBekerja,
      }));
      setNikReadOnly(true);
    } else {
      onChangePayload?.((prev) => ({ ...prev, nama: value }));
      setNikReadOnly(false);
    }
  };

  const handleSelectMp = (mp: Manpower | 'manual') => {
    if (mp === 'manual') {
      onChangePayload?.((prev) => ({
        ...prev,
        nama: '',
        nik: '',
        bagianDept: '',
        mulaiBekerja: '',
      }));
      setNikReadOnly(false);
      setShowDropdown(false);
      setTimeout(() => namaInputRef.current?.focus(), 0);
    } else {
      onChangePayload?.((prev) => ({
        ...prev,
        nama: mp.nama,
        nik: mp.nik,
        bagianDept: mp.lineDetail ?? '',
        mulaiBekerja: mp.joinDate ?? '',
      }));
      setNikReadOnly(true);
      setShowDropdown(false);
    }
  };

  const handleSelectDialihkanMp = (mp: Manpower | 'manual') => {
    if (mp === 'manual') {
      updateField('dialihkanKe', '');
      setShowDialihkanDropdown(false);
      setTimeout(() => dialihkanInputRef.current?.focus(), 0);
    } else {
      updateField('dialihkanKe', mp.nama);
      setShowDialihkanDropdown(false);
    }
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

  const toggleJenisCuti = (key: Exclude<CutiTypeKey, 'tahunan'>) => {
    onChangePayload?.((prev) => ({
      ...prev,
      selectedJenis: {
        ...prev.selectedJenis,
        [key]: !prev.selectedJenis[key],
      },
    }));
  };

  const handleToggleTahunanPreset = (preset: '✓' | 'CTP') => {
    onChangePayload?.((prev) => ({
      ...prev,
      tahunanMark: prev.tahunanMark.trim() === preset ? '' : preset,
    }));
  };

  const handleDateRangeChange = (nextStart: string, nextEnd: string) => {
    const computed = !lamaCutiManual
      ? computeInclusiveDays(nextStart, nextEnd)
      : null;
    onChangePayload?.((prev) => ({
      ...prev,
      tglMulaiCuti: nextStart,
      tglSelesaiCuti: nextEnd,
      lamaCuti: computed !== null ? computed : prev.lamaCuti,
    }));
  };

  const renderCheckboxSlot = (
    key: Exclude<CutiTypeKey, 'tahunan'>,
    label: string
  ) => {
    const checked = payload.selectedJenis[key];
    return (
      <div
        key={key}
        role="checkbox"
        aria-checked={checked}
        tabIndex={0}
        onClick={() => toggleJenisCuti(key)}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            toggleJenisCuti(key);
          }
        }}
        className="group flex items-start gap-2 cursor-pointer select-none leading-[1.32] rounded px-1 -mx-1 py-[1px] hover:bg-amber-50/80 transition-colors"
      >
        <span
          className={`cuti-checkbox-btn no-print mt-[1px] ${
            checked ? 'is-checked' : ''
          }`}
        >
          {checked ? (
            '✓'
          ) : (
            <span className="opacity-0 group-hover:opacity-35 transition-opacity">
              ✓
            </span>
          )}
        </span>
        <span className="cuti-checkbox-print print-only mt-[1px]">
          {checked ? '✓' : '\u00A0'}
        </span>
        <span className="text-[8.6pt] text-black">{label}</span>
      </div>
    );
  };

  return (
    <div className="page-wrapper page-wrapper-landscape">
      {!hidePageBar && (
        <div className="page-bar no-print">
          <div className="text-xs font-medium text-slate-600 flex items-center gap-2">
            <span className="font-ui-mono text-slate-500">
              Halaman {pageNumber}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>Form Permohonan Cuti (FRM-HRD-012)</span>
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

      <div
        className="a4-page a4-page-landscape"
        data-orientation="landscape"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between mb-[6px] shrink-0">
          <div className="flex items-center gap-2 min-w-[230px]">
            <img
              src={effectiveLogo}
              alt="Logo Perusahaan"
              title="Klik untuk ganti logo perusahaan"
              className="w-[42px] h-auto object-contain cursor-pointer"
              onClick={() => logoInputRef.current?.click()}
            />
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden no-print"
              onChange={handleLogoFileChange}
            />
            <div className="font-bold text-[12pt] text-black whitespace-nowrap">
              PT Kinenta Indonesia
            </div>
          </div>

          <div className="font-bold text-[13pt] tracking-[0.04em] text-black uppercase text-center">
            PERMOHONAN CUTI
          </div>

          <div className="min-w-[230px] flex justify-end">
            <div className="doc-code-box">FRM-HRD-012 REV. 01</div>
          </div>
        </div>

        {/* Main 2x2 Bordered Box */}
        <div className="cuti-box-outer">
          {/* TOP ROW */}
          <div className="cuti-row-top">
            {/* TOP-LEFT: CUTI DIMINTA OLEH */}
            <div className="cuti-col-left">
              <div className="cuti-section-header">CUTI DIMINTA OLEH</div>
              <div className="flex-1 flex flex-col justify-between px-[14px] py-[10px]">
                <table className="w-full border-collapse text-[8.8pt]">
                  <tbody>
                    <tr>
                      <td className="w-[92px] py-[4px] whitespace-nowrap">
                        Nama
                      </td>
                      <td className="w-[12px] py-[4px]">:</td>
                      <td className="py-[4px]">
                        <div className="autocomplete-wrapper cuti-dotted-slot">
                          <input
                            ref={namaInputRef}
                            type="text"
                            data-mp-name-input="true"
                            className="inline-input no-print !py-0 !px-1 text-[8.8pt] text-left"
                            placeholder="Cari / Ketik Nama MP..."
                            value={payload.nama}
                            onFocus={() => setShowDropdown(true)}
                            onBlur={() =>
                              setTimeout(() => setShowDropdown(false), 150)
                            }
                            onChange={(e) => handleNamaChange(e.target.value)}
                          />
                          <span className="print-only text-[8.8pt] text-left">
                            {payload.nama.trim() ? payload.nama : '\u00A0'}
                          </span>
                          {showDropdown && (
                            <ul className="autocomplete-list no-print">
                              <li onMouseDown={() => handleSelectMp('manual')}>
                                -- Tulis Manual Saja --
                              </li>
                              {filteredMp.map((mp) => (
                                <li
                                  key={mp.nik}
                                  onMouseDown={() => handleSelectMp(mp)}
                                  className="flex items-center justify-between gap-2"
                                >
                                  <span className="truncate">{mp.nama}</span>
                                  {mp.lineDetail && (
                                    <span className="text-[10px] text-slate-400 shrink-0">
                                      {mp.lineDetail}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[4px] whitespace-nowrap">NIK</td>
                      <td className="py-[4px]">:</td>
                      <td className="py-[4px]">
                        <DottedTextField
                          value={payload.nik}
                          onChange={(val) => updateField('nik', val)}
                          readOnly={nikReadOnly}
                          placeholder="Otomatis / Ketik NIK..."
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[4px] whitespace-nowrap">
                        Bagian/Dept.
                      </td>
                      <td className="py-[4px]">:</td>
                      <td className="py-[4px]">
                        <DottedTextField
                          value={payload.bagianDept}
                          onChange={(val) => updateField('bagianDept', val)}
                          listId={`cuti-line-detail-${pageNumber}`}
                          placeholder="Otomatis dari Line Detail / Ketik..."
                        />
                        <datalist id={`cuti-line-detail-${pageNumber}`}>
                          {lineDetailOptions.map((line) => (
                            <option key={line} value={line} />
                          ))}
                        </datalist>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[4px] whitespace-nowrap">Jabatan</td>
                      <td className="py-[4px]">:</td>
                      <td className="py-[4px]">
                        <div className="cuti-dotted-slot flex-1 min-w-0 flex items-center">
                          <select
                            aria-label="Jabatan"
                            value={payload.jabatan}
                            onChange={(e) =>
                              updateField('jabatan', e.target.value)
                            }
                            className="inline-input no-print !py-0 !px-1 text-[8.8pt]"
                          >
                            <option value="">-- Pilih Jabatan --</option>
                            <option value="Operator">Operator</option>
                            <option value="Leader">Leader</option>
                          </select>
                          <span className="print-only w-full text-[8.8pt] leading-[1.2]">
                            {payload.jabatan || '\u00A0'}
                          </span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[4px] whitespace-nowrap">
                        Mulai Bekerja
                      </td>
                      <td className="py-[4px]">:</td>
                      <td className="py-[4px]">
                        <div className="cuti-dotted-slot flex items-center">
                          <InlineDateInput
                            value={payload.mulaiBekerja}
                            onChange={(val) =>
                              updateField('mulaiBekerja', val)
                            }
                            className="!py-0 text-[8.6pt]"
                          />
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Signature Pemohon (Kosong untuk TTD Basah) */}
                <div className="flex justify-end mt-[10px] pr-[12px]">
                  <div className="inline-flex flex-col items-center">
                    <div className="inline-flex items-center justify-center gap-1 whitespace-nowrap text-[8.8pt]">
                      <span>Purwakarta,</span>
                      <InlineDateInput
                        value={payload.tglPemohon}
                        onChange={(val) => updateField('tglPemohon', val)}
                        className="!py-0 text-[8.6pt]"
                      />
                    </div>
                    <div className="text-[8.8pt] mt-[2px]">Pemohon,</div>

                    <div className="h-[66px] flex flex-col items-center justify-end w-full">
                      {payload.nama.trim() ? (
                        <span className="font-bold text-center text-[8.8pt] text-black mb-[3px] whitespace-nowrap">
                          {payload.nama}
                        </span>
                      ) : (
                        <span className="no-print text-[8pt] text-slate-400 italic mb-[3px]">
                          (Otomatis sesuai Nama)
                        </span>
                      )}
                    </div>

                    <div className="w-[195px] border-t border-black pt-[3px] text-center text-[8.5pt]">
                      Nama jelas &amp; tanda tangan
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* TOP-RIGHT: CUTI YANG DIMINTA */}
            <div className="cuti-col-right">
              <div className="cuti-section-header">CUTI YANG DIMINTA</div>

              {/* Upper Checkbox Matrix */}
              <div className="px-[14px] pt-[8px] pb-[6px] border-b border-black">
                <div className="grid grid-cols-[41%_59%] gap-x-2">
                  {/* Left Checkbox Column */}
                  <div className="space-y-[6px] pt-[12px]">
                    <div className="flex items-center gap-2 leading-[1.32] px-1 -mx-1 py-[1px]">
                      <input
                        type="text"
                        aria-label="Isian Cuti Tahunan (✓ atau CTP)"
                        value={payload.tahunanMark}
                        onChange={(e) =>
                          updateField(
                            'tahunanMark',
                            e.target.value.toUpperCase()
                          )
                        }
                        placeholder="✓/CTP"
                        className={`cuti-checkbox-btn no-print text-center placeholder:text-[6.8pt] placeholder:font-normal placeholder:text-amber-700/60 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 ${
                          payload.tahunanMark.trim() ? 'is-checked' : ''
                        }`}
                      />
                      <span className="cuti-checkbox-print print-only">
                        {payload.tahunanMark.trim()
                          ? payload.tahunanMark.trim()
                          : '\u00A0'}
                      </span>
                      <span
                        onClick={() => handleToggleTahunanPreset('✓')}
                        className="text-[8.6pt] text-black cursor-pointer select-none whitespace-nowrap"
                      >
                        Cuti Tahunan
                      </span>
                      <div className="no-print inline-flex items-center gap-1 ml-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleTahunanPreset('✓')}
                          title="Centang Cuti Tahunan (✓)"
                          className={`px-1.5 py-[1px] text-[7.5pt] font-bold rounded border cursor-pointer transition-colors ${
                            payload.tahunanMark.trim() === '✓'
                              ? 'bg-amber-200 border-amber-600 text-black'
                              : 'bg-white border-slate-300 text-slate-600 hover:bg-amber-50 hover:border-amber-400'
                          }`}
                        >
                          ✓
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleTahunanPreset('CTP')}
                          title="Isi CTP di kolom Cuti Tahunan"
                          className={`px-1.5 py-[1px] text-[7.5pt] font-bold rounded border cursor-pointer transition-colors ${
                            payload.tahunanMark.trim().toUpperCase() === 'CTP'
                              ? 'bg-amber-200 border-amber-600 text-black'
                              : 'bg-white border-slate-300 text-slate-600 hover:bg-amber-50 hover:border-amber-400'
                          }`}
                        >
                          CTP
                        </button>
                      </div>
                    </div>

                    <div>
                      {renderCheckboxSlot(
                        'hamil',
                        'Cuti Hamil/Gugur Kandungan'
                      )}
                      <div className="pl-[54px] text-[8.5pt] leading-[1.2]">
                        (dilampirkan SKD)
                      </div>
                    </div>
                  </div>

                  {/* Right Checkbox Column: Cuti Khusus */}
                  <div className="space-y-[3px]">
                    <div className="pl-[54px] text-[8.8pt] mb-[2px]">
                      Cuti Khusus
                    </div>
                    {CUTI_KHUSUS_OPTIONS.map((opt) =>
                      renderCheckboxSlot(
                        opt.key as Exclude<CutiTypeKey, 'tahunan'>,
                        opt.label
                      )
                    )}
                  </div>
                </div>

                <div className="mt-[6px] text-[8.3pt] text-black">
                  Berikan tanda (✓) untuk Cuti yang dipilih
                </div>
              </div>

              {/* Lower Leave Details */}
              <div className="px-[14px] py-[7px] flex-1 flex flex-col justify-center">
                <table className="w-full border-collapse text-[8.8pt]">
                  <tbody>
                    <tr>
                      <td className="w-[116px] py-[2.5px] whitespace-nowrap">
                        Lama Cuti
                      </td>
                      <td className="w-[10px] py-[2.5px]">:</td>
                      <td className="py-[2.5px]">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-baseline align-baseline">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              aria-label="Lama Cuti (hari)"
                              value={payload.lamaCuti}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateField('lamaCuti', val);
                                setLamaCutiManual(val.trim() !== '');
                              }}
                              placeholder="0"
                              className="inline-input cuti-number-input no-print text-center !py-0 !px-1 text-[8.6pt] w-[62px]"
                            />
                            <span className="print-only border-b border-dotted border-black text-center px-1 min-w-[28px]">
                              {payload.lamaCuti.trim()
                                ? payload.lamaCuti
                                : '..............'}
                            </span>
                          </span>
                          <span>hari</span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[2.5px] whitespace-nowrap">Tanggal</td>
                      <td className="py-[2.5px]">:</td>
                      <td className="py-[2.5px]">
                        <div className="cuti-dotted-slot flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pb-[1px]">
                          <InlineDateInput
                            value={payload.tglMulaiCuti}
                            onChange={(val) =>
                              handleDateRangeChange(val, payload.tglSelesaiCuti)
                            }
                            className="!py-0 !min-w-[125px] text-[8.5pt]"
                          />
                          <span className="text-[8.6pt]">s/d</span>
                          <InlineDateInput
                            value={payload.tglSelesaiCuti}
                            onChange={(val) =>
                              handleDateRangeChange(payload.tglMulaiCuti, val)
                            }
                            className="!py-0 !min-w-[125px] text-[8.5pt]"
                          />
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[2.5px] whitespace-nowrap align-top">
                        Alamat selama cuti
                      </td>
                      <td className="py-[2.5px] align-top">:</td>
                      <td className="py-[2.5px]">
                        <div className="space-y-[3px]">
                          <DottedTextField
                            value={payload.alamatLine1}
                            onChange={(val) => updateField('alamatLine1', val)}
                            placeholder="Alamat lengkap selama cuti..."
                          />
                          <DottedTextField
                            value={payload.alamatLine2}
                            onChange={(val) => updateField('alamatLine2', val)}
                          />
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[2.5px] whitespace-nowrap">Telepon</td>
                      <td className="py-[2.5px]">:</td>
                      <td className="py-[2.5px]">
                        <DottedTextField
                          value={payload.telepon}
                          onChange={(val) => updateField('telepon', val)}
                          placeholder="Nomor telepon yang dapat dihubungi..."
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[2.5px] whitespace-nowrap align-top">
                        Alasan Cuti
                      </td>
                      <td className="py-[2.5px] align-top">:</td>
                      <td className="py-[2.5px]">
                        <div className="space-y-[3px]">
                          <DottedTextField
                            value={payload.alasanLine1}
                            onChange={(val) => updateField('alasanLine1', val)}
                            placeholder="Jelaskan keperluan / alasan cuti..."
                          />
                          <DottedTextField
                            value={payload.alasanLine2}
                            onChange={(val) => updateField('alasanLine2', val)}
                          />
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* BOTTOM ROW */}
          <div className="cuti-row-bottom">
            {/* BOTTOM-LEFT: PERSETUJUAN */}
            <div className="cuti-col-left">
              <div className="cuti-section-header">PERSETUJUAN</div>
              <div className="flex-1 flex flex-col justify-between px-[14px] py-[10px]">
                <div className="space-y-[8px] text-[8.7pt] leading-[1.4]">
                  <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                    <span>1. Cuti tersebut disetujui dari tanggal</span>
                    <InlineDateInput
                      value={payload.disetujuiDari}
                      onChange={(val) => updateField('disetujuiDari', val)}
                      className="!py-0 !min-w-[118px] text-[8.3pt]"
                    />
                    <span>s/d</span>
                    <InlineDateInput
                      value={payload.disetujuiSampai}
                      onChange={(val) => updateField('disetujuiSampai', val)}
                      className="!py-0 !min-w-[118px] text-[8.3pt]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                    <span>2. Karena kesibukan pekerjaan cuti ditangguhkan s/d</span>
                    <InlineDateInput
                      value={payload.ditangguhkanSampai}
                      onChange={(val) => updateField('ditangguhkanSampai', val)}
                      className="!py-0 !min-w-[118px] text-[8.3pt]"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="whitespace-nowrap">
                      3. Selama cuti pekerjaan dialihkan ke :
                    </span>
                    <div className="autocomplete-wrapper cuti-dotted-slot flex-1 min-w-0">
                      <input
                        ref={dialihkanInputRef}
                        type="text"
                        className="inline-input no-print !py-0 !px-1 text-[8.7pt] text-left"
                        placeholder="Cari / Ketik Nama MP..."
                        value={payload.dialihkanKe}
                        onFocus={() => setShowDialihkanDropdown(true)}
                        onBlur={() =>
                          setTimeout(() => setShowDialihkanDropdown(false), 150)
                        }
                        onChange={(e) =>
                          updateField('dialihkanKe', e.target.value)
                        }
                      />
                      <span className="print-only w-full text-[8.7pt] leading-[1.2] text-left">
                        {payload.dialihkanKe.trim()
                          ? payload.dialihkanKe
                          : '\u00A0'}
                      </span>
                      {showDialihkanDropdown && (
                        <ul className="autocomplete-list no-print !top-auto !bottom-full !mt-0 !mb-[2px] !max-h-[170px]">
                          <li
                            onMouseDown={() =>
                              handleSelectDialihkanMp('manual')
                            }
                          >
                            -- Tulis Manual Saja --
                          </li>
                          {filteredDialihkanMp.map((mp) => (
                            <li
                              key={`dialihkan-${mp.nik}`}
                              onMouseDown={() => handleSelectDialihkanMp(mp)}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">{mp.nama}</span>
                              {mp.lineDetail && (
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {mp.lineDetail}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3 Signature Slots (Wet-Ink Blank, Optional Name) */}
                <div className="grid grid-cols-3 gap-4 text-center text-[8.5pt] mt-[16px] pt-[12px]">
                  {(
                    [
                      { label: 'Atasan Ybs / SPV', key: 'ttdSpv' },
                      { label: 'Dept. Head/Div. Head', key: 'ttdDeptHead' },
                      { label: 'BOD', key: 'ttdBod' },
                    ] as const
                  ).map((sig) => (
                    <div key={sig.label} className="flex flex-col items-center">
                      <div className="w-full flex flex-col items-center justify-end h-[34px]">
                        <input
                          type="text"
                          value={payload[sig.key]}
                          onChange={(e) => updateField(sig.key, e.target.value)}
                          placeholder="Nama..."
                          className="inline-input no-print text-center !py-0 text-[8.2pt]"
                        />
                        {payload[sig.key].trim() ? (
                          <span className="print-only font-bold text-center text-[8.5pt] mb-[2px]">
                            {payload[sig.key]}
                          </span>
                        ) : null}
                      </div>
                      <div className="w-full border-t border-black pt-[3px] whitespace-nowrap">
                        {sig.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* BOTTOM-RIGHT: CATATAN BAGIAN PERSONALIA */}
            <div className="cuti-col-right">
              <div className="cuti-section-header">
                CATATAN BAGIAN PERSONALIA
              </div>
              <div className="flex-1 flex flex-col justify-between px-[16px] py-[10px]">
                <div className="space-y-[10px] text-[8.7pt] leading-[1.5]">
                  <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                    <span>1. Hak Cuti periode tahun</span>
                    <InlineShortSlot
                      value={payload.periodeDiambil1}
                      onChange={(val) => updateField('periodeDiambil1', val)}
                      widthClass="w-[46px]"
                      placeholder="2025"
                      emptyDots=".........."
                    />
                    <span>/</span>
                    <InlineShortSlot
                      value={payload.periodeDiambil2}
                      onChange={(val) => updateField('periodeDiambil2', val)}
                      widthClass="w-[46px]"
                      placeholder="2026"
                      emptyDots=".........."
                    />
                    <span>sudah diambil</span>
                    <InlineShortSlot
                      value={payload.sudahDiambilHari}
                      onChange={(val) => updateField('sudahDiambilHari', val)}
                      widthClass="w-[42px]"
                      placeholder="0"
                      emptyDots=".........."
                    />
                    <span>Hari</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                    <span>2. Hak Cuti saudara diberikan tanggal</span>
                    <InlineDateInput
                      value={payload.diberikanTanggal}
                      onChange={(val) => updateField('diberikanTanggal', val)}
                      className="!py-0 !min-w-[120px] text-[8.3pt]"
                    />
                    <span>selama</span>
                    <InlineShortSlot
                      value={payload.diberikanSelamaHari}
                      onChange={(val) =>
                        updateField('diberikanSelamaHari', val)
                      }
                      widthClass="w-[42px]"
                      placeholder="0"
                      emptyDots=".........."
                    />
                    <span>Hari</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                    <span>3. Hak Cuti yang belum diambil periode tahun</span>
                    <InlineShortSlot
                      value={payload.periodeBelum1}
                      onChange={(val) => updateField('periodeBelum1', val)}
                      widthClass="w-[46px]"
                      placeholder="2025"
                      emptyDots=".........."
                    />
                    <span>/</span>
                    <InlineShortSlot
                      value={payload.periodeBelum2}
                      onChange={(val) => updateField('periodeBelum2', val)}
                      widthClass="w-[46px]"
                      placeholder="2026"
                      emptyDots=".........."
                    />
                    <span>sebanyak</span>
                    <InlineShortSlot
                      value={payload.belumDiambilHari}
                      onChange={(val) => updateField('belumDiambilHari', val)}
                      widthClass="w-[42px]"
                      placeholder="0"
                      emptyDots=".........."
                    />
                    <span>Hari</span>
                  </div>
                </div>

                <div className="flex justify-end pr-[24px] mt-[12px]">
                  <div className="flex flex-col items-center w-[170px] text-center text-[8.5pt]">
                    <div className="w-full flex flex-col items-center justify-end h-[36px]">
                      <input
                        type="text"
                        value={payload.ttdPersonalia}
                        onChange={(e) =>
                          updateField('ttdPersonalia', e.target.value)
                        }
                        placeholder="Nama Personalia..."
                        className="inline-input no-print text-center !py-0 text-[8.2pt]"
                      />
                      {payload.ttdPersonalia.trim() ? (
                        <span className="print-only font-bold text-center text-[8.5pt] mb-[2px]">
                          {payload.ttdPersonalia}
                        </span>
                      ) : null}
                    </div>
                    <div className="w-full border-t border-black pt-[3px]">
                      Bagian Personalia
                    </div>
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
