import React, { useMemo } from 'react';
import { LemburPayload, LemburRowItem, Manpower } from '../types';
import { InlineDateInput } from './InlineFields';

interface LemburFormPageProps {
  pageNumber?: number;
  payload: LemburPayload;
  onChangePayload?: (updater: (prev: LemburPayload) => LemburPayload) => void;
  mpDatabase?: Manpower[];
  onDelete?: () => void;
  hidePageBar?: boolean;
}

const TOTAL_SPKL_ROWS = 29;

function emptyRow(): LemburRowItem {
  return {
    nik: '',
    nama: '',
    proses: '',
    grup: '',
    plan: '',
    actual: '',
    jamMulai: '',
    jamSelesai: '',
    totalJam: '',
    uangMakan: '',
    nominal: '',
  };
}

function computeOvertimeHoursLabel(start: string, end: string): string {
  const m1 = start.match(/^(\d{1,2}):(\d{2})$/);
  const m2 = end.match(/^(\d{1,2}):(\d{2})$/);
  if (!m1 || !m2) return '';
  const startMin = parseInt(m1[1], 10) * 60 + parseInt(m1[2], 10);
  let endMin = parseInt(m2[1], 10) * 60 + parseInt(m2[2], 10);
  if (endMin < startMin) endMin += 24 * 60;
  const diffHours = Math.max(0, Math.round(((endMin - startMin) / 60) * 10) / 10);
  if (diffHours === 0) return '';
  return `${diffHours} Jam`;
}

