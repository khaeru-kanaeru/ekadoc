export interface Manpower {
  nik: string;
  nama: string;
  lineDetail?: string;
  joinDate?: string;
}

export type UraianTemplateKey =
  | 'absen_manual'
  | 'kontrak_perpanjang'
  | 'kontrak_tidak'
  | 'kontrak_magang'
  | 'izin_pribadi'
  | 'izin_sakit'
  | 'revisi_ganti_hari'
  | 'revisi_meninggalkan_plant'
  | 'revisi_pulang_sakit'
  | 'mutasi_karyawan'
  | 'setting_shift'
  | 'custom';

export interface TemplateConfig {
  ketKanan: string;
  mutasiNo: string;
}

export type DocumentModuleId = 'pmk' | 'cuti' | 'lembur' | 'ppam' | 'ppk';
export type DocumentCode =
  | 'FRM-HRD-003'
  | 'FRM-HRD-012'
  | 'FRM-OPS-004'
  | 'FRM-EXP-PRD-019'
  | 'FRM-MIT-012-00';

export type WorkspaceEditMode = 'form' | 'inline';

export interface PmkPayload {
  departemen: string;
  nama: string;
  nik: string;
  mutasiNo: string;
  ketKanan: string;
  padaTanggal: string;
  activeTemplate: UraianTemplateKey;
  izinDate: string;
  izinReason: string;
  sakitDate: string;
  onHkwDate: string;
  offHkwDate: string;
  leaveDate: string;
  leaveTime: string;
  leaveReason: string;
  sickEarlyDate: string;
  sickEarlyTime: string;
  deptAwal: string;
  deptBaru: string;
  mutasiStartDate: string;
  shiftAwal: string;
  shiftBaru: string;
  shiftStartDate: string;
  customUraian: string;
  tglPemohon: string;
  namaPemohon: string;
  gajiLama: {
    tglMasuk: string;
    jabatan: string;
    golongan: string;
    gajiSekarang: string;
  };
  gajiBaru: {
    mulaiTgl: string;
    jabatan: string;
    golongan: string;
    usulanGaji: string;
  };
  catatanHrdTanggal: string;
  catatanHrdNama: string;
}

export type CutiTypeKey =
  | 'tahunan'
  | 'hamil'
  | 'menikah'
  | 'menikahkan'
  | 'khitan'
  | 'istri_melahirkan'
  | 'meninggal_inti'
  | 'meninggal_serumah'
  | 'bencana';

export interface CutiPayload {
  nama: string;
  nik: string;
  bagianDept: string;
  jabatan: string;
  mulaiBekerja: string;
  tglPemohon: string;
  tahunanMark: string;
  selectedJenis: Record<Exclude<CutiTypeKey, 'tahunan'>, boolean>;
  lamaCuti: string;
  tglMulaiCuti: string;
  tglSelesaiCuti: string;
  alamatLine1: string;
  alamatLine2: string;
  telepon: string;
  alasanLine1: string;
  alasanLine2: string;
  disetujuiDari: string;
  disetujuiSampai: string;
  ditangguhkanSampai: string;
  dialihkanKe: string;
  ttdSpv: string;
  ttdDeptHead: string;
  ttdBod: string;
  periodeDiambil1: string;
  periodeDiambil2: string;
  sudahDiambilHari: string;
  diberikanTanggal: string;
  diberikanSelamaHari: string;
  periodeBelum1: string;
  periodeBelum2: string;
  belumDiambilHari: string;
  ttdPersonalia: string;
}

export interface LemburRowItem {
  nik: string;
  nama: string;
  proses: string;
  grup: string;
  plan: string;
  actual: string;
  jamMulai: string;
  jamSelesai: string;
  totalJam: string;
  uangMakan: string;
  nominal: string;
}

export interface LemburPayload {
  tanggal: string;
  shiftGroup: string;
  sectionLine: string;
  leader: string;
  rows: LemburRowItem[];
  confirmTanggal: string;
  diperiksaFinanceNama: string;
  diperiksaHrdNama: string;
  disetujuiBodNama: string;
  diketahuiManagerNama: string;
  dibuatLeaderNama: string;
  totalNominalRp: string;
}

export interface PpamPayload {
  namaAlatMesin: string;
  noSeriAlatMesin: string;
  noBeiAlatMesin: string;
  bagianLineShift: string;
  dibuatOleh: string;
  tanggal: string;
  jam: string;
  noDok: string;
  diketahuiPemohonNama: string;
  dibuatPemohonNama: string;
  uraianPermintaan: string;
  diterimaTanggal: string;
  diterimaJam: string;
  diterimaMtcNama: string;
  targetPerbaikan: string;
  perbaikanStartTanggal: string;
  perbaikanFinishTanggal: string;
  perbaikanStartJam: string;
  perbaikanFinishJam: string;
  penyebab: string;
  uraianPerbaikan: string;
  penggantiSparePart: string;
  sparePartCondition: '' | 'baru' | 'bekas';
  diketahuiPerbaikanNama: string;
  dikerjakanNama: string;
  verifikasiCatatan: string;
  verifikasiTanggal: string;
  verifikasiJam: string;
  hasilStatus: '' | 'OK' | 'NG';
  diketahuiVerifikasiNama: string;
  diperiksaVerifikasiNama: string;
}

export interface PpkPayload {
  noDokumen: string;
  computerName: string;
  userName: string;
  dept: string;
  tanggal: string;
  jam: string;
  jenisKeluhan1: string;
  jenisKeluhan2: string;
  userDeptHeadNama: string;
  userSignNama: string;
  jenisPengecekan1: string;
  jenisPengecekan2: string;
  counterMeasure1: string;
  counterMeasure2: string;
  counterMeasure3: string;
  counterMeasure4: string;
  counterMeasure5: string;
  jenisKerusakan1: string;
  jenisKerusakan2: string;
  jenisKerusakan3: string;
  jenisKerusakan4: string;
  jenisKerusakan5: string;
  jenisKerusakan6: string;
  tglPenanganan: string;
  jamMulai: string;
  jamSelesai: string;
  statusPerbaikan: '' | 'OK' | 'NG';
  nextPlanOk1: string;
  nextPlanOk2: string;
  nextPlanNg1: string;
  nextPlanNg2: string;
  verifikasiUserNama: string;
  verifikasiTsNama: string;
}

export type DocumentPayload =
  | PmkPayload
  | CutiPayload
  | LemburPayload
  | PpamPayload
  | PpkPayload;

export interface DocumentAttachmentItem {
  id: string;
  imageDataUrl: string;
  caption: string;
  order: number;
}
