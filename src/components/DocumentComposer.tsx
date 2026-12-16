import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileEdit,
  ImagePlus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  buildPmkUraianPreviewText,
  getKeteranganOptions,
  MUTASI_KETERANGAN,
  TEMPLATES_META,
} from '../data/templates';
import { createEmptyLemburRow } from '../services/documentDefaults';
import { compressImageFile } from '../services/imageUtils';
import {
  CutiPayload,
  CutiTypeKey,
  DocumentAttachmentItem,
  DocumentModuleId,
  DocumentPayload,
  KaizenClassification,
  KaizenPayload,
  LemburPayload,
  LemburRowItem,
  Manpower,
  PmkPayload,
  UraianTemplateKey,
} from '../types';
import { buildMpIndex, SearchableMpInput } from './SearchableMpInput';

interface DocumentComposerProps {
  docType: DocumentModuleId;
  payload: DocumentPayload;
  onChangePayload: (
    updater: (prev: DocumentPayload) => DocumentPayload
  ) => void;
  attachments: DocumentAttachmentItem[];
  onChangeAttachments: (
    updater: (prev: DocumentAttachmentItem[]) => DocumentAttachmentItem[]
  ) => void;
  mpDatabase: Manpower[];
  onReset: () => void;
  onSwitchToInline: () => void;
  onPreview: () => void;
  onDownloadPdf: () => void;
  isExportingPdf: boolean;
}

const CUTI_KHUSUS_OPTIONS: {
  key: Exclude<CutiTypeKey, 'tahunan' | 'hamil'>;
  label: string;
}[] = [
  { key: 'menikah', label: 'Pekerja Menikah' },
  { key: 'menikahkan', label: 'Menikahkan anak' },
  { key: 'khitan', label: 'Mengkhitankan / Membaptiskan anak' },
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
    label: 'Anggota keluarga dalam satu rumah meninggal dunia',
  },
  { key: 'bencana', label: 'Bencana alam (banjir, kebakaran dll)' },
];

const KAIZEN_CLASS_OPTIONS: {
  key: keyof KaizenClassification;
  label: string;
}[] = [
  { key: 'quality', label: 'Quality' },
  { key: 'cost', label: 'Cost' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'safety', label: 'Safety' },
];

const KAIZEN_RATING_GROUPS = [
  { label: 'To Standarized (A)', codes: ['A1', 'A2', 'Aa', 'Ab'] },
  { label: 'To Improve (B)', codes: ['B1', 'B2', 'Ba', 'Bb'] },
  { label: 'To Create (C)', codes: ['C1', 'C2', 'Ca', 'Cb'] },
] as const;

function computeInclusiveDays(startIso: string, endIso: string): string | null {
  if (!startIso || !endIso) return null;
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  if ([sy, sm, sd, ey, em, ed].some((n) => Number.isNaN(n))) return null;
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  if (endUtc < startUtc) return null;
  return String(Math.round((endUtc - startUtc) / 86400000) + 1);
}

function computeOvertimeHoursLabel(start: string, end: string): string {
  const m1 = start.match(/^(\d{1,2}):(\d{2})$/);
  const m2 = end.match(/^(\d{1,2}):(\d{2})$/);
  if (!m1 || !m2) return '';
  const startMin = parseInt(m1[1], 10) * 60 + parseInt(m1[2], 10);
  let endMin = parseInt(m2[1], 10) * 60 + parseInt(m2[2], 10);
  if (endMin < startMin) endMin += 24 * 60;
  const diffHours =
    Math.max(0, Math.round(((endMin - startMin) / 60) * 10) / 10);
  if (diffHours === 0) return '';
  return `${diffHours} Jam`;
}

