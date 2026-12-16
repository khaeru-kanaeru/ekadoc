import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { formatIndonesianDate } from '../data/templates';
import { compressImageFile } from '../services/imageUtils';
import { KaizenClassification, KaizenPayload, Manpower } from '../types';
import { buildMpIndex, filterMpIndex } from './SearchableMpInput';

interface KaizenFormPageProps {
  pageNumber?: number;
  payload: KaizenPayload;
  onChangePayload?: (updater: (prev: KaizenPayload) => KaizenPayload) => void;
  mpDatabase: Manpower[];
  customLogo: string | null;
  onLogoUpload: (dataUrl: string) => void;
  hidePageBar?: boolean;
}

const DEFAULT_LOGO = `${import.meta.env.BASE_URL}logo.svg`;

const CLASSIFICATION_ITEMS: { key: keyof KaizenClassification; label: string }[] = [
  { key: 'quality', label: 'Quality' },
  { key: 'cost', label: 'Cost' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'safety', label: 'Safety' },
];

const RATING_ROWS = [
  { label: 'To Standarized', letter: 'A', codes: ['1', '2', 'a', 'b'] },
  { label: 'To Improve', letter: 'B', codes: ['1', '2', 'a', 'b'] },
  { label: 'To Create', letter: 'C', codes: ['1', '2', 'a', 'b'] },
] as const;

function formatShortDate(iso: string): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
  return formatIndonesianDate(iso);
}

