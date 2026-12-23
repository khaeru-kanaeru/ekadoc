import { DocumentCode, DocumentModuleId } from '../types';

export type DocumentStatus = 'ready' | 'planned';

export interface DocumentTypeItem {
  id: DocumentModuleId;
  code: DocumentCode;
  revision: string;
  name: string;
  shortName: string;
  category: string;
  description: string;
  status: DocumentStatus;
  orientation: 'portrait' | 'landscape';
}

export const DOCUMENT_TYPES: DocumentTypeItem[] = [
  {
    id: 'pmk',
    code: 'FRM-HRD-003',
    revision: 'REV. 01',
    name: 'Pemberitahuan Mutasi Karyawan',
    shortName: 'Mutasi Karyawan (PMK)',
    category: 'HRD & Personalia',
    description:
      'Formulir pemberitahuan mutasi, perpanjangan kontrak, absen manual, izin, dan pengaturan shift karyawan.',
    status: 'ready',
    orientation: 'portrait',
  },
  {
    id: 'cuti',
    code: 'FRM-HRD-012',
    revision: 'REV. 01',
    name: 'Permohonan Cuti Karyawan',
    shortName: 'Permohonan Cuti',
    category: 'HRD & Personalia',
    description:
      'Formulir pengajuan cuti tahunan, cuti melahirkan, dan cuti khusus lengkap dengan kolom persetujuan dan personalia.',
    status: 'ready',
    orientation: 'landscape',
  },
  {
    id: 'lembur',
    code: 'FRM-OPS-004',
    revision: 'REV. 01',
    name: 'Surat Perintah Kerja Lembur',
    shortName: 'Perintah Lembur (SPKL)',
    category: 'Operasional & Produksi',
    description:
      'Formulir perintah kerja lembur per section/line lengkap dengan daftar manpower, target plan/actual, dan jam lembur.',
    status: 'ready',
    orientation: 'landscape',
  },
  {
    id: 'ppam',
    code: 'FRM-EXP-PRD-019',
    revision: 'REV. 00',
    name: 'Permintaan Perbaikan / Pembuatan Alat / Mesin',
    shortName: 'Perbaikan Alat / Mesin (PPAM)',
    category: 'Maintenance & Produksi',
    description:
      'Formulir permintaan perbaikan atau pembuatan alat/mesin produksi lengkap dengan catatan pelaksanaan MTC, pengganti spare part, dan verifikasi.',
    status: 'ready',
    orientation: 'portrait',
  },
  {
    id: 'ppk',
    code: 'FRM-MIT-012-00',
    revision: 'REV. 00',
    name: 'Permintaan Perbaikan Komputer (A5)',
    shortName: 'Perbaikan Komputer (PPK)',
    category: 'IT & Maintenance',
    description:
      'Formulir permintaan perbaikan komputer ukuran A5 (1 form pada separuh atas kertas A4 Portrait) dengan bagian User, Trouble Shooter, dan Verivikasi.',
    status: 'ready',
    orientation: 'portrait',
  },
];