export const DocumentComposer: React.FC<DocumentComposerProps> = ({
  docType,
  payload,
  onChangePayload,
  attachments,
  onChangeAttachments,
  mpDatabase,
  onReset,
  onSwitchToInline,
  onPreview,
  onDownloadPdf,
  isExportingPdf,
}) => {
  const [showOptionalSection, setShowOptionalSection] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const kaizenBeforeInputRef = useRef<HTMLInputElement>(null);
  const kaizenAfterInputRef = useRef<HTMLInputElement>(null);

  const mpIndexBundle = useMemo(() => buildMpIndex(mpDatabase), [mpDatabase]);

  const updatePmk = (updater: (prev: PmkPayload) => PmkPayload) => {
    onChangePayload((prev) => updater(prev as PmkPayload));
  };

  const updateCuti = (updater: (prev: CutiPayload) => CutiPayload) => {
    onChangePayload((prev) => updater(prev as CutiPayload));
  };

  const updateLembur = (updater: (prev: LemburPayload) => LemburPayload) => {
    onChangePayload((prev) => updater(prev as LemburPayload));
  };

  const updateKaizen = (updater: (prev: KaizenPayload) => KaizenPayload) => {
    onChangePayload((prev) => updater(prev as KaizenPayload));
  };

  const handleUploadAttachments = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadError(null);
    const remainingSlots = Math.max(0, 10 - attachments.length);
    const chosen = Array.from(files).slice(0, remainingSlots);
    const nextItems: DocumentAttachmentItem[] = [];

    for (let i = 0; i < chosen.length; i++) {
      const file = chosen[i];
      if (!file.type.startsWith('image/')) continue;
      try {
        const compressed = await compressImageFile(
          file,
          1200,
          'image/jpeg',
          0.78
        );
        nextItems.push({
          id: `att_${Date.now()}_${i}`,
          imageDataUrl: compressed,
          caption: file.name.replace(/\.[^.]+$/, ''),
          order: attachments.length + i,
        });
      } catch {
        setUploadError('Salah satu gambar gagal diproses.');
      }
    }

    if (nextItems.length > 0) {
      onChangeAttachments((prev) => [...prev, ...nextItems]);
    }
    e.target.value = '';
  };

  const handleKaizenPhotoUpload = async (
    field: 'beforeImageDataUrl' | 'afterImageDataUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const compressed = await compressImageFile(file, 1100, 'image/jpeg', 0.82);
      updateKaizen((prev) => ({ ...prev, [field]: compressed }));
    } catch {
      setUploadError('Gagal memproses file foto Kaizen.');
    } finally {
      e.target.value = '';
    }
  };

  const pmk = docType === 'pmk' ? (payload as PmkPayload) : null;
  const cuti = docType === 'cuti' ? (payload as CutiPayload) : null;
  const lembur = docType === 'lembur' ? (payload as LemburPayload) : null;
  const kaizen = docType === 'kaizen' ? (payload as KaizenPayload) : null;

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12">
      {/* MODULE 1: PMK */}
      {pmk && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-ui-display text-sm font-bold text-slate-900 m-0">
                Data Pemberitahuan Mutasi Karyawan (FRM-HRD-003)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-0">
                Isi data manpower, jenis mutasi, dan uraian pemberitahuan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Departemen
              </label>
              <input
                type="text"
                value={pmk.departemen}
                onChange={(e) =>
                  updatePmk((prev) => ({ ...prev, departemen: e.target.value }))
                }
                placeholder="Isi nama departemen (contoh: Produksi Export)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pada Tanggal
              </label>
              <input
                type="date"
                value={pmk.padaTanggal}
                onChange={(e) =>
                  updatePmk((prev) => ({ ...prev, padaTanggal: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Atas Nama (Cari dari Database MP)
              </label>
              <SearchableMpInput
                value={pmk.nama}
                indexedMp={mpIndexBundle.indexed}
                placeholder="Ketik nama atau NIK manpower..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                onChangeText={(val) =>
                  updatePmk((prev) => ({ ...prev, nama: val }))
                }
                onSelectMp={(mp) => {
                  updatePmk((prev) => ({
                    ...prev,
                    nama: mp.nama,
                    nik: mp.nik,
                  }));
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIK
              </label>
              <input
                type="text"
                value={pmk.nik}
                onChange={(e) =>
                  updatePmk((prev) => ({ ...prev, nik: e.target.value }))
                }
                placeholder="Terisi otomatis atau ketik manual"
                className="w-full px-3 py-2 text-sm font-ui-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Terjadi Mutasi No.
              </label>
              <select
                value={pmk.mutasiNo}
                onChange={(e) => {
                  const nextNo = e.target.value;
                  const opts = getKeteranganOptions(nextNo);
                  updatePmk((prev) => ({
                    ...prev,
                    mutasiNo: nextNo,
                    ketKanan: opts[0],
                  }));
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 bg-white"
              >
                {Array.from({ length: 13 }, (_, idx) => {
                  const num = String(idx + 1);
                  const desc = MUTASI_KETERANGAN[num] || 'Lain- lain';
                  return (
                    <option key={num} value={num}>
                      No. {num} — {desc}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keterangan Kanan
              </label>
              <select
                value={pmk.ketKanan}
                onChange={(e) =>
                  updatePmk((prev) => ({ ...prev, ketKanan: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 bg-white"
              >
                {getKeteranganOptions(pmk.mutasiNo).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Template Redaksi Uraian
              </label>
              <select
                value={pmk.activeTemplate}
                onChange={(e) => {
                  const key = e.target.value as UraianTemplateKey;
                  updatePmk((prev) => {
                    if (key !== 'custom' && TEMPLATES_META[key]) {
                      const meta = TEMPLATES_META[key];
                      const opts = getKeteranganOptions(meta.mutasiNo);
                      return {
                        ...prev,
                        activeTemplate: key,
                        mutasiNo: meta.mutasiNo,
                        ketKanan: opts.includes(meta.ketKanan)
                          ? meta.ketKanan
                          : opts[0],
                      };
                    }
                    return { ...prev, activeTemplate: key };
                  });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 bg-white"
              >
                <optgroup label="Default">
                  <option value="absen_manual">
                    Lupa ID Card (Absen Manual)
                  </option>
                </optgroup>
                <optgroup label="Perihal Kontrak">
                  <option value="kontrak_perpanjang">
                    Perpanjang Kontrak Selanjutnya
                  </option>
                  <option value="kontrak_tidak">
                    Tidak Diperpanjang Kontrak
                  </option>
                  <option value="kontrak_magang">
                    Perpanjang Magang (3 Bulan)
                  </option>
                </optgroup>
                <optgroup label="Perihal Izin / Sakit (Staff Up)">
                  <option value="izin_pribadi">Izin Keperluan Pribadi</option>
                  <option value="izin_sakit">Sakit</option>
                </optgroup>
                <optgroup label="Perihal Revisi / IMP / Pulang">
                  <option value="revisi_ganti_hari">Off Ganti Hari</option>
                  <option value="revisi_meninggalkan_plant">
                    Izin Meninggalkan Plant
                  </option>
                  <option value="revisi_pulang_sakit">
                    Izin Pulang (Sakit)
                  </option>
                </optgroup>
                <optgroup label="Mutasi & Setting Shift">
                  <option value="mutasi_karyawan">Mutasi Karyawan</option>
                  <option value="setting_shift">Setting Shift</option>
                </optgroup>
                <option value="custom">Tulis Uraian Manual</option>
              </select>
            </div>

            {pmk.activeTemplate === 'izin_pribadi' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Tidak Masuk
                  </label>
                  <input
                    type="date"
                    value={pmk.izinDate}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        izinDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alasan Izin
                  </label>
                  <input
                    type="text"
                    value={pmk.izinReason}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        izinReason: e.target.value,
                      }))
                    }
                    placeholder="Contoh: keperluan keluarga"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            {pmk.activeTemplate === 'izin_sakit' && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mulai Tanggal Sakit
                </label>
                <input
                  type="date"
                  value={pmk.sakitDate}
                  onChange={(e) =>
                    updatePmk((prev) => ({
                      ...prev,
                      sakitDate: e.target.value,
                    }))
                  }
                  className="w-full max-w-xs px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
            )}

            {pmk.activeTemplate === 'revisi_ganti_hari' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ON HKW
                  </label>
                  <input
                    type="date"
                    value={pmk.onHkwDate}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        onHkwDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    OFF HKW
                  </label>
                  <input
                    type="date"
                    value={pmk.offHkwDate}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        offHkwDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            {pmk.activeTemplate === 'revisi_meninggalkan_plant' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hari / Tanggal
                  </label>
                  <input
                    type="date"
                    value={pmk.leaveDate}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        leaveDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mulai Pukul
                  </label>
                  <input
                    type="time"
                    value={pmk.leaveTime}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        leaveTime: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alasan
                  </label>
                  <input
                    type="text"
                    value={pmk.leaveReason}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        leaveReason: e.target.value,
                      }))
                    }
                    placeholder="Alasan meninggalkan plant"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            {pmk.activeTemplate === 'revisi_pulang_sakit' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hari / Tanggal
                  </label>
                  <input
                    type="date"
                    value={pmk.sickEarlyDate}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        sickEarlyDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mulai Pukul
                  </label>
                  <input
                    type="time"
                    value={pmk.sickEarlyTime}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        sickEarlyTime: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            {pmk.activeTemplate === 'mutasi_karyawan' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Departemen Awal
                  </label>
                  <input
                    type="text"
                    value={pmk.deptAwal}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        deptAwal: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Departemen Baru
                  </label>
                  <input
                    type="text"
                    value={pmk.deptBaru}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        deptBaru: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mulai Tanggal
                  </label>
                  <input
                    type="date"
                    value={pmk.mutasiStartDate}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        mutasiStartDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            {pmk.activeTemplate === 'setting_shift' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shift Awal
                  </label>
                  <input
                    type="text"
                    value={pmk.shiftAwal}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        shiftAwal: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shift Baru
                  </label>
                  <input
                    type="text"
                    value={pmk.shiftBaru}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        shiftBaru: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mulai Tanggal
                  </label>
                  <input
                    type="date"
                    value={pmk.shiftStartDate}
                    onChange={(e) =>
                      updatePmk((prev) => ({
                        ...prev,
                        shiftStartDate: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            {pmk.activeTemplate === 'custom' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Isi Uraian Manual
                </label>
                <textarea
                  rows={4}
                  value={pmk.customUraian}
                  onChange={(e) =>
                    updatePmk((prev) => ({
                      ...prev,
                      customUraian: e.target.value,
                    }))
                  }
                  placeholder="Ketik redaksi uraian pemberitahuan mutasi..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Pratinjau Teks Redaksi Uraian
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const rendered = buildPmkUraianPreviewText(pmk);
                      updatePmk((prev) => ({
                        ...prev,
                        activeTemplate: 'custom',
                        customUraian: rendered,
                      }));
                    }}
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    Edit Teks Ini Secara Manual
                  </button>
                </div>
                <textarea
                  rows={4}
                  readOnly
                  value={buildPmkUraianPreviewText(pmk)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-700 focus:outline-none leading-relaxed"
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Pemohon (Purwakarta)
                </label>
                <input
                  type="date"
                  value={pmk.tglPemohon}
                  onChange={(e) =>
                    updatePmk((prev) => ({
                      ...prev,
                      tglPemohon: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Pemohon (Opsional)
                </label>
                <input
                  type="text"
                  value={pmk.namaPemohon}
                  onChange={(e) =>
                    updatePmk((prev) => ({
                      ...prev,
                      namaPemohon: e.target.value,
                    }))
                  }
                  placeholder="Nama yang tertera di kolom pemohon"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* Optional Salary & HRD Section */}
            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowOptionalSection((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {showOptionalSection ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
                Kolom Usulan Gaji &amp; Catatan HRD (Opsional)
              </button>

              {showOptionalSection && (
                <div className="mt-3 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold text-slate-700 uppercase m-0">
                        Data Lama
                      </p>
                      <input
                        type="text"
                        placeholder="Tanggal Masuk"
                        value={pmk.gajiLama.tglMasuk}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            gajiLama: {
                              ...prev.gajiLama,
                              tglMasuk: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Jabatan Lama"
                        value={pmk.gajiLama.jabatan}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            gajiLama: {
                              ...prev.gajiLama,
                              jabatan: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Golongan Lama"
                        value={pmk.gajiLama.golongan}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            gajiLama: {
                              ...prev.gajiLama,
                              golongan: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Gaji Sekarang"
                        value={pmk.gajiLama.gajiSekarang}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            gajiLama: {
                              ...prev.gajiLama,
                              gajiSekarang: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                    </div>

                    <div className="space-y-2.5">
                      <p className="text-xs font-bold text-slate-700 uppercase m-0">
                        Data Baru
                      </p>
                      <input
                        type="text"
                        placeholder="Mulai Tanggal"
                        value={pmk.gajiBaru.mulaiTgl}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            gajiBaru: {
                              ...prev.gajiBaru,
                              mulaiTgl: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Jabatan Baru"
                        value={pmk.gajiBaru.jabatan}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            gajiBaru: {
                              ...prev.gajiBaru,
                              jabatan: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Golongan Baru"
                        value={pmk.gajiBaru.golongan}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            gajiBaru: {
                              ...prev.gajiBaru,
                              golongan: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Usulan Gaji"
                        value={pmk.gajiBaru.usulanGaji}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            gajiBaru: {
                              ...prev.gajiBaru,
                              usulanGaji: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tanggal Catatan HRD
                      </label>
                      <input
                        type="date"
                        value={pmk.catatanHrdTanggal}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            catatanHrdTanggal: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama PIC HRD
                      </label>
                      <input
                        type="text"
                        value={pmk.catatanHrdNama}
                        onChange={(e) =>
                          updatePmk((prev) => ({
                            ...prev,
                            catatanHrdNama: e.target.value,
                          }))
                        }
                        placeholder="Kosongkan untuk garis titik-titik"
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* MODULE 2: CUTI */}
      {cuti && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h2 className="font-ui-display text-sm font-bold text-slate-900 m-0">
              Data Permohonan Cuti (FRM-HRD-012)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">
              Pilih manpower, jenis cuti, rentang tanggal, dan alasan cuti.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Karyawan (Cari dari Database MP)
              </label>
              <SearchableMpInput
                value={cuti.nama}
                indexedMp={mpIndexBundle.indexed}
                placeholder="Ketik nama atau NIK..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                onChangeText={(val) =>
                  updateCuti((prev) => ({ ...prev, nama: val }))
                }
                onSelectMp={(mp) => {
                  updateCuti((prev) => ({
                    ...prev,
                    nama: mp.nama,
                    nik: mp.nik,
                    bagianDept: mp.lineDetail || prev.bagianDept,
                    mulaiBekerja: mp.joinDate || prev.mulaiBekerja,
                  }));
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIK
              </label>
              <input
                type="text"
                value={cuti.nik}
                onChange={(e) =>
                  updateCuti((prev) => ({ ...prev, nik: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm font-ui-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bagian / Dept.
              </label>
              <input
                type="text"
                value={cuti.bagianDept}
                onChange={(e) =>
                  updateCuti((prev) => ({
                    ...prev,
                    bagianDept: e.target.value,
                  }))
                }
                placeholder="Terisi otomatis dari Line Detail atau ketik..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jabatan
              </label>
              <select
                value={cuti.jabatan}
                onChange={(e) =>
                  updateCuti((prev) => ({ ...prev, jabatan: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">-- Pilih Jabatan --</option>
                <option value="Operator">Operator</option>
                <option value="Leader">Leader</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mulai Bekerja
              </label>
              <input
                type="date"
                value={cuti.mulaiBekerja}
                onChange={(e) =>
                  updateCuti((prev) => ({
                    ...prev,
                    mulaiBekerja: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Pengajuan (Purwakarta)
              </label>
              <input
                type="date"
                value={cuti.tglPemohon}
                onChange={(e) =>
                  updateCuti((prev) => ({
                    ...prev,
                    tglPemohon: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <p className="text-xs font-bold text-slate-800 uppercase tracking-wide m-0">
              Jenis Cuti Yang Diminta
            </p>

            <div className="flex flex-wrap items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="text-xs font-semibold text-slate-700 mr-1">
                Cuti Tahunan:
              </span>
              {(['✓', 'CTP', ''] as const).map((preset) => (
                <button
                  key={preset || 'clear'}
                  type="button"
                  onClick={() =>
                    updateCuti((prev) => ({ ...prev, tahunanMark: preset }))
                  }
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                    cuti.tahunanMark === preset
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {preset === '' ? 'Kosongkan' : preset}
                </button>
              ))}
              <input
                type="text"
                value={cuti.tahunanMark}
                onChange={(e) =>
                  updateCuti((prev) => ({
                    ...prev,
                    tahunanMark: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="Atau ketik ✓ / CTP"
                className="w-32 px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <label className="flex items-start gap-2 text-xs text-slate-800 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cuti.selectedJenis.hamil}
                  onChange={(e) =>
                    updateCuti((prev) => ({
                      ...prev,
                      selectedJenis: {
                        ...prev.selectedJenis,
                        hamil: e.target.checked,
                      },
                    }))
                  }
                  className="mt-0.5"
                />
                <span>Cuti Hamil / Gugur Kandungan (dilampirkan SKD)</span>
              </label>

              {CUTI_KHUSUS_OPTIONS.map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-start gap-2 text-xs text-slate-800 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={cuti.selectedJenis[opt.key]}
                    onChange={(e) =>
                      updateCuti((prev) => ({
                        ...prev,
                        selectedJenis: {
                          ...prev.selectedJenis,
                          [opt.key]: e.target.checked,
                        },
                      }))
                    }
                    className="mt-0.5"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mulai Tanggal Cuti
              </label>
              <input
                type="date"
                value={cuti.tglMulaiCuti}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  const days = computeInclusiveDays(
                    nextStart,
                    cuti.tglSelesaiCuti
                  );
                  updateCuti((prev) => ({
                    ...prev,
                    tglMulaiCuti: nextStart,
                    lamaCuti: days ?? prev.lamaCuti,
                  }));
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sampai Tanggal Cuti
              </label>
              <input
                type="date"
                value={cuti.tglSelesaiCuti}
                onChange={(e) => {
                  const nextEnd = e.target.value;
                  const days = computeInclusiveDays(cuti.tglMulaiCuti, nextEnd);
                  updateCuti((prev) => ({
                    ...prev,
                    tglSelesaiCuti: nextEnd,
                    lamaCuti: days ?? prev.lamaCuti,
                  }));
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lama Cuti (Hari)
              </label>
              <input
                type="number"
                min={0}
                value={cuti.lamaCuti}
                onChange={(e) =>
                  updateCuti((prev) => ({ ...prev, lamaCuti: e.target.value }))
                }
                placeholder="Otomatis dari tanggal"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Selama Cuti
              </label>
              <input
                type="text"
                value={cuti.alamatLine1}
                onChange={(e) =>
                  updateCuti((prev) => ({
                    ...prev,
                    alamatLine1: e.target.value,
                  }))
                }
                placeholder="Baris 1: Alamat lengkap..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg mb-2"
              />
              <input
                type="text"
                value={cuti.alamatLine2}
                onChange={(e) =>
                  updateCuti((prev) => ({
                    ...prev,
                    alamatLine2: e.target.value,
                  }))
                }
                placeholder="Baris 2 (opsional)..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Telepon
              </label>
              <input
                type="text"
                value={cuti.telepon}
                onChange={(e) =>
                  updateCuti((prev) => ({ ...prev, telepon: e.target.value }))
                }
                placeholder="08xxxxxxxxxx"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alasan Cuti
              </label>
              <input
                type="text"
                value={cuti.alasanLine1}
                onChange={(e) =>
                  updateCuti((prev) => ({
                    ...prev,
                    alasanLine1: e.target.value,
                  }))
                }
                placeholder="Jelaskan alasan / keperluan cuti..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg mb-2"
              />
              <input
                type="text"
                value={cuti.alasanLine2}
                onChange={(e) =>
                  updateCuti((prev) => ({
                    ...prev,
                    alasanLine2: e.target.value,
                  }))
                }
                placeholder="Lanjutan alasan (opsional)..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pekerjaan Dialihkan Ke
              </label>
              <SearchableMpInput
                value={cuti.dialihkanKe}
                indexedMp={mpIndexBundle.indexed}
                placeholder="Cari / ketik nama MP pengganti..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                onChangeText={(val) =>
                  updateCuti((prev) => ({ ...prev, dialihkanKe: val }))
                }
                onSelectMp={(mp) =>
                  updateCuti((prev) => ({ ...prev, dialihkanKe: mp.nama }))
                }
              />
            </div>
          </div>

          {/* Optional Persetujuan & Personalia */}
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowOptionalSection((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {showOptionalSection ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
              Kolom Persetujuan &amp; Catatan Bagian Personalia (Opsional)
            </button>

            {showOptionalSection && (
              <div className="mt-3 space-y-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Disetujui Dari Tanggal
                    </label>
                    <input
                      type="date"
                      value={cuti.disetujuiDari}
                      onChange={(e) =>
                        updateCuti((prev) => ({
                          ...prev,
                          disetujuiDari: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Disetujui Sampai Tanggal
                    </label>
                    <input
                      type="date"
                      value={cuti.disetujuiSampai}
                      onChange={(e) =>
                        updateCuti((prev) => ({
                          ...prev,
                          disetujuiSampai: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ditangguhkan s/d
                    </label>
                    <input
                      type="date"
                      value={cuti.ditangguhkanSampai}
                      onChange={(e) =>
                        updateCuti((prev) => ({
                          ...prev,
                          ditangguhkanSampai: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Atasan Ybs / SPV
                    </label>
                    <input
                      type="text"
                      value={cuti.ttdSpv}
                      onChange={(e) =>
                        updateCuti((prev) => ({
                          ...prev,
                          ttdSpv: e.target.value,
                        }))
                      }
                      placeholder="Opsional"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Dept. / Div. Head
                    </label>
                    <input
                      type="text"
                      value={cuti.ttdDeptHead}
                      onChange={(e) =>
                        updateCuti((prev) => ({
                          ...prev,
                          ttdDeptHead: e.target.value,
                        }))
                      }
                      placeholder="Opsional"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama BOD
                    </label>
                    <input
                      type="text"
                      value={cuti.ttdBod}
                      onChange={(e) =>
                        updateCuti((prev) => ({
                          ...prev,
                          ttdBod: e.target.value,
                        }))
                      }
                      placeholder="Opsional"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Bagian Personalia
                    </label>
                    <input
                      type="text"
                      value={cuti.ttdPersonalia}
                      onChange={(e) =>
                        updateCuti((prev) => ({
                          ...prev,
                          ttdPersonalia: e.target.value,
                        }))
                      }
                      placeholder="Opsional"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* MODULE 3: SPKL / LEMBUR */}
      {lembur && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h2 className="font-ui-display text-sm font-bold text-slate-900 m-0">
              Data Surat Perintah Kerja Lembur (FRM-OPS-004)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">
              Lengkapi informasi shift, section/line, serta daftar manpower yang
              lembur (maksimal 29 baris sesuai template A4).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hari, Tanggal
              </label>
              <input
                type="date"
                value={lembur.tanggal}
                onChange={(e) =>
                  updateLembur((prev) => ({
                    ...prev,
                    tanggal: e.target.value,
                    confirmTanggal: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shift / Group
              </label>
              <input
                type="text"
                value={lembur.shiftGroup}
                onChange={(e) =>
                  updateLembur((prev) => ({
                    ...prev,
                    shiftGroup: e.target.value,
                  }))
                }
                placeholder="Contoh: I / B"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Section / Line
              </label>
              <input
                type="text"
                value={lembur.sectionLine}
                onChange={(e) =>
                  updateLembur((prev) => ({
                    ...prev,
                    sectionLine: e.target.value,
                  }))
                }
                placeholder="Contoh: PP Export"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Leader
              </label>
              <input
                type="text"
                value={lembur.leader}
                onChange={(e) =>
                  updateLembur((prev) => ({
                    ...prev,
                    leader: e.target.value,
                    dibuatLeaderNama: prev.dibuatLeaderNama || e.target.value,
                  }))
                }
                placeholder="Nama Leader"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* SPKL Rows Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Daftar Manpower Lembur ({lembur.rows.length} / 29 baris)
              </span>
              <button
                type="button"
                disabled={lembur.rows.length >= 29}
                onClick={() =>
                  updateLembur((prev) => {
                    const last = prev.rows[prev.rows.length - 1];
                    const nextRow: LemburRowItem = {
                      ...createEmptyLemburRow(),
                      grup: last?.grup || '',
                      jamMulai: last?.jamMulai || '07:30',
                      jamSelesai: last?.jamSelesai || '15:15',
                      totalJam: last?.totalJam || '7 Jam',
                    };
                    return { ...prev, rows: [...prev.rows, nextRow] };
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris MP
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full border-collapse text-xs min-w-[960px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-2 py-2 text-center w-9">No</th>
                    <th className="px-2 py-2 text-left min-w-[190px]">
                      Nama MP
                    </th>
                    <th className="px-2 py-2 text-left w-28">NIK</th>
                    <th className="px-2 py-2 text-left w-36">Proses</th>
                    <th className="px-2 py-2 text-center w-16">Grup</th>
                    <th className="px-2 py-2 text-center w-16">Plan</th>
                    <th className="px-2 py-2 text-center w-16">Actual</th>
                    <th className="px-2 py-2 text-center w-20">Mulai</th>
                    <th className="px-2 py-2 text-center w-20">Selesai</th>
                    <th className="px-2 py-2 text-center w-20">Total Jam</th>
                    <th className="px-2 py-2 text-center w-24">Uang Makan</th>
                    <th className="px-2 py-2 text-right w-24">Nominal</th>
                    <th className="px-2 py-2 text-center w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lembur.rows.map((row, idx) => {
                    const updateRow = (patch: Partial<LemburRowItem>) => {
                      updateLembur((prev) => {
                        const nextRows = prev.rows.map((r, i) =>
                          i === idx ? { ...r, ...patch } : r
                        );
                        return { ...prev, rows: nextRows };
                      });
                    };

                    return (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="px-2 py-1.5 text-center font-ui-mono text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="px-1.5 py-1.5">
                          <SearchableMpInput
                            value={row.nama}
                            indexedMp={mpIndexBundle.indexed}
                            compact
                            placeholder="Cari nama MP..."
                            className="w-full px-2 py-1 border border-slate-300 rounded text-xs focus:outline-none focus:border-blue-600"
                            onChangeText={(val) => updateRow({ nama: val })}
                            onSelectMp={(mp) => {
                              updateRow({
                                nama: mp.nama,
                                nik: mp.nik,
                                proses: row.proses || mp.lineDetail || '',
                              });
                            }}
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.nik}
                            onChange={(e) => updateRow({ nik: e.target.value })}
                            className="w-full px-2 py-1 border border-slate-300 rounded font-ui-mono text-[11px]"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.proses}
                            onChange={(e) =>
                              updateRow({ proses: e.target.value })
                            }
                            placeholder="Proses / Line"
                            className="w-full px-2 py-1 border border-slate-300 rounded text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.grup}
                            onChange={(e) =>
                              updateRow({ grup: e.target.value })
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-center text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.plan}
                            onChange={(e) =>
                              updateRow({ plan: e.target.value })
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-center text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.actual}
                            onChange={(e) =>
                              updateRow({ actual: e.target.value })
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-center text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.jamMulai}
                            onChange={(e) => {
                              const nextStart = e.target.value;
                              const autoTotal = computeOvertimeHoursLabel(
                                nextStart,
                                row.jamSelesai
                              );
                              updateRow({
                                jamMulai: nextStart,
                                totalJam: autoTotal || row.totalJam,
                              });
                            }}
                            placeholder="07:30"
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-center font-ui-mono text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.jamSelesai}
                            onChange={(e) => {
                              const nextEnd = e.target.value;
                              const autoTotal = computeOvertimeHoursLabel(
                                row.jamMulai,
                                nextEnd
                              );
                              updateRow({
                                jamSelesai: nextEnd,
                                totalJam: autoTotal || row.totalJam,
                              });
                            }}
                            placeholder="15:15"
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-center font-ui-mono text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.totalJam}
                            onChange={(e) =>
                              updateRow({ totalJam: e.target.value })
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-center text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.uangMakan}
                            onChange={(e) =>
                              updateRow({ uangMakan: e.target.value })
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-center text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5">
                          <input
                            type="text"
                            value={row.nominal}
                            onChange={(e) =>
                              updateRow({ nominal: e.target.value })
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded text-right text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-1.5 text-center">
                          {lembur.rows.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateLembur((prev) => ({
                                  ...prev,
                                  rows: prev.rows.filter((_, i) => i !== idx),
                                }))
                              }
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label="Hapus baris"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Optional SPKL Footer Sign-Off Names */}
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowOptionalSection((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {showOptionalSection ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
              Pengaturan Nama Penandatangan &amp; Total Nominal (Opsional)
            </button>

            {showOptionalSection && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Confirm OK
                  </label>
                  <input
                    type="date"
                    value={lembur.confirmTanggal}
                    onChange={(e) =>
                      updateLembur((prev) => ({
                        ...prev,
                        confirmTanggal: e.target.value,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Total Nominal (RP)
                  </label>
                  <input
                    type="text"
                    value={lembur.totalNominalRp}
                    onChange={(e) =>
                      updateLembur((prev) => ({
                        ...prev,
                        totalNominalRp: e.target.value,
                      }))
                    }
                    placeholder="Contoh: 1.250.000"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Finance
                  </label>
                  <input
                    type="text"
                    value={lembur.diperiksaFinanceNama}
                    onChange={(e) =>
                      updateLembur((prev) => ({
                        ...prev,
                        diperiksaFinanceNama: e.target.value,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PIC HRD
                  </label>
                  <input
                    type="text"
                    value={lembur.diperiksaHrdNama}
                    onChange={(e) =>
                      updateLembur((prev) => ({
                        ...prev,
                        diperiksaHrdNama: e.target.value,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Disetujui (BOD)
                  </label>
                  <input
                    type="text"
                    value={lembur.disetujuiBodNama}
                    onChange={(e) =>
                      updateLembur((prev) => ({
                        ...prev,
                        disetujuiBodNama: e.target.value,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Diketahui (Asst. Manager)
                  </label>
                  <input
                    type="text"
                    value={lembur.diketahuiManagerNama}
                    onChange={(e) =>
                      updateLembur((prev) => ({
                        ...prev,
                        diketahuiManagerNama: e.target.value,
                      }))
                    }
                    placeholder="Opsional"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dibuat (Leader)
                  </label>
                  <input
                    type="text"
                    value={lembur.dibuatLeaderNama}
                    onChange={(e) =>
                      updateLembur((prev) => ({
                        ...prev,
                        dibuatLeaderNama: e.target.value,
                      }))
                    }
                    placeholder="Otomatis dari kolom Leader"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* MODULE 4: KAIZEN ONE SHEET */}
      {kaizen && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h2 className="font-ui-display text-sm font-bold text-slate-900 m-0">
              Data Kaizen One Sheet (FRM-KZN-001)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">
              Lengkapi judul ide perbaikan, identitas kreator, klasifikasi QCDS,
              foto &amp; deskripsi Before/After, serta Benchmark Data dan Benefit.
            </p>
          </div>

          {/* Title & Header Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Ide Kaizen (Title)
              </label>
              <input
                type="text"
                value={kaizen.title}
                onChange={(e) =>
                  updateKaizen((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Contoh: Penambahan Jig Penahan Kabel untuk Mengurangi Cycle Time..."
                className="w-full px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Registration No.
              </label>
              <input
                type="text"
                value={kaizen.registrationNo}
                onChange={(e) =>
                  updateKaizen((prev) => ({
                    ...prev,
                    registrationNo: e.target.value,
                  }))
                }
                placeholder="Contoh: KZN-2026-001"
                className="w-full px-3 py-2 text-sm font-ui-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Area
              </label>
              <input
                type="text"
                value={kaizen.projectArea}
                onChange={(e) =>
                  updateKaizen((prev) => ({
                    ...prev,
                    projectArea: e.target.value,
                  }))
                }
                placeholder="Contoh: Line Assembly 2"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={kaizen.startDate}
                onChange={(e) =>
                  updateKaizen((prev) => ({
                    ...prev,
                    startDate: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Finish Date
              </label>
              <input
                type="date"
                value={kaizen.finishDate}
                onChange={(e) =>
                  updateKaizen((prev) => ({
                    ...prev,
                    finishDate: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Creator Identity & Classification */}
          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Name (Cari dari Database MP)
                </label>
                <SearchableMpInput
                  value={kaizen.nama}
                  indexedMp={mpIndexBundle.indexed}
                  placeholder="Ketik nama / NIK..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  onChangeText={(val) =>
                    updateKaizen((prev) => ({ ...prev, nama: val }))
                  }
                  onSelectMp={(mp) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      nama: mp.nama,
                      nik: mp.nik,
                      section: mp.lineDetail || prev.section,
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  NIK
                </label>
                <input
                  type="text"
                  value={kaizen.nik}
                  onChange={(e) =>
                    updateKaizen((prev) => ({ ...prev, nik: e.target.value }))
                  }
                  placeholder="Otomatis / ketik manual"
                  className="w-full px-3 py-2 text-sm font-ui-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={kaizen.department}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      department: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Produksi"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Section
                </label>
                <input
                  type="text"
                  value={kaizen.section}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      section: e.target.value,
                    }))
                  }
                  placeholder="Contoh: PP Export"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Idea Classification
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {KAIZEN_CLASS_OPTIONS.map((item) => {
                    const active = kaizen.classification[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          updateKaizen((prev) => ({
                            ...prev,
                            classification: {
                              ...prev.classification,
                              [item.key]: !prev.classification[item.key],
                            },
                          }))
                        }
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {active ? `✓ ${item.label}` : item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Period
                </label>
                <input
                  type="text"
                  value={kaizen.period}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      period: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Desember 2026 / Q4"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* BEFORE & AFTER Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
            {/* BEFORE Card */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide m-0">
                  BEFORE (Kondisi Sebelum)
                </h3>
                <button
                  type="button"
                  onClick={() => kaizenBeforeInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {kaizen.beforeImageDataUrl ? 'Ganti Foto' : 'Upload Foto'}
                </button>
                <input
                  ref={kaizenBeforeInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleKaizenPhotoUpload('beforeImageDataUrl', e)
                  }
                />
              </div>

              {kaizen.beforeImageDataUrl && (
                <div className="relative bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-center">
                  <img
                    src={kaizen.beforeImageDataUrl}
                    alt="Preview Before"
                    className="max-h-40 object-contain rounded"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateKaizen((prev) => ({
                        ...prev,
                        beforeImageDataUrl: '',
                      }))
                    }
                    className="absolute top-2 right-2 p-1 bg-white/95 border border-red-200 text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                    aria-label="Hapus foto before"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description (Before)
                </label>
                <textarea
                  rows={4}
                  value={kaizen.beforeDescription}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      beforeDescription: e.target.value,
                    }))
                  }
                  placeholder="Jelaskan masalah / pemborosan / kondisi sebelum perbaikan..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* AFTER Card */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide m-0">
                  AFTER (Kondisi Sesudah)
                </h3>
                <button
                  type="button"
                  onClick={() => kaizenAfterInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {kaizen.afterImageDataUrl ? 'Ganti Foto' : 'Upload Foto'}
                </button>
                <input
                  ref={kaizenAfterInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleKaizenPhotoUpload('afterImageDataUrl', e)
                  }
                />
              </div>

              {kaizen.afterImageDataUrl && (
                <div className="relative bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-center">
                  <img
                    src={kaizen.afterImageDataUrl}
                    alt="Preview After"
                    className="max-h-40 object-contain rounded"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateKaizen((prev) => ({
                        ...prev,
                        afterImageDataUrl: '',
                      }))
                    }
                    className="absolute top-2 right-2 p-1 bg-white/95 border border-red-200 text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                    aria-label="Hapus foto after"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description (After)
                </label>
                <textarea
                  rows={4}
                  value={kaizen.afterDescription}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      afterDescription: e.target.value,
                    }))
                  }
                  placeholder="Jelaskan perbaikan yang diterapkan dan cara kerjanya..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* BENCHMARK DATA & BENEFIT */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide m-0">
                BENCHMARK DATA
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quantitative
                </label>
                <textarea
                  rows={3}
                  value={kaizen.benchmarkQuantitative}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      benchmarkQuantitative: e.target.value,
                    }))
                  }
                  placeholder="Angka / data awal sebelum perbaikan..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qualitative
                </label>
                <textarea
                  rows={3}
                  value={kaizen.benchmarkQualitative}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      benchmarkQualitative: e.target.value,
                    }))
                  }
                  placeholder="Kondisi kualitatif awal..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide m-0">
                BENEFIT
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quantitative
                </label>
                <textarea
                  rows={3}
                  value={kaizen.benefitQuantitative}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      benefitQuantitative: e.target.value,
                    }))
                  }
                  placeholder="Penghematan waktu, biaya, atau penurunan defect..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qualitative
                </label>
                <textarea
                  rows={3}
                  value={kaizen.benefitQualitative}
                  onChange={(e) =>
                    updateKaizen((prev) => ({
                      ...prev,
                      benefitQualitative: e.target.value,
                    }))
                  }
                  placeholder="Peningkatan safety, ergonomi, atau kerapian area..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Optional Comments, Initials & Rating Idea */}
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowOptionalSection((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {showOptionalSection ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
              Komentar, Initial &amp; Rating Idea (Opsional)
            </button>

            {showOptionalSection && (
              <div className="mt-3 space-y-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Comment Plant Manager / COO
                    </label>
                    <input
                      type="text"
                      value={kaizen.commentPlantManager}
                      onChange={(e) =>
                        updateKaizen((prev) => ({
                          ...prev,
                          commentPlantManager: e.target.value,
                        }))
                      }
                      placeholder="Kosongkan untuk diisi manual saat dicetak"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Comment Judges
                    </label>
                    <input
                      type="text"
                      value={kaizen.commentJudges}
                      onChange={(e) =>
                        updateKaizen((prev) => ({
                          ...prev,
                          commentJudges: e.target.value,
                        }))
                      }
                      placeholder="Kosongkan untuk diisi manual oleh juri"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {(
                    [
                      { key: 'creatorInitial', label: 'Initial Ideas Creator' },
                      {
                        key: 'superiorInitial',
                        label: 'Initial Direct Superior',
                      },
                      { key: 'deptHeadInitial', label: 'Initial Dept. Head' },
                      {
                        key: 'plantManagerInitial',
                        label: 'Initial Plant Manager',
                      },
                    ] as const
                  ).map((item) => (
                    <div key={item.key}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {item.label}
                      </label>
                      <input
                        type="text"
                        value={kaizen[item.key]}
                        onChange={(e) =>
                          updateKaizen((prev) => ({
                            ...prev,
                            [item.key]: e.target.value,
                          }))
                        }
                        placeholder="Opsional"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Rating Idea (Opsional — klik untuk menandai di PDF)
                    </label>
                    {kaizen.ratingIdea && (
                      <button
                        type="button"
                        onClick={() =>
                          updateKaizen((prev) => ({ ...prev, ratingIdea: '' }))
                        }
                        className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Kosongkan Rating
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {KAIZEN_RATING_GROUPS.map((group) => (
                      <div
                        key={group.label}
                        className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5"
                      >
                        <div className="text-[11px] font-semibold text-slate-600">
                          {group.label}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {group.codes.map((code) => {
                            const selected = kaizen.ratingIdea === code;
                            return (
                              <button
                                key={code}
                                type="button"
                                onClick={() =>
                                  updateKaizen((prev) => ({
                                    ...prev,
                                    ratingIdea:
                                      prev.ratingIdea === code ? '' : code,
                                  }))
                                }
                                className={`flex-1 py-1 text-xs font-ui-mono font-semibold rounded border cursor-pointer ${
                                  selected
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                                }`}
                              >
                                {code}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* LAMPIRAN GAMBAR (OPSIONAL) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-ui-display text-sm font-bold text-slate-900 m-0">
              Lampiran Bukti Gambar (Opsional)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">
              Foto bukti tambahan akan ikut tercetak sebagai halaman lampiran A4
              di file PDF ({attachments.length}/10 gambar).
            </p>
          </div>
          <button
            type="button"
            disabled={attachments.length >= 10}
            onClick={() => attachmentInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-40 whitespace-nowrap"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            Tambah Gambar
          </button>
          <input
            ref={attachmentInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleUploadAttachments}
          />
        </div>

        {uploadError && (
          <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {uploadError}
          </div>
        )}

        {attachments.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
            {attachments.map((att, idx) => (
              <div
                key={att.id}
                className="border border-slate-200 rounded-lg p-2 bg-slate-50 flex flex-col gap-1.5"
              >
                <div className="relative h-28 bg-white border border-slate-200 rounded overflow-hidden flex items-center justify-center">
                  <img
                    src={att.imageDataUrl}
                    alt={att.caption || `Lampiran ${idx + 1}`}
                    className="max-w-full max-h-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeAttachments((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="absolute top-1 right-1 p-1 bg-white/95 border border-red-200 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label="Hapus lampiran"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <input
                  type="text"
                  value={att.caption}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChangeAttachments((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, caption: val } : item
                      )
                    );
                  }}
                  placeholder="Keterangan gambar..."
                  className="w-full px-2 py-1 text-[11px] border border-slate-200 rounded bg-white"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BOTTOM ACTION BAR */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Isian
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSwitchToInline}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <FileEdit className="w-3.5 h-3.5" />
            Edit Inline di Dokumen
          </button>

          <button
            type="button"
            onClick={onPreview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            Pratinjau A4
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {isExportingPdf ? 'Membuat PDF...' : 'Download PDF'}
          </button>
        </div>
      </div>
    </div>
  );
};
