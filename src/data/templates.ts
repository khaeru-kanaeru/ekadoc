import { Manpower, PmkPayload, TemplateConfig, UraianTemplateKey } from '../types';

export const DB_KEY = 'kinenta_mp_database';
export const LOGO_KEY = 'kinenta_custom_logo';

export const DEFAULT_MP_DATABASE: Manpower[] = [
  { nik: '00606250005', nama: 'Tio Rifansyah' },
];

export const MUTASI_KETERANGAN: Record<string, string> = {
  '1': 'Nikah / Cerai',
  '2': 'Cuti',
  '3': 'Kelahiran / Kematian',
  '4': 'Perubahan Alamat',
  '5': 'Tambah Pendidikan / Kursus',
  '6': 'Ijin Meninggalkan Pekerjaan',
  '7': 'Penerima Karyawan',
  '8': 'Perubahan Status',
  '9': 'Pindah Jabatan / Pengangkatan / Perubahan jabatan',
  '10': 'Perubahan isi Pekerja',
  '11': 'Perubahan Gaji / Golongan',
  '12': 'Pengunduran diri / Pemutusan Hubungan Kerja',
  '13': 'Lain- lain',
};

export const TEMPLATES_META: Record<Exclude<UraianTemplateKey, 'custom'>, TemplateConfig> = {
  absen_manual: { ketKanan: '(Lain- lain)', mutasiNo: '13' },
  kontrak_perpanjang: { ketKanan: '(Perubahan Status)', mutasiNo: '8' },
  kontrak_tidak: { ketKanan: '(Pemutusan Hubungan Kerja)', mutasiNo: '12' },
  kontrak_magang: { ketKanan: '(Perubahan Status)', mutasiNo: '8' },
  izin_pribadi: { ketKanan: '(Ijin Meninggalkan Pekerjaan)', mutasiNo: '6' },
  izin_sakit: { ketKanan: '(Lain- lain)', mutasiNo: '13' },
  revisi_ganti_hari: { ketKanan: '(Lain- lain)', mutasiNo: '13' },
  revisi_meninggalkan_plant: { ketKanan: '(Ijin Meninggalkan Pekerjaan)', mutasiNo: '6' },
  revisi_pulang_sakit: { ketKanan: '(Lain- lain)', mutasiNo: '13' },
  mutasi_karyawan: { ketKanan: '(Pindah Jabatan)', mutasiNo: '9' },
  setting_shift: { ketKanan: '(Perubahan isi Pekerja)', mutasiNo: '10' },
};

const INDONESIAN_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function getTodayISO(): string {
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatIndonesianDate(isoValue: string): string {
  if (!isoValue) return '............';
  const parts = isoValue.split('-');
  if (parts.length !== 3) return isoValue;
  const year = parseInt(parts[0], 10);
  const monthIndex = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const month = INDONESIAN_MONTHS[monthIndex];
  if (Number.isNaN(year) || Number.isNaN(day) || !month) return '............';

  const localDate = new Date(year, monthIndex, day);
  const dayName = INDONESIAN_DAYS[localDate.getDay()];
  const paddedDay = String(day).padStart(2, '0');
  return `${dayName}, ${paddedDay} ${month} ${year}`;
}

export function getKeteranganOptions(mutasiNo: string): string[] {
  const textBase = MUTASI_KETERANGAN[mutasiNo] || 'Lain- lain';
  if (textBase.includes('/')) {
    return textBase.split('/').map((part) => `(${part.trim()})`);
  }
  return [`(${textBase})`];
}

export function buildPmkUraianPreviewText(pmk: PmkPayload): string {
  switch (pmk.activeTemplate) {
    case 'absen_manual':
      return 'Dengan ini kami menyampaikan atas nama manpower terlampir diatas mohon untuk di absen manual kan\nDikarenakan ID Card ketinggalan';
    case 'kontrak_perpanjang':
      return 'Dengan ini kami menyampaikan atas nama manpower terlampir diatas mohon untuk diperpanjang kontrak ke kontrak selanjutnya.\n\nData terlampir';
    case 'kontrak_tidak':
      return 'Dengan ini kami menyampaikan atas nama manpower terlampir diatas mohon untuk tidak diperpanjang kontrak\n\nData terlampir';
    case 'kontrak_magang':
      return 'Dengan ini kami menyampaikan atas nama manpower terlampir diatas mohon untuk diperpanjang magang selama 3 bulan\n\nData terlampir';
    case 'izin_pribadi':
      return `Dengan ini memberitahukan bahwa atas nama manpower tersebut tidak masuk kerja pada tanggal ${formatIndonesianDate(pmk.izinDate)} dikarenakan alasan ${pmk.izinReason.trim() || '............'}\n\nEvidance Terlampir`;
    case 'izin_sakit':
      return `Dengan ini memberitahukan bahwa atas nama tidak dapat masuk kerja mulai tanggal ${formatIndonesianDate(pmk.sakitDate)} karena sedang sakit.\n\nEvidance Terlampir`;
    case 'revisi_ganti_hari':
      return `Dengan ini memberitahukan bahwa atas nama manpower diatas akan melakukan off ganti hari\nON HKW : ${formatIndonesianDate(pmk.onHkwDate)}\nOFF HKW : ${formatIndonesianDate(pmk.offHkwDate)}`;
    case 'revisi_meninggalkan_plant':
      return `Dengan ini memberitahukan bahwa atas nama manpower diatas akan meninggalkan plant pada :\nhari/tanggal : ${formatIndonesianDate(pmk.leaveDate)}, mulai pukul ${pmk.leaveTime.trim() || '.....'}, dikarenakan ${pmk.leaveReason.trim() || '............'}.`;
    case 'revisi_pulang_sakit':
      return `Dengan ini memberitahukan bahwa atas nama manpower diatas akan pulang lebih awal pada :\nhari/tanggal : ${formatIndonesianDate(pmk.sickEarlyDate)}, mulai pukul ${pmk.sickEarlyTime.trim() || '.....'}, karena sedang sakit.\n\nResume pasien terlampir`;
    case 'mutasi_karyawan':
      return `Kami menginformasikan bahwa saudara/i akan dilakukan mutasi dengan skema sebagai berikut\nDepartemen Awal : ${pmk.deptAwal.trim() || '............'}\nDepartemen Baru : ${pmk.deptBaru.trim() || '............'}\nTerhitung mulai tanggal : ${formatIndonesianDate(pmk.mutasiStartDate)}.`;
    case 'setting_shift':
      return `Kami menginformasikan bahwa manpower diatas akan dilakukan setting shift dengan skema sebagai berikut\nShift Awal : ${pmk.shiftAwal.trim() || '............'}\nShift Baru : ${pmk.shiftBaru.trim() || '............'}\nTerhitung mulai tanggal : ${formatIndonesianDate(pmk.shiftStartDate)}.`;
    case 'custom':
      return pmk.customUraian;
    default:
      return '';
  }
}
