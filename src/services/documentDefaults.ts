import { getTodayISO } from '../data/templates';
import {
  CutiPayload,
  DocumentModuleId,
  DocumentPayload,
  LemburPayload,
  LemburRowItem,
  PmkPayload,
  PpamPayload,
  PpkPayload,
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

export function createDefaultPpamPayload(): PpamPayload {
  const today = getTodayISO();
  return {
    namaAlatMesin: '',
    noSeriAlatMesin: '',
    noBeiAlatMesin: '',
    bagianLineShift: '',
    dibuatOleh: '',
    tanggal: today,
    jam: '',
    noDok: '',
    diketahuiPemohonNama: '',
    dibuatPemohonNama: '',
    uraianPermintaan: '',
    diterimaTanggal: '',
    diterimaJam: '',
    diterimaMtcNama: '',
    targetPerbaikan: '',
    perbaikanStartTanggal: '',
    perbaikanFinishTanggal: '',
    perbaikanStartJam: '',
    perbaikanFinishJam: '',
    penyebab: '',
    uraianPerbaikan: '',
    penggantiSparePart: '',
    sparePartCondition: '',
    diketahuiPerbaikanNama: '',
    dikerjakanNama: '',
    verifikasiCatatan: '',
    verifikasiTanggal: '',
    verifikasiJam: '',
    hasilStatus: '',
    diketahuiVerifikasiNama: '',
    diperiksaVerifikasiNama: '',
  };
}

export function createDefaultPpkPayload(): PpkPayload {
  const today = getTodayISO();
  return {
    noDokumen: '',
    computerName: '',
    userName: '',
    dept: 'Produksi Export',
    tanggal: today,
    jam: '',
    jenisKeluhan1: '',
    jenisKeluhan2: '',
    userDeptHeadNama: '',
    userSignNama: '',
    jenisPengecekan1: '',
    jenisPengecekan2: '',
    counterMeasure1: '',
    counterMeasure2: '',
    counterMeasure3: '',
    counterMeasure4: '',
    counterMeasure5: '',
    jenisKerusakan1: '',
    jenisKerusakan2: '',
    jenisKerusakan3: '',
    jenisKerusakan4: '',
    jenisKerusakan5: '',
    jenisKerusakan6: '',
    tglPenanganan: '',
    jamMulai: '',
    jamSelesai: '',
    statusPerbaikan: '',
    nextPlanOk1: '',
    nextPlanOk2: '',
    nextPlanNg1: '',
    nextPlanNg2: '',
    verifikasiUserNama: '',
    verifikasiTsNama: '',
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
    case 'ppam':
      return createDefaultPpamPayload();
    case 'ppk':
      return createDefaultPpkPayload();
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
  if (docType === 'ppam') {
    const m = payload as PpamPayload;
    const target = m.namaAlatMesin.trim() || 'Alat / Mesin';
    return {
      title: `PPAM — ${target}`,
      subtitle: `${m.bagianLineShift || 'Produksi'} · ${m.noDok || 'FRM-EXP-PRD-019'}`,
    };
  }
  if (docType === 'ppk') {
    const k = payload as PpkPayload;
    const target = k.computerName.trim() || k.userName.trim() || 'Komputer';
    return {
      title: `PPK — ${target}`,
      subtitle: `${k.dept || 'Departemen'} · Ukuran A5 (A4 Portrait)`,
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
