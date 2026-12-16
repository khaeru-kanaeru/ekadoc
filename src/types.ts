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

export type DocumentModuleId = 'pmk' | 'cuti' | 'lembur' | 'kaizen';
export type DocumentCode =
  | 'FRM-HRD-003'
  | 'FRM-HRD-012'
  | 'FRM-OPS-004'
  | 'FRM-KZN-001';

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

export interface KaizenClassification {
  quality: boolean;
  cost: boolean;
  delivery: boolean;
  safety: boolean;
}

export interface KaizenPayload {
  registrationNo: string;
  title: string;
  startDate: string;
  finishDate: string;
  projectArea: string;
  period: string;
  commentPlantManager: string;
  commentJudges: string;
  nama: string;
  nik: string;
  department: string;
  section: string;
  classification: KaizenClassification;
  beforeImageDataUrl: string;
  beforeDescription: string;
  afterImageDataUrl: string;
  afterDescription: string;
  benchmarkQuantitative: string;
  benchmarkQualitative: string;
  benefitQuantitative: string;
  benefitQualitative: string;
  creatorInitial: string;
  superiorInitial: string;
  deptHeadInitial: string;
  plantManagerInitial: string;
  ratingIdea: string;
}

export type DocumentPayload =
  | PmkPayload
  | CutiPayload
  | LemburPayload
  | KaizenPayload;

export interface DocumentAttachmentItem {
  id: string;
  imageDataUrl: string;
  caption: string;
  order: number;
}
