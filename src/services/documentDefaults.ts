import { getTodayISO } from '../data/templates';
import {
  CutiPayload,
  DocumentModuleId,
  DocumentPayload,
  LemburPayload,
  LemburRowItem,
  PmkPayload,
} from '../types';

export function createEmptyLemburRow(): LemburRowItem {
  return {
    nik: '',
    nama: '',
    proses: '',
    grup: '',
    plan: '',
    actual: '',
    jamMulai: '07:30',
    jamSelesai: '15:15',
    totalJam: '7 Jam',
    uangMakan: '',
    nominal: '',
  };
}

export function createDefaultPmkPayload(): PmkPayload {
  const today = getTodayISO();
  return {
    departemen: 'Produksi Export',
    nama: '',
    nik: '',
    mutasiNo: '13',
    ketKanan: '(Lain- lain)',
    padaTanggal: today,
    activeTemplate: 'absen_manual',
    izinDate: '',
    izinReason: '',
    sakitDate: '',
    onHkwDate: '',
    offHkwDate: '',
    leaveDate: '',
    leaveTime: '',
    leaveReason: '',
    sickEarlyDate: '',
    sickEarlyTime: '',
    deptAwal: '',
    deptBaru: '',
    mutasiStartDate: '',
    shiftAwal: '',
    shiftBaru: '',
    shiftStartDate: '',
    customUraian: '',
    tglPemohon: today,
    namaPemohon: '',
    gajiLama: {
      tglMasuk: '',
      jabatan: '',
      golongan: '',
      gajiSekarang: '',
    },
    gajiBaru: {
      mulaiTgl: '',
      jabatan: '',
      golongan: '',
      usulanGaji: '',
    },
    catatanHrdTanggal: '',
    catatanHrdNama: '',
  };
}

export function createDefaultCutiPayload(): CutiPayload {
  const today = getTodayISO();
  return {
    nama: '',
    nik: '',
    bagianDept: '',
    jabatan: '',
    mulaiBekerja: '',
    tglPemohon: today,
    tahunanMark: '',
    selectedJenis: {
      hamil: false,
      menikah: false,
      menikahkan: false,
      khitan: false,
      istri_melahirkan: false,
      meninggal_inti: false,
      meninggal_serumah: false,
      bencana: false,
    },
    lamaCuti: '',
    tglMulaiCuti: '',
    tglSelesaiCuti: '',
    alamatLine1: '',
    alamatLine2: '',
    telepon: '',
    alasanLine1: '',
    alasanLine2: '',
    disetujuiDari: '',
    disetujuiSampai: '',
    ditangguhkanSampai: '',
    dialihkanKe: '',
    ttdSpv: '',
    ttdDeptHead: '',
    ttdBod: '',
    periodeDiambil1: '',
    periodeDiambil2: '',
    sudahDiambilHari: '',
    diberikanTanggal: '',
    diberikanSelamaHari: '',
    periodeBelum1: '',
    periodeBelum2: '',
    belumDiambilHari: '',
    ttdPersonalia: '',
  };
}

export function createDefaultLemburPayload(): LemburPayload {
  const today = getTodayISO();
  return {
    tanggal: today,
    shiftGroup: 'I / B',
    sectionLine: 'PP Export',
    leader: '',
    rows: [createEmptyLemburRow()],
    confirmTanggal: today,
    diperiksaFinanceNama: 'Ira Siti',
    diperiksaHrdNama: 'Winda Nuraeni',
    disetujuiBodNama: 'Kinenta Harsono',
    diketahuiManagerNama: '',
    dibuatLeaderNama: '',
    totalNominalRp: '',
  };
}

export function createDefaultPayloadByDocType(
  docType: DocumentModuleId
): DocumentPayload {
  switch (docType) {
    case 'pmk':
      return createDefaultPmkPayload();
    case 'cuti':
      return createDefaultCutiPayload();
    case 'lembur':
      return createDefaultLemburPayload();
  }
}

export function buildDocumentMetaSummary(
  docType: DocumentModuleId,
  payload: DocumentPayload
): { title: string; subtitle: string } {
  if (docType === 'pmk') {
    const p = payload as PmkPayload;
    const target = p.nama.trim() || 'PMK Baru';
    return {
      title: `PMK — ${target}`,
      subtitle: `${p.departemen || 'Departemen'} · ${p.ketKanan || 'Mutasi'}`,
    };
  }
  if (docType === 'cuti') {
    const c = payload as CutiPayload;
    const target = c.nama.trim() || 'Cuti Baru';
    const days = c.lamaCuti.trim() ? `${c.lamaCuti} hari` : 'Cuti';
    return {
      title: `Permohonan Cuti — ${target}`,
      subtitle: `${c.bagianDept || 'Bagian'} · ${days}`,
    };
  }
  const l = payload as LemburPayload;
  const activeCount = l.rows.filter(
    (r) => r.nama.trim() || r.nik.trim()
  ).length;
  return {
    title: `SPKL — ${l.sectionLine || 'Section'}`,
    subtitle: `${l.shiftGroup || 'Shift'} · ${activeCount} manpower`,
  };
}