export const KaizenFormPage: React.FC<KaizenFormPageProps> = ({
  pageNumber = 1,
  payload,
  onChangePayload,
  mpDatabase,
  customLogo,
  onLogoUpload,
  hidePageBar = false,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const beforeImgInputRef = useRef<HTMLInputElement>(null);
  const afterImgInputRef = useRef<HTMLInputElement>(null);
  const [showMpDropdown, setShowMpDropdown] = useState(false);

  const effectiveLogo = customLogo || DEFAULT_LOGO;
  const mpIndexBundle = useMemo(() => buildMpIndex(mpDatabase), [mpDatabase]);
  const deferredNama = useDeferredValue(payload.nama);

  const filteredMp = useMemo(() => {
    if (!showMpDropdown) return [];
    return filterMpIndex(mpIndexBundle.indexed, deferredNama, 35).items;
  }, [showMpDropdown, mpIndexBundle.indexed, deferredNama]);

  const updateField = <K extends keyof KaizenPayload>(
    key: K,
    value: KaizenPayload[K]
  ) => {
    onChangePayload?.((prev) => ({ ...prev, [key]: value }));
  };

  const toggleClassification = (key: keyof KaizenClassification) => {
    onChangePayload?.((prev) => ({
      ...prev,
      classification: {
        ...prev.classification,
        [key]: !prev.classification[key],
      },
    }));
  };

  const toggleRating = (code: string) => {
    onChangePayload?.((prev) => ({
      ...prev,
      ratingIdea: prev.ratingIdea === code ? '' : code,
    }));
  };

  const handleNamaChange = (value: string) => {
    const exactMatch = mpIndexBundle.exactByName.get(value.trim().toLowerCase());
    onChangePayload?.((prev) => ({
      ...prev,
      nama: value,
      nik: exactMatch ? exactMatch.nik : prev.nik,
      section: exactMatch?.lineDetail ? exactMatch.lineDetail : prev.section,
    }));
  };

  const handleSelectMp = (mp: Manpower | 'manual') => {
    if (mp === 'manual') {
      onChangePayload?.((prev) => ({ ...prev, nama: '', nik: '' }));
    } else {
      onChangePayload?.((prev) => ({
        ...prev,
        nama: mp.nama,
        nik: mp.nik,
        section: mp.lineDetail || prev.section,
      }));
    }
    setShowMpDropdown(false);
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

  const handleUploadSectionImage = async (
    side: 'beforeImageDataUrl' | 'afterImageDataUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1100, 'image/jpeg', 0.82);
      updateField(side, compressed);
    } catch {
      // Ignore invalid image file
    } finally {
      e.target.value = '';
    }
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
            <span>Kaizen One Sheet (FRM-KZN-001)</span>
          </div>
        </div>
      )}

      <div
        className="a4-page a4-page-landscape kaizen-page"
        data-orientation="landscape"
      >
        {/* Top Banner */}
        <div className="flex items-center justify-between mb-[5px] shrink-0">
          <div className="flex items-center gap-2 min-w-[230px]">
            <img
              src={effectiveLogo}
              alt="Logo Perusahaan"
              title="Klik untuk ganti logo perusahaan"
              className="w-[36px] h-[36px] object-contain cursor-pointer"
              onClick={() => logoInputRef.current?.click()}
            />
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden no-print"
              onChange={handleLogoFileChange}
            />
            <div className="font-bold text-[11.5pt] text-black tracking-tight whitespace-nowrap">
              PT. KINENTA INDONESIA
            </div>
          </div>

          <div className="font-extrabold text-[15pt] tracking-[0.06em] text-black uppercase text-center">
            KAIZEN ONE SHEET
          </div>

          <div className="min-w-[230px] flex justify-end">
            <div className="border-[1.5px] border-black px-2.5 py-[2px] font-bold text-[8.5pt] text-black">
              FRM-KZN-001
            </div>
          </div>
        </div>

        {/* Main Kaizen Outer Border */}
        <div className="kaizen-outer">
          {/* SECTION 1: METADATA HEADER GRID */}
          <table className="kaizen-grid-table shrink-0 text-[7.6pt]">
            <colgroup><col style={{ width: '11.5%' }} /><col style={{ width: '11.5%' }} /><col style={{ width: '42%' }} /><col style={{ width: '13.5%' }} /><col style={{ width: '21.5%' }} /></colgroup>
            <tbody>
              <tr>
                <td colSpan={2} className="!border-t-0 !border-l-0">
                  <div className="flex items-center gap-1">
                    <span className="font-bold whitespace-nowrap">
                      Registration No :
                    </span>
                    <input
                      type="text"
                      value={payload.registrationNo}
                      onChange={(e) =>
                        updateField('registrationNo', e.target.value)
                      }
                      placeholder="No. Reg..."
                      className="inline-input no-print !py-0 !px-1 text-[7.6pt]"
                    />
                    <span className="print-only text-[7.6pt] font-semibold">
                      {payload.registrationNo}
                    </span>
                  </div>
                </td>

                <td
                  rowSpan={3}
                  className="!border-t-0 text-center align-middle px-2"
                >
                  <textarea
                    value={payload.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    rows={3}
                    placeholder="(title) — Ketik Judul Ide Kaizen di sini..."
                    className="inline-textarea no-print text-center font-bold text-[10.5pt] leading-[1.25] !mb-0 !py-1"
                  />
                  <div className="print-only print-only-block font-bold text-[10.5pt] leading-[1.25] text-center whitespace-pre-wrap">
                    {payload.title.trim() || '(title)'}
                  </div>
                </td>

                <td className="!border-t-0 font-semibold whitespace-nowrap bg-slate-50/70">
                  Comment Plant Manager/ COO
                </td>
                <td className="!border-t-0 !border-r-0">
                  <input
                    type="text"
                    value={payload.commentPlantManager}
                    onChange={(e) =>
                      updateField('commentPlantManager', e.target.value)
                    }
                    placeholder="Komentar PM / COO..."
                    className="inline-input no-print !py-0 !px-1 text-[7.5pt]"
                  />
                  <span className="print-only text-[7.5pt]">
                    {payload.commentPlantManager}
                  </span>
                </td>
              </tr>

              <tr>
                <td
                  colSpan={2}
                  className="!border-l-0 text-center font-bold bg-slate-100/90 !py-[1.5px]"
                >
                  Project Timeline
                </td>
                <td className="font-semibold whitespace-nowrap bg-slate-50/70">
                  Comment Judges
                </td>
                <td className="!border-r-0">
                  <input
                    type="text"
                    value={payload.commentJudges}
                    onChange={(e) =>
                      updateField('commentJudges', e.target.value)
                    }
                    placeholder="Komentar Juri..."
                    className="inline-input no-print !py-0 !px-1 text-[7.5pt]"
                  />
                  <span className="print-only text-[7.5pt]">
                    {payload.commentJudges}
                  </span>
                </td>
              </tr>

              <tr>
                <td className="!border-l-0 !py-[2px]">
                  <div className="text-[6.8pt] font-semibold text-slate-700 leading-none mb-[2px]">
                    Start Date
                  </div>
                  <input
                    type="date"
                    value={payload.startDate}
                    onChange={(e) => updateField('startDate', e.target.value)}
                    className="inline-input no-print !py-0 !px-0.5 text-[7.3pt]"
                  />
                  <span className="print-only text-[7.6pt] font-medium">
                    {formatShortDate(payload.startDate)}
                  </span>
                </td>
                <td className="!py-[2px]">
                  <div className="text-[6.8pt] font-semibold text-slate-700 leading-none mb-[2px]">
                    Finish Date
                  </div>
                  <input
                    type="date"
                    value={payload.finishDate}
                    onChange={(e) => updateField('finishDate', e.target.value)}
                    className="inline-input no-print !py-0 !px-0.5 text-[7.3pt]"
                  />
                  <span className="print-only text-[7.6pt] font-medium">
                    {formatShortDate(payload.finishDate)}
                  </span>
                </td>
                <td className="font-semibold whitespace-nowrap bg-slate-50/70">
                  Project Area
                </td>
                <td className="!border-r-0">
                  <input
                    type="text"
                    value={payload.projectArea}
                    onChange={(e) => updateField('projectArea', e.target.value)}
                    placeholder="Area / Line..."
                    className="inline-input no-print !py-0 !px-1 text-[7.5pt]"
                  />
                  <span className="print-only text-[7.5pt] font-medium">
                    {payload.projectArea}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>

          {/* SECTION 2: CREATOR IDENTITY BAR */}
          <div className="grid grid-cols-[30%_18%_26%_26%] border-b border-black text-[7.6pt] shrink-0">
            <div className="border-r border-black px-1.5 py-[3px] flex items-center gap-1.5">
              <span className="font-bold whitespace-nowrap">Name :</span>
              <div className="autocomplete-wrapper flex-1 min-w-0">
                <input
                  type="text"
                  value={payload.nama}
                  onFocus={() => setShowMpDropdown(true)}
                  onBlur={() => setTimeout(() => setShowMpDropdown(false), 150)}
                  onChange={(e) => handleNamaChange(e.target.value)}
                  placeholder="Cari / Ketik Nama..."
                  className="inline-input no-print !py-0 !px-1 text-[7.6pt]"
                />
                <span className="print-only font-semibold truncate">
                  {payload.nama}
                </span>
                {showMpDropdown && (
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
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {mp.nik}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="border-r border-black px-1.5 py-[3px] flex items-center gap-1.5">
              <span className="font-bold whitespace-nowrap">NIK :</span>
              <input
                type="text"
                value={payload.nik}
                onChange={(e) => updateField('nik', e.target.value)}
                placeholder="NIK..."
                className="inline-input no-print !py-0 !px-1 text-[7.6pt]"
              />
              <span className="print-only font-semibold">{payload.nik}</span>
            </div>

            <div className="border-r border-black px-1.5 py-[3px] flex items-center gap-1.5">
              <span className="font-bold whitespace-nowrap">Department :</span>
              <input
                type="text"
                value={payload.department}
                onChange={(e) => updateField('department', e.target.value)}
                placeholder="Departemen..."
                className="inline-input no-print !py-0 !px-1 text-[7.6pt]"
              />
              <span className="print-only font-semibold">
                {payload.department}
              </span>
            </div>

            <div className="px-1.5 py-[3px] flex items-center gap-1.5">
              <span className="font-bold whitespace-nowrap">Section :</span>
              <input
                type="text"
                value={payload.section}
                onChange={(e) => updateField('section', e.target.value)}
                placeholder="Section / Line..."
                className="inline-input no-print !py-0 !px-1 text-[7.6pt]"
              />
              <span className="print-only font-semibold">{payload.section}</span>
            </div>
          </div>

          {/* SECTION 3: IDEA CLASSIFICATION & PERIOD */}
          <div className="grid grid-cols-[18%_56%_26%] border-b border-black text-[7.6pt] shrink-0">
            <div className="border-r border-black px-1.5 py-[3px] font-bold bg-slate-50/70 flex items-center">
              Idea Classification
            </div>

            <div className="border-r border-black px-2 py-[3px] flex items-center justify-around gap-2">
              {CLASSIFICATION_ITEMS.map((item) => {
                const checked = payload.classification[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleClassification(item.key)}
                    className="inline-flex items-center gap-1.5 cursor-pointer select-none bg-transparent border-0 p-0 text-black"
                  >
                    <span
                      className={`inline-flex items-center justify-center w-[14px] h-[14px] border border-black text-[9pt] font-bold leading-none ${
                        checked ? 'bg-amber-200 dms-check-box' : 'bg-white'
                      }`}
                    >
                      {checked ? '✓' : ''}
                    </span>
                    <span className="font-semibold">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="px-1.5 py-[3px] flex items-center gap-1.5">
              <span className="font-bold whitespace-nowrap">Period :</span>
              <input
                type="text"
                value={payload.period}
                onChange={(e) => updateField('period', e.target.value)}
                placeholder="Q1 / Bulan Tahun..."
                className="inline-input no-print !py-0 !px-1 text-[7.6pt]"
              />
              <span className="print-only font-semibold">{payload.period}</span>
            </div>
          </div>

          {/* SECTION 4: BEFORE / AFTER (50% / 50%) */}
          <div className="grid grid-cols-2 border-b border-black flex-[1.55] min-h-0">
            {/* BEFORE */}
            <div className="border-r border-black flex flex-col min-h-0">
              <div className="kaizen-band-header">BEFORE</div>
              <div className="grid grid-cols-[56%_44%] flex-1 min-h-0">
                {/* Before Image */}
                <div className="border-r border-black p-1.5 flex flex-col items-center justify-center relative overflow-hidden bg-white">
                  {payload.beforeImageDataUrl ? (
                    <>
                      <img
                        src={payload.beforeImageDataUrl}
                        alt="Before Kaizen"
                        className="max-w-full max-h-full object-contain"
                      />
                      <div className="no-print absolute top-1 right-1 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => beforeImgInputRef.current?.click()}
                          className="px-1.5 py-0.5 text-[10px] font-semibold bg-white/95 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs"
                        >
                          Ganti
                        </button>
                        <button
                          type="button"
                          onClick={() => updateField('beforeImageDataUrl', '')}
                          className="p-1 bg-white/95 border border-red-200 rounded text-red-600 hover:bg-red-50 cursor-pointer shadow-xs"
                          aria-label="Hapus foto before"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => beforeImgInputRef.current?.click()}
                      className="no-print w-full h-full border border-dashed border-amber-400 bg-amber-50/50 hover:bg-amber-50 rounded flex flex-col items-center justify-center gap-1 text-amber-800 cursor-pointer transition-colors"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span className="text-[10px] font-semibold">
                        Upload Foto / Sketsa Before
                      </span>
                    </button>
                  )}
                  <input
                    ref={beforeImgInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden no-print"
                    onChange={(e) =>
                      handleUploadSectionImage('beforeImageDataUrl', e)
                    }
                  />
                </div>

                {/* Before Description */}
                <div className="flex flex-col min-h-0">
                  <div className="kaizen-sub-header">Description</div>
                  <div className="flex-1 p-1 min-h-0 overflow-hidden">
                    <textarea
                      value={payload.beforeDescription}
                      onChange={(e) =>
                        updateField('beforeDescription', e.target.value)
                      }
                      placeholder="Jelaskan kondisi sebelum perbaikan (masalah, kendala, pemborosan)..."
                      className="kaizen-textarea no-print"
                    />
                    <div className="print-only print-only-block text-[7.8pt] leading-[1.28] whitespace-pre-wrap break-words">
                      {payload.beforeDescription}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* AFTER */}
            <div className="flex flex-col min-h-0">
              <div className="kaizen-band-header">AFTER</div>
              <div className="grid grid-cols-[56%_44%] flex-1 min-h-0">
                {/* After Image */}
                <div className="border-r border-black p-1.5 flex flex-col items-center justify-center relative overflow-hidden bg-white">
                  {payload.afterImageDataUrl ? (
                    <>
                      <img
                        src={payload.afterImageDataUrl}
                        alt="After Kaizen"
                        className="max-w-full max-h-full object-contain"
                      />
                      <div className="no-print absolute top-1 right-1 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => afterImgInputRef.current?.click()}
                          className="px-1.5 py-0.5 text-[10px] font-semibold bg-white/95 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs"
                        >
                          Ganti
                        </button>
                        <button
                          type="button"
                          onClick={() => updateField('afterImageDataUrl', '')}
                          className="p-1 bg-white/95 border border-red-200 rounded text-red-600 hover:bg-red-50 cursor-pointer shadow-xs"
                          aria-label="Hapus foto after"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => afterImgInputRef.current?.click()}
                      className="no-print w-full h-full border border-dashed border-amber-400 bg-amber-50/50 hover:bg-amber-50 rounded flex flex-col items-center justify-center gap-1 text-amber-800 cursor-pointer transition-colors"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span className="text-[10px] font-semibold">
                        Upload Foto / Sketsa After
                      </span>
                    </button>
                  )}
                  <input
                    ref={afterImgInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden no-print"
                    onChange={(e) =>
                      handleUploadSectionImage('afterImageDataUrl', e)
                    }
                  />
                </div>

                {/* After Description */}
                <div className="flex flex-col min-h-0">
                  <div className="kaizen-sub-header">Description</div>
                  <div className="flex-1 p-1 min-h-0 overflow-hidden">
                    <textarea
                      value={payload.afterDescription}
                      onChange={(e) =>
                        updateField('afterDescription', e.target.value)
                      }
                      placeholder="Jelaskan kondisi setelah perbaikan dan cara kerjanya..."
                      className="kaizen-textarea no-print"
                    />
                    <div className="print-only print-only-block text-[7.8pt] leading-[1.28] whitespace-pre-wrap break-words">
                      {payload.afterDescription}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 5: BENCHMARK DATA / BENEFIT (50% / 50%) */}
          <div className="grid grid-cols-2 border-b border-black flex-[0.95] min-h-0">
            {/* BENCHMARK DATA */}
            <div className="border-r border-black flex flex-col min-h-0">
              <div className="kaizen-band-header">BENCHMARK DATA</div>
              <div className="grid grid-cols-2 flex-1 min-h-0">
                <div className="border-r border-black flex flex-col min-h-0">
                  <div className="kaizen-sub-header">QUANTITATIVE</div>
                  <div className="flex-1 p-1 min-h-0 overflow-hidden">
                    <textarea
                      value={payload.benchmarkQuantitative}
                      onChange={(e) =>
                        updateField('benchmarkQuantitative', e.target.value)
                      }
                      placeholder="Data terukur sebelum perbaikan (cycle time, reject, biaya)..."
                      className="kaizen-textarea no-print"
                    />
                    <div className="print-only print-only-block text-[7.6pt] leading-[1.26] whitespace-pre-wrap break-words">
                      {payload.benchmarkQuantitative}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col min-h-0">
                  <div className="kaizen-sub-header">QUALITATIVE</div>
                  <div className="flex-1 p-1 min-h-0 overflow-hidden">
                    <textarea
                      value={payload.benchmarkQualitative}
                      onChange={(e) =>
                        updateField('benchmarkQualitative', e.target.value)
                      }
                      placeholder="Kondisi kualitatif sebelum perbaikan..."
                      className="kaizen-textarea no-print"
                    />
                    <div className="print-only print-only-block text-[7.6pt] leading-[1.26] whitespace-pre-wrap break-words">
                      {payload.benchmarkQualitative}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* BENEFIT */}
            <div className="flex flex-col min-h-0">
              <div className="kaizen-band-header">BENEFIT</div>
              <div className="grid grid-cols-2 flex-1 min-h-0">
                <div className="border-r border-black flex flex-col min-h-0">
                  <div className="kaizen-sub-header">QUANTITATIVE</div>
                  <div className="flex-1 p-1 min-h-0 overflow-hidden">
                    <textarea
                      value={payload.benefitQuantitative}
                      onChange={(e) =>
                        updateField('benefitQuantitative', e.target.value)
                      }
                      placeholder="Manfaat terukur (penghematan waktu/biaya/defect)..."
                      className="kaizen-textarea no-print"
                    />
                    <div className="print-only print-only-block text-[7.6pt] leading-[1.26] whitespace-pre-wrap break-words">
                      {payload.benefitQuantitative}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col min-h-0">
                  <div className="kaizen-sub-header">QUALITATIVE</div>
                  <div className="flex-1 p-1 min-h-0 overflow-hidden">
                    <textarea
                      value={payload.benefitQualitative}
                      onChange={(e) =>
                        updateField('benefitQualitative', e.target.value)
                      }
                      placeholder="Manfaat kualitatif (ergonomi, safety, 5S)..."
                      className="kaizen-textarea no-print"
                    />
                    <div className="print-only print-only-block text-[7.6pt] leading-[1.26] whitespace-pre-wrap break-words">
                      {payload.benefitQualitative}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 6: FOOTER — 4 BLANK SIGN-OFF COLUMNS + RATING IDEA MATRIX */}
          <div className="grid grid-cols-2 shrink-0">
            {/* Left 4 Signature Columns (Wet-Ink Only, No QR) */}
            <div className="grid grid-cols-4 border-r border-black text-[7.4pt]">
              {(
                [
                  { label: 'Ideas Creator', key: 'creatorInitial' },
                  { label: 'Direct Superior', key: 'superiorInitial' },
                  { label: 'Dept. Head', key: 'deptHeadInitial' },
                  { label: 'Plant Manager', key: 'plantManagerInitial' },
                ] as const
              ).map((col, idx) => (
                <div
                  key={col.key}
                  className={`flex flex-col ${
                    idx < 3 ? 'border-r border-black' : ''
                  }`}
                >
                  <div className="text-center font-bold bg-slate-100/90 border-b border-black py-[2px] px-1 whitespace-nowrap">
                    {col.label}
                  </div>
                  <div className="h-[44px] px-1 pt-[2px] border-b border-black flex flex-col justify-between">
                    <span className="text-[6.8pt] text-slate-700">Sign :</span>
                  </div>
                  <div className="px-1 py-[2px] flex items-center gap-1">
                    <span className="text-[6.8pt] whitespace-nowrap">
                      Initial :
                    </span>
                    <input
                      type="text"
                      value={payload[col.key]}
                      onChange={(e) => updateField(col.key, e.target.value)}
                      placeholder="..."
                      className="inline-input no-print !py-0 !px-1 text-[7.2pt]"
                    />
                    <span className="print-only text-[7.2pt] font-semibold truncate">
                      {payload[col.key]}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Rating Idea Matrix */}
            <div className="flex flex-col text-[7.4pt]">
              <div className="font-bold bg-slate-100/90 border-b border-black px-2 py-[2px]">
                Rating Idea :
              </div>
              <table className="w-full border-collapse table-fixed flex-1">
                <colgroup><col style={{ width: '28%' }} /><col style={{ width: '9%' }} /><col style={{ width: '9%' }} /><col style={{ width: '9%' }} /><col style={{ width: '9%' }} /><col style={{ width: '9%' }} /><col style={{ width: '27%' }} /></colgroup>
                <tbody>
                  {RATING_ROWS.map((row, rowIdx) => (
                    <tr key={row.letter}>
                      <td className="kaizen-rating-cell !border-l-0 !text-left px-1.5 font-semibold">
                        {row.label}
                      </td>
                      <td className="kaizen-rating-cell font-bold bg-slate-50">
                        {row.letter}
                      </td>
                      {row.codes.map((code) => {
                        const fullCode = `${row.letter}${code}`;
                        const isSelected = payload.ratingIdea === fullCode;
                        return (
                          <td
                            key={fullCode}
                            className="kaizen-rating-cell cursor-pointer select-none"
                            onClick={() => toggleRating(fullCode)}
                            title={`Klik untuk pilih rating ${fullCode}`}
                          >
                            <span
                              className={
                                isSelected ? 'kaizen-rating-selected' : ''
                              }
                            >
                              {code}
                            </span>
                          </td>
                        );
                      })}
                      {rowIdx === 0 && (
                        <td
                          rowSpan={3}
                          className="kaizen-rating-cell !border-r-0 !align-top !text-center pt-1"
                        >
                          <div className="text-[7pt] font-semibold">
                            Initial &amp; Paraf
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