export const LemburFormPage: React.FC<LemburFormPageProps> = ({
  pageNumber = 1,
  payload,
  onChangePayload,
  mpDatabase = [],
  onDelete,
  hidePageBar = false,
}) => {
  const mpByName = useMemo(() => {
    const map = new Map<string, Manpower>();
    mpDatabase.forEach((mp) => {
      map.set(mp.nama.trim().toLowerCase(), mp);
    });
    return map;
  }, [mpDatabase]);

  const paddedRows: LemburRowItem[] = Array.from(
    { length: TOTAL_SPKL_ROWS },
    (_, idx) => payload.rows[idx] ?? emptyRow()
  );

  const updateHeaderField = <K extends keyof LemburPayload>(
    key: K,
    value: LemburPayload[K]
  ) => {
    onChangePayload?.((prev) => ({ ...prev, [key]: value }));
  };

  const updateRowCell = (
    idx: number,
    field: keyof LemburRowItem,
    value: string
  ) => {
    onChangePayload?.((prev) => {
      const nextRows = Array.from(
        { length: Math.max(prev.rows.length, idx + 1) },
        (_, i) => prev.rows[i] ?? emptyRow()
      );
      const target = { ...nextRows[idx], [field]: value };

      if (field === 'nama') {
        const matched = mpByName.get(value.trim().toLowerCase());
        if (matched) {
          target.nik = matched.nik;
          if (!target.proses && matched.lineDetail) {
            target.proses = matched.lineDetail;
          }
        }
      }

      if (field === 'jamMulai' || field === 'jamSelesai') {
        const autoTotal = computeOvertimeHoursLabel(
          target.jamMulai,
          target.jamSelesai
        );
        if (autoTotal) target.totalJam = autoTotal;
      }

      nextRows[idx] = target;
      return { ...prev, rows: nextRows };
    });
  };

  const leaderDisplayName =
    payload.dibuatLeaderNama.trim() || payload.leader.trim();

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
            <span>Surat Perintah Kerja Lembur (FRM-OPS-004)</span>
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
        className="a4-page a4-page-landscape spkl-page"
        data-orientation="landscape"
      >
        {/* Title */}
        <div className="text-center font-bold text-[12.5pt] mb-[4px] tracking-normal">
          Surat Perintah Kerja Lembur
        </div>

        {/* Main SPKL Table */}
        <table className="spkl-table text-[7.7pt]">
          <colgroup><col style={{ width: '2.4%' }} /><col style={{ width: '9.8%' }} /><col style={{ width: '15.2%' }} /><col style={{ width: '10.6%' }} /><col style={{ width: '3.6%' }} /><col style={{ width: '4.3%' }} /><col style={{ width: '4.3%' }} /><col style={{ width: '4.4%' }} /><col style={{ width: '4.4%' }} /><col style={{ width: '4.8%' }} /><col style={{ width: '5.5%' }} /><col style={{ width: '4.8%' }} /><col style={{ width: '4.8%' }} /><col style={{ width: '4.8%' }} /><col style={{ width: '4.8%' }} /><col style={{ width: '11.5%' }} /></colgroup>

          <tbody>
            {/* Metadata Row 1 */}
            <tr className="h-[17px] font-bold text-[8.3pt]">
              <td colSpan={4} className="text-left px-[4px]">
                <div className="flex items-center gap-1">
                  <span className="inline-block w-[82px] shrink-0">
                    Hari, Tanggal
                  </span>
                  <span>:</span>
                  <InlineDateInput
                    value={payload.tanggal}
                    onChange={(val) => updateHeaderField('tanggal', val)}
                    className="!py-0 !min-w-[140px] text-[8pt] font-bold"
                  />
                </div>
              </td>
              <td />
              <td />
              <td />
              <td colSpan={2} />
              <td />
              <td />
              <td colSpan={5} className="text-left px-[4px]">
                <div className="flex items-center gap-1">
                  <span className="inline-block w-[74px] shrink-0">
                    Section/Line
                  </span>
                  <span>:</span>
                  <input
                    type="text"
                    value={payload.sectionLine}
                    onChange={(e) =>
                      updateHeaderField('sectionLine', e.target.value)
                    }
                    placeholder="Section/Line..."
                    className="spkl-inline-input no-print font-bold"
                  />
                  <span className="print-only">{payload.sectionLine}</span>
                </div>
              </td>
            </tr>

            {/* Metadata Row 2 */}
            <tr className="h-[17px] font-bold text-[8.3pt]">
              <td colSpan={4} className="text-left px-[4px]">
                <div className="flex items-center gap-1">
                  <span className="inline-block w-[82px] shrink-0">
                    Shift/Group
                  </span>
                  <span>:</span>
                  <input
                    type="text"
                    value={payload.shiftGroup}
                    onChange={(e) =>
                      updateHeaderField('shiftGroup', e.target.value)
                    }
                    placeholder="Shift / Group..."
                    className="spkl-inline-input no-print font-bold"
                  />
                  <span className="print-only">{payload.shiftGroup}</span>
                </div>
              </td>
              <td />
              <td />
              <td />
              <td colSpan={2} />
              <td />
              <td />
              <td colSpan={5} className="text-left px-[4px]">
                <div className="flex items-center gap-1">
                  <span className="inline-block w-[74px] shrink-0">Leader</span>
                  <span>:</span>
                  <input
                    type="text"
                    value={payload.leader}
                    onChange={(e) => updateHeaderField('leader', e.target.value)}
                    placeholder="Nama Leader..."
                    className="spkl-inline-input no-print font-bold"
                  />
                  <span className="print-only">{payload.leader}</span>
                </div>
              </td>
            </tr>

            {/* Spacer Row matching template */}
            <tr className="h-[13px]">
              <td />
              <td />
              <td />
              <td />
              <td />
              <td />
              <td />
              <td />
              <td />
              <td />
              <td />
              <td colSpan={4} />
              <td />
            </tr>

            {/* Column Header Row 1 */}
            <tr className="h-[15px] text-center font-normal text-[7.8pt]">
              <th rowSpan={2} className="font-normal">
                No
              </th>
              <th rowSpan={2} className="font-normal">
                NIK
              </th>
              <th rowSpan={2} className="font-normal">
                Nama
              </th>
              <th rowSpan={2} className="font-normal">
                Proses
              </th>
              <th rowSpan={2} className="font-normal">
                Grup
              </th>
              <th rowSpan={2} className="font-normal">
                Plan
              </th>
              <th rowSpan={2} className="font-normal">
                Actual
              </th>
              <th colSpan={2} className="font-normal">
                Jam Proses
              </th>
              <th rowSpan={2} className="font-normal leading-[1.05]">
                Total
                <br />
                Jam
              </th>
              <th rowSpan={2} className="font-normal leading-[1.05]">
                Uang
                <br />
                Makan
              </th>
              <th colSpan={4} className="font-normal">
                Tanda Tangan
              </th>
              <th rowSpan={2} className="font-normal">
                Nominal
              </th>
            </tr>

            {/* Column Header Row 2 */}
            <tr className="h-[14px] text-center font-normal text-[7.4pt]">
              <th className="font-normal">Mulai</th>
              <th className="font-normal">Selesai</th>
              <th className="font-normal">Sebelum</th>
              <th className="font-normal">Sesudah</th>
              <th className="font-normal">Sebelum</th>
              <th className="font-normal">Sesudah</th>
            </tr>

            {/* 29 Manpower Rows */}
            {paddedRows.map((row, idx) => {
              const rowNum = idx + 1;
              const isPairStart = idx % 2 === 0 && idx < 28;
              const isLastRow = rowNum === 29;

              return (
                <tr key={rowNum} className="h-[15.5px] text-[7.6pt]">
                  <td className="text-center">{rowNum}</td>

                  <td className="text-center !p-[1px]">
                    <input
                      type="text"
                      value={row.nik}
                      onChange={(e) =>
                        updateRowCell(idx, 'nik', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.nik}</span>
                  </td>

                  <td className="text-center whitespace-nowrap !p-[1px]">
                    <input
                      type="text"
                      value={row.nama}
                      onChange={(e) =>
                        updateRowCell(idx, 'nama', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.nama}</span>
                  </td>

                  <td className="text-center whitespace-nowrap !p-[1px]">
                    <input
                      type="text"
                      value={row.proses}
                      onChange={(e) =>
                        updateRowCell(idx, 'proses', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.proses}</span>
                  </td>

                  <td className="text-center !p-[1px]">
                    <input
                      type="text"
                      value={row.grup}
                      onChange={(e) =>
                        updateRowCell(idx, 'grup', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.grup}</span>
                  </td>

                  <td className="text-center !p-[1px]">
                    <input
                      type="text"
                      value={row.plan}
                      onChange={(e) =>
                        updateRowCell(idx, 'plan', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.plan}</span>
                  </td>

                  <td className="text-center !p-[1px]">
                    <input
                      type="text"
                      value={row.actual}
                      onChange={(e) =>
                        updateRowCell(idx, 'actual', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.actual}</span>
                  </td>

                  <td className="text-center !p-[1px]">
                    <input
                      type="text"
                      value={row.jamMulai}
                      onChange={(e) =>
                        updateRowCell(idx, 'jamMulai', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.jamMulai}</span>
                  </td>

                  <td className="text-center !p-[1px]">
                    <input
                      type="text"
                      value={row.jamSelesai}
                      onChange={(e) =>
                        updateRowCell(idx, 'jamSelesai', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.jamSelesai}</span>
                  </td>

                  <td className="text-center !p-[1px]">
                    <input
                      type="text"
                      value={row.totalJam}
                      onChange={(e) =>
                        updateRowCell(idx, 'totalJam', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.totalJam}</span>
                  </td>

                  <td className="text-center !p-[1px]">
                    <input
                      type="text"
                      value={row.uangMakan}
                      onChange={(e) =>
                        updateRowCell(idx, 'uangMakan', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{row.uangMakan}</span>
                  </td>

                  {/* Staggered Blank Signature Cells 1-28 (Wet-Ink Only, No QR) */}
                  {isPairStart ? (
                    <>
                      <td
                        rowSpan={2}
                        className="relative !p-0 align-top text-left"
                      >
                        <span className="absolute top-[1px] left-[2px] font-bold text-[7pt] leading-none pointer-events-none">
                          {rowNum}
                        </span>
                      </td>
                      <td rowSpan={2} className="relative !p-0" />
                      <td
                        rowSpan={2}
                        className="relative !p-0 align-top text-left"
                      >
                        <span className="absolute top-[1px] left-[2px] font-bold text-[7pt] leading-none pointer-events-none">
                          {rowNum + 1}
                        </span>
                      </td>
                      <td rowSpan={2} className="relative !p-0" />
                    </>
                  ) : isLastRow ? (
                    <>
                      <td />
                      <td />
                      <td />
                      <td />
                    </>
                  ) : null}

                  <td
                    className={
                      isLastRow
                        ? 'text-right font-bold !p-[1px] pr-[3px]'
                        : 'text-right !p-[1px] pr-[3px]'
                    }
                  >
                    {isLastRow ? (
                      <>
                        <div className="no-print flex items-center gap-0.5">
                          <span className="text-[7pt] font-bold">RP</span>
                          <input
                            type="text"
                            value={payload.totalNominalRp}
                            onChange={(e) =>
                              updateHeaderField(
                                'totalNominalRp',
                                e.target.value
                              )
                            }
                            placeholder="Total..."
                            className="spkl-inline-input text-right font-bold"
                          />
                        </div>
                        <span className="print-only">
                          {payload.totalNominalRp
                            ? `RP ${payload.totalNominalRp}`
                            : 'RP'}
                        </span>
                      </>
                    ) : (
                      <>
                        <input
                          type="text"
                          value={row.nominal}
                          onChange={(e) =>
                            updateRowCell(idx, 'nominal', e.target.value)
                          }
                          className="spkl-inline-input no-print text-right"
                        />
                        <span className="print-only">{row.nominal}</span>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Bottom Confirmation & Sign-Off Boxes (Clean Blank Wet-Ink Boxes) */}
        <div className="mt-[6px] flex-1 flex flex-col justify-end">
          <div className="flex justify-end pr-[12%]">
            <div className="text-center text-[7.8pt] leading-[1.25] mb-[2px]">
              <div className="inline-flex items-center gap-1">
                <span>Purwakarta,</span>
                <InlineDateInput
                  value={payload.confirmTanggal}
                  onChange={(val) => updateHeaderField('confirmTanggal', val)}
                  className="!py-0 !min-w-[125px] text-[7.8pt]"
                />
              </div>
              <div>Confirm OK</div>
            </div>
          </div>

          <div className="flex justify-between items-end gap-6">
            {/* Left Sign Box: Diperiksa, */}
            <table className="spkl-sign-table w-[28%] text-[7.8pt]">
              <tbody>
                <tr className="h-[15px]">
                  <td colSpan={2}>Diperiksa,</td>
                </tr>
                <tr className="h-[46px]">
                  <td className="w-1/2" />
                  <td className="w-1/2" />
                </tr>
                <tr className="h-[15px]">
                  <td>
                    <input
                      type="text"
                      value={payload.diperiksaFinanceNama}
                      onChange={(e) =>
                        updateHeaderField(
                          'diperiksaFinanceNama',
                          e.target.value
                        )
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">
                      {payload.diperiksaFinanceNama || 'Ira Siti'}
                    </span>
                  </td>
                  <td>
                    <input
                      type="text"
                      value={payload.diperiksaHrdNama}
                      onChange={(e) =>
                        updateHeaderField('diperiksaHrdNama', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">
                      {payload.diperiksaHrdNama || 'Winda Nuraeni'}
                    </span>
                  </td>
                </tr>
                <tr className="h-[15px]">
                  <td>Finance</td>
                  <td>PIC HRD</td>
                </tr>
              </tbody>
            </table>

            {/* Right Sign Box: Disetujui, Diketahui, Dibuat, */}
            <table className="spkl-sign-table w-[48%] text-[7.8pt]">
              <tbody>
                <tr className="h-[15px]">
                  <td className="w-1/3">Disetujui,</td>
                  <td className="w-1/3">Diketahui,</td>
                  <td className="w-1/3">Dibuat,</td>
                </tr>
                <tr className="h-[46px]">
                  <td />
                  <td />
                  <td />
                </tr>
                <tr className="h-[15px]">
                  <td>
                    <input
                      type="text"
                      value={payload.disetujuiBodNama}
                      onChange={(e) =>
                        updateHeaderField('disetujuiBodNama', e.target.value)
                      }
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">
                      {payload.disetujuiBodNama || 'Kinenta Harsono'}
                    </span>
                  </td>
                  <td>
                    <input
                      type="text"
                      value={payload.diketahuiManagerNama}
                      onChange={(e) =>
                        updateHeaderField(
                          'diketahuiManagerNama',
                          e.target.value
                        )
                      }
                      placeholder="Nama Asst.Mgr..."
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">
                      {payload.diketahuiManagerNama}
                    </span>
                  </td>
                  <td>
                    <input
                      type="text"
                      value={payload.dibuatLeaderNama}
                      onChange={(e) =>
                        updateHeaderField('dibuatLeaderNama', e.target.value)
                      }
                      placeholder="Nama Leader..."
                      className="spkl-inline-input no-print text-center"
                    />
                    <span className="print-only">{leaderDisplayName}</span>
                  </td>
                </tr>
                <tr className="h-[15px]">
                  <td>BOD</td>
                  <td>Asst.Manager</td>
                  <td>Leader</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
