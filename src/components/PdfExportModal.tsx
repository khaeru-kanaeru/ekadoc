import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, CheckCircle2, FileText, Loader2, X } from 'lucide-react';

export interface PdfExportProgress {
  visible: boolean;
  phase: 'preparing' | 'rendering' | 'compiling' | 'done';
  currentPage: number;
  totalPages: number;
  percent: number;
  filename: string;
}

interface PdfExportModalProps {
  progress: PdfExportProgress;
  onCancel: () => void;
  onClose: () => void;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  progress,
  onCancel,
  onClose,
}) => {
  const isDone = progress.phase === 'done';

  const statusTitle = (() => {
    switch (progress.phase) {
      case 'preparing':
        return 'Menyiapkan Tata Letak A4';
      case 'rendering':
        return `Merender Halaman ${progress.currentPage} dari ${progress.totalPages}`;
      case 'compiling':
        return 'Menyusun Dokumen PDF';
      case 'done':
        return 'PDF Siap Diunduh';
    }
  })();

  const statusSubtitle = (() => {
    switch (progress.phase) {
      case 'preparing':
        return 'Mengatur skala dokumen dan membersihkan tampilan editor...';
      case 'rendering':
        return 'Mengonversi halaman beresolusi tinggi agar tajam saat dicetak.';
      case 'compiling':
        return `Menggabungkan ${progress.totalPages} halaman menjadi satu berkas PDF...`;
      case 'done':
        return progress.filename;
    }
  })();

  const steps = [
    {
      label: 'Persiapan tata letak A4',
      done: progress.phase !== 'preparing',
      active: progress.phase === 'preparing',
    },
    {
      label: `Render halaman (${Math.min(progress.currentPage, progress.totalPages)}/${progress.totalPages})`,
      done: progress.phase === 'compiling' || progress.phase === 'done',
      active: progress.phase === 'rendering',
    },
    {
      label: 'Finalisasi berkas PDF',
      done: progress.phase === 'done',
      active: progress.phase === 'compiling',
    },
  ];

  return (
    <AnimatePresence>
      {progress.visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="pdf-export-overlay fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-2xl w-[420px] max-w-full shadow-2xl overflow-hidden"
          >
            {/* Top visual area */}
            <div className="px-6 pt-6 pb-5 border-b border-slate-100 flex items-center gap-4">
              <div className="relative w-14 h-16 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0 overflow-hidden">
                {isDone ? (
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className="text-emerald-600"
                  >
                    <CheckCircle2 className="w-7 h-7" />
                  </motion.div>
                ) : (
                  <>
                    <FileText className="w-6 h-6 text-blue-600" />
                    <motion.div
                      animate={{ y: [-24, 28, -24] }}
                      transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="absolute inset-x-1 h-0.5 bg-blue-500/80 shadow-[0_0_8px_rgba(37,99,235,0.65)]"
                    />
                  </>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-ui-display text-[15px] font-bold text-slate-900 m-0 truncate">
                    {statusTitle}
                  </h3>
                  <span className="font-ui-mono text-xs font-semibold text-blue-600 shrink-0">
                    {progress.percent}%
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 mb-0 truncate">
                  {statusSubtitle}
                </p>
              </div>
            </div>

            {/* Progress bar & step checklist */}
            <div className="px-6 py-5 space-y-4">
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${
                    isDone ? 'bg-emerald-500' : 'bg-blue-600'
                  }`}
                  initial={{ width: 0 }}
                  animate={{ width: `${progress.percent}%` }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                />
              </div>

              <div className="space-y-2.5">
                {steps.map((step) => (
                  <div
                    key={step.label}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          step.done
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                            : step.active
                              ? 'bg-blue-50 text-blue-600 border border-blue-200'
                              : 'bg-slate-50 text-slate-400 border border-slate-200'
                        }`}
                      >
                        {step.done ? (
                          <Check className="w-3 h-3" />
                        ) : step.active ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        )}
                      </span>
                      <span
                        className={`truncate ${
                          step.done
                            ? 'text-slate-700 font-medium'
                            : step.active
                              ? 'text-slate-900 font-semibold'
                              : 'text-slate-400'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-400">
                {isDone
                  ? 'Unduhan otomatis dimulai'
                  : 'Format A4 · Resolusi tinggi'}
              </span>
              {isDone ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  Selesai
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Batalkan
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
