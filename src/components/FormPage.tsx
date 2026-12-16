import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import {
  formatIndonesianDate,
  getKeteranganOptions,
  MUTASI_KETERANGAN,
  TEMPLATES_META,
} from '../data/templates';
import { Manpower, PmkPayload, UraianTemplateKey } from '../types';
import {
  AutoGrowTextarea,
  InlineDateInput,
  InlineSelect,
  InlineTimeInput,
} from './InlineFields';
import { buildMpIndex, filterMpIndex } from './SearchableMpInput';

interface FormPageProps {
  pageNumber?: number;
  mpDatabase: Manpower[];
  customLogo: string | null;
  onLogoUpload: (dataUrl: string) => void;
  onDelete?: () => void;
  payload: PmkPayload;
  onChangePayload?: (updater: (prev: PmkPayload) => PmkPayload) => void;
  hidePageBar?: boolean;
}

const MUTASI_NUMBER_OPTIONS = Array.from({ length: 13 }, (_, idx) => {
  const num = String(idx + 1);
  return {
    value: num,
    label: `${num} — ${MUTASI_KETERANGAN[num] || 'Lain- lain'}`,
  };
});

const DEFAULT_LOGO = `${import.meta.env.BASE_URL}logo.svg`;

interface InlineSentenceTextProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  widthClass: string;
}

const InlineSentenceText: React.FC<InlineSentenceTextProps> = ({
  value,
  onChange,
  placeholder,
  widthClass,
}) => (
  <>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`inline-input no-print ${widthClass}`}
    />
    <span className="print-only">{value}</span>
  </>
);

export const FormPage: React.FC<FormPageProps> = ({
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
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [nikReadOnly, setNikReadOnly] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const updateField = <K extends keyof PmkPayload>(
    key: K,
    value: PmkPayload[K]
  ) => {
    onChangePayload?.((prev) => ({ ...prev, [key]: value }));
  };

  const effectiveLogo = customLogo || DEFAULT_LOGO;
  const deferredNama = useDeferredValue(payload.nama);
  const mpIndexBundle = useMemo(() => buildMpIndex(mpDatabase), [mpDatabase]);

  const filteredMp = useMemo(() => {
    if (!showDropdown) return [];
    return filterMpIndex(mpIndexBundle.indexed, deferredNama, 35).items;
  }, [showDropdown, mpIndexBundle.indexed, deferredNama]);

  const ketOptions = getKeteranganOptions(payload.mutasiNo);

  const handleNamaChange = (value: string) => {
    const exactMatch = mpIndexBundle.exactByName.get(value.trim().toLowerCase());
    if (exactMatch) {
      onChangePayload?.((prev) => ({
        ...prev,
        nama: value,
        nik: exactMatch.nik,
      }));
      setNikReadOnly(true);
    } else {
      onChangePayload?.((prev) => ({ ...prev, nama: value }));
      setNikReadOnly(false);
    }
  };

  const handleSelectMp = (mp: Manpower | 'manual') => {
    if (mp === 'manual') {
      onChangePayload?.((prev) => ({ ...prev, nama: '', nik: '' }));
      setNikReadOnly(false);
      setShowDropdown(false);
      setTimeout(() => namaInputRef.current?.focus(), 0);
    } else {
      onChangePayload?.((prev) => ({ ...prev, nama: mp.nama, nik: mp.nik }));
      setNikReadOnly(true);
      setShowDropdown(false);
    }
  };

  const handleMutasiNoChange = (nextNo: string, forcedKet?: string) => {
    const options = getKeteranganOptions(nextNo);
    const nextKet =
      forcedKet && options.includes(forcedKet) ? forcedKet : options[0];
    onChangePayload?.((prev) => ({
      ...prev,
      mutasiNo: nextNo,
      ketKanan: nextKet,
    }));
  };

  const handleTemplateSelect = (value: string) => {
    const key = value as UraianTemplateKey;
    if (key !== 'custom' && TEMPLATES_META[key]) {
      const meta = TEMPLATES_META[key];
      const options = getKeteranganOptions(meta.mutasiNo);
      const nextKet = options.includes(meta.ketKanan)
        ? meta.ketKanan
        : options[0];
      onChangePayload?.((prev) => ({
        ...prev,
        activeTemplate: key,
        mutasiNo: meta.mutasiNo,
        ketKanan: nextKet,
      }));
    } else {
      updateField('activeTemplate', key);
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

  const renderUraianContent = () => {
    switch (payload.activeTemplate) {
      case 'absen_manual':
        return (
          <>
            Dengan ini kami menyampaikan atas nama manpower terlampir diatas
            mohon untuk di absen manual kan
            <br />
            Dikarenakan ID Card ketinggalan
          </>
        );
      case 'kontrak_perpanjang':
        return (
          <>
            Dengan ini kami menyampaikan atas nama manpower terlampir diatas
            mohon untuk diperpanjang kontrak ke kontrak selanjutnya.
            <br />
            <br />
            Data terlampir
          </>
        );
      case 'kontrak_tidak':
        return (
          <>
            Dengan ini kami menyampaikan atas nama manpower terlampir diatas
            mohon untuk tidak diperpanjang kontrak
            <br />
            <br />
            Data terlampir
          </>
        );
      case 'kontrak_magang':
        return (
          <>
            Dengan ini kami menyampaikan atas nama manpower terlampir diatas
            mohon untuk diperpanjang magang selama 3 bulan
            <br />
            <br />
            Data terlampir
          </>
        );
      case 'izin_pribadi':
        return (
          <>
            Dengan ini memberitahukan bahwa atas nama manpower tersebut tidak
            masuk kerja pada tanggal{' '}
            <InlineDateInput
              value={payload.izinDate}
              onChange={(val) => updateField('izinDate', val)}
            />{' '}
            dikarenakan alasan{' '}
            <InlineSentenceText
              value={payload.izinReason}
              onChange={(val) => updateField('izinReason', val)}
              placeholder="contoh: keperluan keluarga..."
              widthClass="!w-[250px]"
            />
            <br />
            <br />
            Evidance Terlampir
          </>
        );
      case 'izin_sakit':
        return (
          <>
            Dengan ini memberitahukan bahwa atas nama tidak dapat masuk kerja
            mulai tanggal{' '}
            <InlineDateInput
              value={payload.sakitDate}
              onChange={(val) => updateField('sakitDate', val)}
            />{' '}
            karena sedang sakit.
            <br />
            <br />
            Evidance Terlampir
          </>
        );
      case 'revisi_ganti_hari':
        return (
          <>
            Dengan ini memberitahukan bahwa atas nama manpower diatas akan
            melakukan off ganti hari
            <br />
            ON HKW :{' '}
            <InlineDateInput
              value={payload.onHkwDate}
              onChange={(val) => updateField('onHkwDate', val)}
            />
            <br />
            OFF HKW :{' '}
            <InlineDateInput
              value={payload.offHkwDate}
              onChange={(val) => updateField('offHkwDate', val)}
            />
          </>
        );
      case 'revisi_meninggalkan_plant':
        return (
          <>
            Dengan ini memberitahukan bahwa atas nama manpower diatas akan
            meninggalkan plant pada :
            <br />
            hari/tanggal :{' '}
            <InlineDateInput
              value={payload.leaveDate}
              onChange={(val) => updateField('leaveDate', val)}
            />
            , mulai pukul{' '}
            <InlineTimeInput
              value={payload.leaveTime}
              onChange={(val) => updateField('leaveTime', val)}
            />
            , dikarenakan{' '}
            <InlineSentenceText
              value={payload.leaveReason}
              onChange={(val) => updateField('leaveReason', val)}
              placeholder="alasan..."
              widthClass="!w-[200px]"
            />
            .
          </>
        );
      case 'revisi_pulang_sakit':
        return (
          <>
            Dengan ini memberitahukan bahwa atas nama manpower diatas akan
            pulang lebih awal pada :
            <br />
            hari/tanggal :{' '}
            <InlineDateInput
              value={payload.sickEarlyDate}
              onChange={(val) => updateField('sickEarlyDate', val)}
            />
            , mulai pukul{' '}
            <InlineTimeInput
              value={payload.sickEarlyTime}
              onChange={(val) => updateField('sickEarlyTime', val)}
            />
            , karena sedang sakit.
            <br />
            <br />
            Resume pasien terlampir
          </>
        );
      case 'mutasi_karyawan':
        return (
          <>
            Kami menginformasikan bahwa saudara/i akan dilakukan mutasi dengan
            skema sebagai berikut
            <br />
            Departemen Awal :{' '}
            <InlineSentenceText
              value={payload.deptAwal}
              onChange={(val) => updateField('deptAwal', val)}
              widthClass="!w-[200px]"
            />
            <br />
            Departemen Baru :{' '}
            <InlineSentenceText
              value={payload.deptBaru}
              onChange={(val) => updateField('deptBaru', val)}
              widthClass="!w-[200px]"
            />
            <br />
            Terhitung mulai tanggal :{' '}
            <InlineDateInput
              value={payload.mutasiStartDate}
              onChange={(val) => updateField('mutasiStartDate', val)}
            />
            .
          </>
        );
      case 'setting_shift':
        return (
          <>
            Kami menginformasikan bahwa manpower diatas akan dilakukan setting
            shift dengan skema sebagai berikut
            <br />
            Shift Awal :{' '}
            <InlineSentenceText
              value={payload.shiftAwal}
              onChange={(val) => updateField('shiftAwal', val)}
              widthClass="!w-[200px]"
            />
            <br />
            Shift Baru :{' '}
            <InlineSentenceText
              value={payload.shiftBaru}
              onChange={(val) => updateField('shiftBaru', val)}
              widthClass="!w-[200px]"
            />
            <br />
            Terhitung mulai tanggal :{' '}
            <InlineDateInput
              value={payload.shiftStartDate}
              onChange={(val) => updateField('shiftStartDate', val)}
            />
            .
          </>
        );
      case 'custom':
        return (
          <AutoGrowTextarea
            value={payload.customUraian}
            onChange={(val) => updateField('customUraian', val)}
            placeholder="Ketik uraian manual di sini..."
          />
        );
      default:
        return null;
    }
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
            <span>Form Mutasi Karyawan (FRM-HRD-003)</span>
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

      <div className="a4-page">
        {/* BLOK ATAS */}
        <div className="top-section">
          <div className="header-layout">
            <div className="logo-area">
              <img
                src={effectiveLogo}
                alt="Logo Kinenta"
                title="Klik untuk ganti logo perusahaan"
                className="w-[48px] h-auto object-contain mr-[6px] cursor-pointer"
                onClick={() => logoInputRef.current?.click()}
              />
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden no-print"
                onChange={handleLogoFileChange}
              />
              <div className="logo-text">PT Kinenta Indonesia</div>
            </div>
            <div className="doc-code-box">FRM-HRD-003 REV. 01</div>
          </div>

          <div className="title-area">
            <div className="main-title">PEMBERITAHUAN MUTASI KARYAWAN</div>
            <div>
              NO.
              ........................................................................
            </div>
          </div>

          <div className="divider-dotted" />

          <table className="info-table">
            <tbody>
              <tr>
                <td className="info-col-1">Departemen</td>
                <td className="info-col-2">:</td>
                <td className="info-col-3 text-left">
                  <input
                    type="text"
                    className="inline-input no-print text-left"
                    placeholder="Produksi Export"
                    value={payload.departemen}
                    onChange={(e) => updateField('departemen', e.target.value)}
                  />
                  <span className="print-only text-left">
                    {payload.departemen || 'Produksi Export'}
                  </span>
                </td>
                <td className="info-col-4" />
              </tr>
              <tr>
                <td>Atas Nama</td>
                <td>:</td>
                <td className="info-col-3 text-left">
                  <div className="autocomplete-wrapper">
                    <input
                      ref={namaInputRef}
                      type="text"
                      className="inline-input no-print text-left"
                      placeholder="Cari / Ketik Nama MP..."
                      value={payload.nama}
                      onFocus={() => setShowDropdown(true)}
                      onBlur={() =>
                        setTimeout(() => setShowDropdown(false), 150)
                      }
                      onChange={(e) => handleNamaChange(e.target.value)}
                    />
                    <span className="print-only text-left">{payload.nama}</span>
                    {showDropdown && (
                      <ul className="autocomplete-list no-print">
                        <li onMouseDown={() => handleSelectMp('manual')}>
                          -- Tulis Manual Saja --
                        </li>
                        {filteredMp.map((mp) => (
                          <li
                            key={mp.nik}
                            onMouseDown={() => handleSelectMp(mp)}
                          >
                            {mp.nama}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </td>
                <td
                  className="info-col-4 text-center pl-[16px] align-top"
                  rowSpan={2}
                >
                  <div className="inline-flex flex-col items-center gap-[5px] mt-[1px]">
                    <div className="inline-flex items-center justify-center whitespace-nowrap">
                      <span className="whitespace-nowrap mr-[5px]">NIK :</span>
                      <input
                        type="text"
                        className="inline-input no-print !w-[165px] text-left"
                        placeholder="Otomatis / Ketik NIK..."
                        value={payload.nik}
                        readOnly={nikReadOnly}
                        tabIndex={nikReadOnly ? -1 : 0}
                        onChange={(e) => updateField('nik', e.target.value)}
                      />
                      <span className="print-only text-left">{payload.nik}</span>
                    </div>
                    <div className="text-center whitespace-nowrap">
                      {ketOptions.length > 1 ? (
                        <InlineSelect
                          value={payload.ketKanan}
                          onChange={(val) => updateField('ketKanan', val)}
                          options={ketOptions.map((opt) => ({
                            value: opt,
                            label: opt,
                          }))}
                          className="w-full text-center"
                          printClassName="text-center"
                        />
                      ) : (
                        <>
                          <input
                            type="text"
                            className="inline-input no-print w-full text-center"
                            value={ketOptions[0]}
                            readOnly
                            tabIndex={-1}
                          />
                          <span className="print-only text-center">
                            {ketOptions[0]}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
              <tr>
                <td>Terjadi Mutasi No.</td>
                <td>:</td>
                <td className="info-col-3 text-left">
                  <div className="no-print relative inline-flex items-center justify-between inline-input !w-[60px] cursor-pointer">
                    <span className="pointer-events-none select-none">
                      {payload.mutasiNo}
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none text-[7pt] text-slate-500 ml-1"
                    >
                      ▾
                    </span>
                    <select
                      aria-label="Terjadi Mutasi No."
                      value={payload.mutasiNo}
                      onChange={(e) => handleMutasiNoChange(e.target.value)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    >
                      {MUTASI_NUMBER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="print-only text-left">{payload.mutasiNo}</span>
                </td>
              </tr>
              <tr>
                <td>Pada Tanggal</td>
                <td>:</td>
                <td className="info-col-3 text-left">
                  <InlineDateInput
                    value={payload.padaTanggal}
                    onChange={(val) => updateField('padaTanggal', val)}
                  />
                </td>
                <td className="info-col-4" />
              </tr>
            </tbody>
          </table>

          <div className="divider-solid !mt-[2px]" />

          <div className="section-title">URAIAN :</div>

          <select
            className="dropdown-template no-print"
            value={payload.activeTemplate}
            onChange={(e) => handleTemplateSelect(e.target.value)}
          >
            <optgroup label="Default">
              <option value="absen_manual">Lupa ID Card (Absen Manual)</option>
            </optgroup>
            <optgroup label="Perihal Kontrak">
              <option value="kontrak_perpanjang">
                Perpanjang Kontrak Selanjutnya
              </option>
              <option value="kontrak_tidak">Tidak Diperpanjang Kontrak</option>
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
              <option value="revisi_pulang_sakit">Izin Pulang (Sakit)</option>
            </optgroup>
            <optgroup label="Mutasi & Setting Shift">
              <option value="mutasi_karyawan">Mutasi Karyawan</option>
              <option value="setting_shift">Setting Shift</option>
            </optgroup>
            <option value="custom">-- Tulis Manual --</option>
          </select>

          <div className="min-h-[48px] leading-[1.2]">
            {renderUraianContent()}
          </div>

          <div className="mt-[8px] mb-[2px]">
            Atas perhatian dan kerja samanya kami ucapkan terima kasih
          </div>
        </div>

        {/* BLOK BAWAH */}
        <div className="bottom-section flex-1 flex flex-col">
          {/* Tanda Tangan Pemohon (Kosong untuk TTD Basah) */}
          <div className="flex justify-end items-end mt-[24px]">
            <div className="inline-flex flex-col items-center mr-[30px]">
              <div className="inline-flex items-center justify-center gap-[5px] whitespace-nowrap mb-[66px]">
                <span>Purwakarta,</span>
                <InlineDateInput
                  value={payload.tglPemohon}
                  onChange={(val) => updateField('tglPemohon', val)}
                />
              </div>
              <input
                type="text"
                className="inline-input no-print text-center w-[220px] font-bold"
                placeholder="Ketik Nama Pemohon..."
                value={payload.namaPemohon}
                onChange={(e) => updateField('namaPemohon', e.target.value)}
              />
              {payload.namaPemohon.trim() ? (
                <span className="print-only text-center font-bold whitespace-nowrap">
                  {payload.namaPemohon}
                </span>
              ) : (
                <span className="print-only text-center whitespace-nowrap">
                  (.............................................)
                </span>
              )}
            </div>
          </div>

          <div className="divider-solid !mt-[8px]" />

          {/* Kolom Gaji */}
          <div className="py-[6px]">
            <div className="font-bold mb-[5px]">
              KOLOM KHUSUS UNTUK USULAN GAJI
            </div>
            <div className="two-col-layout">
              <div className="col-half">
                <div className="text-center underline font-bold mb-[3px]">
                  LAMA
                </div>
                <table className="gaji-table">
                  <tbody>
                    <tr>
                      <td className="gaji-col-1">Tanggal Masuk</td>
                      <td className="gaji-col-2">:</td>
                      <td className="gaji-col-3">
                        <input
                          type="text"
                          className="inline-input no-print"
                          value={payload.gajiLama.tglMasuk}
                          onChange={(e) =>
                            onChangePayload?.((prev) => ({
                              ...prev,
                              gajiLama: {
                                ...prev.gajiLama,
                                tglMasuk: e.target.value,
                              },
                            }))
                          }
                        />
                        <span className="print-only text-left">
                          {payload.gajiLama.tglMasuk || '\u00A0'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>Jabatan</td>
                      <td>:</td>
                      <td className="gaji-col-3">
                        <input
                          type="text"
                          className="inline-input no-print"
                          value={payload.gajiLama.jabatan}
                          onChange={(e) =>
                            onChangePayload?.((prev) => ({
                              ...prev,
                              gajiLama: {
                                ...prev.gajiLama,
                                jabatan: e.target.value,
                              },
                            }))
                          }
                        />
                        <span className="print-only text-left">
                          {payload.gajiLama.jabatan || '\u00A0'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>Golongan</td>
                      <td>:</td>
                      <td className="gaji-col-3">
                        <input
                          type="text"
                          className="inline-input no-print"
                          value={payload.gajiLama.golongan}
                          onChange={(e) =>
                            onChangePayload?.((prev) => ({
                              ...prev,
                              gajiLama: {
                                ...prev.gajiLama,
                                golongan: e.target.value,
                              },
                            }))
                          }
                        />
                        <span className="print-only text-left">
                          {payload.gajiLama.golongan || '\u00A0'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>Gaji Sekarang</td>
                      <td>:</td>
                      <td className="gaji-col-3">
                        <input
                          type="text"
                          className="inline-input no-print"
                          value={payload.gajiLama.gajiSekarang}
                          onChange={(e) =>
                            onChangePayload?.((prev) => ({
                              ...prev,
                              gajiLama: {
                                ...prev.gajiLama,
                                gajiSekarang: e.target.value,
                              },
                            }))
                          }
                        />
                        <span className="print-only text-left">
                          {payload.gajiLama.gajiSekarang || '\u00A0'}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="col-half">
                <div className="text-center underline font-bold mb-[3px]">
                  BARU
                </div>
                <table className="gaji-table">
                  <tbody>
                    <tr>
                      <td className="gaji-col-1">Mulai Tanggal</td>
                      <td className="gaji-col-2">:</td>
                      <td className="gaji-col-3">
                        <input
                          type="text"
                          className="inline-input no-print"
                          value={payload.gajiBaru.mulaiTgl}
                          onChange={(e) =>
                            onChangePayload?.((prev) => ({
                              ...prev,
                              gajiBaru: {
                                ...prev.gajiBaru,
                                mulaiTgl: e.target.value,
                              },
                            }))
                          }
                        />
                        <span className="print-only text-left">
                          {payload.gajiBaru.mulaiTgl || '\u00A0'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>Jabatan</td>
                      <td>:</td>
                      <td className="gaji-col-3">
                        <input
                          type="text"
                          className="inline-input no-print"
                          value={payload.gajiBaru.jabatan}
                          onChange={(e) =>
                            onChangePayload?.((prev) => ({
                              ...prev,
                              gajiBaru: {
                                ...prev.gajiBaru,
                                jabatan: e.target.value,
                              },
                            }))
                          }
                        />
                        <span className="print-only text-left">
                          {payload.gajiBaru.jabatan || '\u00A0'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>Golongan</td>
                      <td>:</td>
                      <td className="gaji-col-3">
                        <input
                          type="text"
                          className="inline-input no-print"
                          value={payload.gajiBaru.golongan}
                          onChange={(e) =>
                            onChangePayload?.((prev) => ({
                              ...prev,
                              gajiBaru: {
                                ...prev.gajiBaru,
                                golongan: e.target.value,
                              },
                            }))
                          }
                        />
                        <span className="print-only text-left">
                          {payload.gajiBaru.golongan || '\u00A0'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>Usulan Gaji</td>
                      <td>:</td>
                      <td className="gaji-col-3">
                        <input
                          type="text"
                          className="inline-input no-print"
                          value={payload.gajiBaru.usulanGaji}
                          onChange={(e) =>
                            onChangePayload?.((prev) => ({
                              ...prev,
                              gajiBaru: {
                                ...prev.gajiBaru,
                                usulanGaji: e.target.value,
                              },
                            }))
                          }
                        />
                        <span className="print-only text-left">
                          {payload.gajiBaru.usulanGaji || '\u00A0'}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="divider-solid !my-[6px]" />

          {/* Disposisi (Kosong untuk TTD Manual) */}
          <div className="flex-1 flex flex-col justify-between min-h-[92px]">
            <div className="section-title !mb-0">
              DISPOSISI / PERSETUJUAN :
            </div>
            <div className="flex justify-between mb-[4px] mt-auto pt-[50px]">
              <div className="text-center w-[31%] flex flex-col items-center justify-end">
                (.............................................)
              </div>
              <div className="text-center w-[31%] flex flex-col items-center justify-end">
                (.............................................)
              </div>
              <div className="text-center w-[31%] flex flex-col items-center justify-end">
                (.............................................)
              </div>
            </div>
          </div>

          <div className="divider-solid !my-[6px]" />

          {/* HRD */}
          <div className="flex-[1.2] flex flex-col min-h-[112px]">
            <div className="section-title !mb-[6px]">Catatan dari HRD</div>
            <div className="flex justify-between flex-1">
              <div className="text-[8.5pt] max-w-[340px]" />
              <div className="w-[250px] mr-[30px] flex flex-col justify-between h-full">
                <div className="flex items-center gap-[5px]">
                  <span>Purwakarta,</span>
                  <div className="border-b border-dotted border-black flex-1 text-center text-[8.5pt]">
                    <input
                      type="text"
                      value={payload.catatanHrdTanggal}
                      onChange={(e) =>
                        updateField('catatanHrdTanggal', e.target.value)
                      }
                      placeholder="Tanggal..."
                      className="inline-input no-print text-center !py-0 text-[8.5pt]"
                    />
                    <span className="print-only">
                      {payload.catatanHrdTanggal
                        ? /^\d{4}-\d{2}-\d{2}$/.test(payload.catatanHrdTanggal)
                          ? formatIndonesianDate(payload.catatanHrdTanggal)
                          : payload.catatanHrdTanggal
                        : '\u00A0'}
                    </span>
                  </div>
                </div>
                <div className="text-center mb-[4px] flex flex-col items-center pt-[46px]">
                  <input
                    type="text"
                    value={payload.catatanHrdNama}
                    onChange={(e) =>
                      updateField('catatanHrdNama', e.target.value)
                    }
                    placeholder="Nama HRD (opsional)..."
                    className="inline-input no-print text-center w-[210px] text-[8.5pt]"
                  />
                  {payload.catatanHrdNama.trim() ? (
                    <span className="print-only font-bold whitespace-nowrap">
                      ({payload.catatanHrdNama})
                    </span>
                  ) : (
                    <span className="print-only whitespace-nowrap">
                      (.............................................)
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="divider-double !my-[6px]" />

          {/* Keterangan */}
          <div className="py-[5px]">
            <div className="section-title !mb-[4px]">KETERANGAN :</div>
            <div className="two-col-layout text-[8pt] leading-[1.4]">
              <div className="w-[44%]">
                <div className="mb-[3px] uppercase">
                  MUTASI (YANG DILAKUKAN KARYAWAN)
                </div>
                <ol className="keterangan-list">
                  <li>Nikah / Cerai</li>
                  <li>Cuti</li>
                  <li>Kelahiran / Kematian</li>
                  <li>Perubahan Alamat</li>
                  <li>Tambah Pendidikan / Kursus</li>
                  <li>Ijin Meninggalkan Pekerjaan</li>
                </ol>
              </div>
              <div className="w-[54%]">
                <div className="mb-[3px] uppercase">
                  MUTASI (YANG DILAKUKAN PIMPINAN )
                </div>
                <ol start={7} className="keterangan-list">
                  <li>Penerima Karyawan</li>
                  <li>Perubahan Status</li>
                  <li>Pindah Jabatan / Pengangkatan / Perubahan jabatan</li>
                  <li>Perubahan isi Pekerja</li>
                  <li>Perubahan Gaji / Golongan</li>
                  <li>Pengunduran diri / Pemutusan Hubungan Kerja</li>
                  <li>Lain- lain</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
