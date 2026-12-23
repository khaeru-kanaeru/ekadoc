import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  CalendarDays,
  ClipboardList,
  Clock,
  Database,
  Download,
  Eye,
  FileEdit,
  FileText,
  ImagePlus,
  Menu,
  Monitor,
  RotateCcw,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { DatabaseModal } from './components/DatabaseModal';
import { DocumentComposer } from './components/DocumentComposer';
import {
  DocumentPreviewModal,
  DocumentSheetStack,
  PrintableDocumentBundle,
} from './components/DocumentPrintHost';
import { PdfExportModal, PdfExportProgress } from './components/PdfExportModal';
import { DOCUMENT_TYPES } from './data/documentTypes';
import { DB_KEY, DEFAULT_MP_DATABASE, LOGO_KEY } from './data/templates';
import {
  buildDocumentMetaSummary,
  createDefaultCutiPayload,
  createDefaultLemburPayload,
  createDefaultPayloadByDocType,
  createDefaultPmkPayload,
  createDefaultPpamPayload,
  createDefaultPpkPayload,
} from './services/documentDefaults';
import { fetchManpowerFromGoogleSheet } from './services/googleSheetMp';
import { compressImageFile } from './services/imageUtils';
import {
  DocumentAttachmentItem,
  DocumentModuleId,
  DocumentPayload,
  Manpower,
  WorkspaceEditMode,
} from './types';

const DEFAULT_LOGO = `${import.meta.env.BASE_URL}logo.svg`;
const INLINE_ZOOM_OPTIONS = [0.65, 0.75, 0.85, 1] as const;

function loadSavedMpDatabase(): Manpower[] {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default database
  }
  return DEFAULT_MP_DATABASE;
}

function getModuleIcon(id: DocumentModuleId) {
  switch (id) {
    case 'pmk':
      return FileText;
    case 'cuti':
      return CalendarDays;
    case 'lembur':
      return Clock;
    case 'ppam':
      return Wrench;
    case 'ppk':
      return Monitor;
  }
}

export function App() {
  const [activeDocType, setActiveDocType] = useState<DocumentModuleId>('pmk');
  const [editMode, setEditMode] = useState<WorkspaceEditMode>('form');
  const [inlineZoom, setInlineZoom] = useState<number>(0.85);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [payloads, setPayloads] = useState<
    Record<DocumentModuleId, DocumentPayload>
  >(() => ({
    pmk: createDefaultPmkPayload(),
    cuti: createDefaultCutiPayload(),
    lembur: createDefaultLemburPayload(),
    ppam: createDefaultPpamPayload(),
    ppk: createDefaultPpkPayload(),
  }));

  const [attachmentsByDoc, setAttachmentsByDoc] = useState<
    Record<DocumentModuleId, DocumentAttachmentItem[]>
  >({
    pmk: [],
    cuti: [],
    lembur: [],
    ppam: [],
    ppk: [],
  });

  // Master MP & Logo
  const [mpDatabase, setMpDatabase] = useState<Manpower[]>(loadSavedMpDatabase);
  const [isSyncingMp, setIsSyncingMp] = useState(false);
  const [mpSyncError, setMpSyncError] = useState<string | null>(null);
  const [isDbModalOpen, setIsDbModalOpen] = useState(false);
  const [customLogo, setCustomLogo] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LOGO_KEY);
    } catch {
      return null;
    }
  });

  // Preview & PDF export
  const [previewBundle, setPreviewBundle] =
    useState<PrintableDocumentBundle | null>(null);
  const [pdfExportBundle, setPdfExportBundle] =
    useState<PrintableDocumentBundle | null>(null);
  const [pdfProgress, setPdfProgress] = useState<PdfExportProgress>({
    visible: false,
    phase: 'preparing',
    currentPage: 1,
    totalPages: 1,
    percent: 0,
    filename: '',
  });
  const pdfCancelledRef = useRef(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const inlineAttachmentInputRef = useRef<HTMLInputElement>(null);

  const syncFromGoogleSheet = useCallback(async () => {
    setIsSyncingMp(true);
    setMpSyncError(null);
    try {
      const sheetData = await fetchManpowerFromGoogleSheet();
      if (sheetData.length > 0) {
        setMpDatabase(sheetData);
        try {
          localStorage.setItem(DB_KEY, JSON.stringify(sheetData));
        } catch {
          // Ignore storage quota
        }
      }
    } catch (err) {
      setMpSyncError(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil data manpower dari Google Sheets.'
      );
    } finally {
      setIsSyncingMp(false);
    }
  }, []);

  useEffect(() => {
    void syncFromGoogleSheet();
  }, [syncFromGoogleSheet]);

  const handleSaveDatabase = (nextDb: Manpower[]) => {
    setMpDatabase(nextDb);
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(nextDb));
    } catch {
      // Ignore storage quota
    }
  };

  const handleLogoUpload = (dataUrl: string) => {
    setCustomLogo(dataUrl);
    try {
      localStorage.setItem(LOGO_KEY, dataUrl);
    } catch {
      // Ignore storage quota
    }
  };

  const handleResetLogo = () => {
    setCustomLogo(null);
    try {
      localStorage.removeItem(LOGO_KEY);
    } catch {
      // Ignore storage quota
    }
  };

  const handleSidebarLogoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleLogoUpload(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const activeDocMeta = useMemo(
    () =>
      DOCUMENT_TYPES.find((d) => d.id === activeDocType) ?? DOCUMENT_TYPES[0],
    [activeDocType]
  );

  const activePayload = payloads[activeDocType];
  const activeAttachments = attachmentsByDoc[activeDocType];

  const activeBundle = useMemo<PrintableDocumentBundle>(() => {
    const meta = buildDocumentMetaSummary(activeDocType, activePayload);
    return {
      docType: activeDocType,
      title: meta.title,
      payload: activePayload,
      attachments: activeAttachments,
    };
  }, [activeDocType, activePayload, activeAttachments]);

  const handleChangeActivePayload = useCallback(
    (updater: (prev: DocumentPayload) => DocumentPayload) => {
      setPayloads((prev) => ({
        ...prev,
        [activeDocType]: updater(prev[activeDocType]),
      }));
    },
    [activeDocType]
  );

  const handleChangeActiveAttachments = useCallback(
    (updater: (prev: DocumentAttachmentItem[]) => DocumentAttachmentItem[]) => {
      setAttachmentsByDoc((prev) => ({
        ...prev,
        [activeDocType]: updater(prev[activeDocType]),
      }));
    },
    [activeDocType]
  );

  const handleResetActiveDoc = () => {
    setPayloads((prev) => ({
      ...prev,
      [activeDocType]: createDefaultPayloadByDocType(activeDocType),
    }));
    setAttachmentsByDoc((prev) => ({
      ...prev,
      [activeDocType]: [],
    }));
  };

  const handleInlineAttachmentUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = Math.max(0, 10 - activeAttachments.length);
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
          order: activeAttachments.length + i,
        });
      } catch {
        // Ignore invalid image
      }
    }

    if (nextItems.length > 0) {
      handleChangeActiveAttachments((prev) => [...prev, ...nextItems]);
    }
    e.target.value = '';
  };

  // Direct PDF Generation using off-screen clean print host
  const handleDownloadPdf = async (bundleToExport: PrintableDocumentBundle) => {
    if (pdfProgress.visible && pdfProgress.phase !== 'done') return;
    pdfCancelledRef.current = false;

    const docMeta =
      DOCUMENT_TYPES.find((d) => d.id === bundleToExport.docType) ??
      DOCUMENT_TYPES[0];
    const safeSlug = bundleToExport.title
      .replace(/[^a-zA-Z0-9\s_-]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 48);
    const fileName = `${docMeta.code}-${safeSlug || docMeta.id}.pdf`;
    const estimatedPages =
      1 + Math.ceil(bundleToExport.attachments.length / 4);

    setPdfExportBundle(bundleToExport);
    setPdfProgress({
      visible: true,
      phase: 'preparing',
      currentPage: 1,
      totalPages: estimatedPages,
      percent: 12,
      filename: fileName,
    });

    await new Promise((resolve) => setTimeout(resolve, 260));
    if (pdfCancelledRef.current) {
      setPdfExportBundle(null);
      return;
    }

    const host = document.getElementById('dms-pdf-export-host');
    if (!host) {
      setPdfProgress((prev) => ({ ...prev, visible: false }));
      setPdfExportBundle(null);
      return;
    }

    const pageElements = Array.from(
      host.querySelectorAll<HTMLElement>('.a4-page')
    );
    if (pageElements.length === 0) {
      setPdfProgress((prev) => ({ ...prev, visible: false }));
      setPdfExportBundle(null);
      return;
    }

    try {
      document.body.classList.add('pdf-export-mode');
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      );

      let pdf: jsPDF | null = null;
      for (let i = 0; i < pageElements.length; i++) {
        if (pdfCancelledRef.current) break;

        const pageEl = pageElements[i];
        const isLandscape = pageEl.dataset.orientation === 'landscape';
        const orientation: 'landscape' | 'portrait' = isLandscape
          ? 'landscape'
          : 'portrait';
        const pageWidth = isLandscape ? 297 : 210;
        const pageHeight = isLandscape ? 210 : 297;

        setPdfProgress({
          visible: true,
          phase: 'rendering',
          currentPage: i + 1,
          totalPages: pageElements.length,
          percent: Math.round(20 + ((i + 0.5) / pageElements.length) * 65),
          filename: fileName,
        });

        const imgData = await toPng(pageEl, {
          pixelRatio: 2.2,
          backgroundColor: '#ffffff',
          cacheBust: true,
        });

        if (pdfCancelledRef.current) break;

        if (!pdf) {
          pdf = new jsPDF({
            orientation,
            unit: 'mm',
            format: 'a4',
            compress: true,
          });
        } else {
          pdf.addPage('a4', orientation);
        }

        pdf.addImage(
          imgData,
          'PNG',
          0,
          0,
          pageWidth,
          pageHeight,
          undefined,
          'FAST'
        );
      }

      if (pdf && !pdfCancelledRef.current) {
        setPdfProgress({
          visible: true,
          phase: 'compiling',
          currentPage: pageElements.length,
          totalPages: pageElements.length,
          percent: 94,
          filename: fileName,
        });
        pdf.save(fileName);
        setPdfProgress({
          visible: true,
          phase: 'done',
          currentPage: pageElements.length,
          totalPages: pageElements.length,
          percent: 100,
          filename: fileName,
        });
      }
    } catch (err) {
      console.error('PDF export failed:', err);
      setPdfProgress((prev) => ({ ...prev, visible: false }));
    } finally {
      document.body.classList.remove('pdf-export-mode');
      setTimeout(() => {
        setPdfExportBundle(null);
      }, 250);
    }
  };

  const isExportingPdf = pdfProgress.visible && pdfProgress.phase !== 'done';

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={customLogo || DEFAULT_LOGO}
            alt="Logo PT Kinenta Indonesia"
            className="w-8 h-8 object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="font-ui-display text-sm font-bold text-slate-900 leading-tight truncate">
              PT Kinenta Indonesia
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              Pembuat Dokumen PDF
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Document Type List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Template Dokumen
        </div>

        {DOCUMENT_TYPES.map((doc) => {
          const Icon = getModuleIcon(doc.id);
          const isActive = activeDocType === doc.id;
          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => {
                setActiveDocType(doc.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-lg flex items-start gap-2.5 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  isActive ? 'text-blue-600' : 'text-slate-400'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div
                  className={`text-xs leading-snug truncate ${
                    isActive ? 'font-bold text-blue-800' : 'font-semibold'
                  }`}
                >
                  {doc.shortName}
                </div>
                <div className="font-ui-mono text-[10px] text-slate-500 mt-0.5">
                  {doc.code} · {doc.orientation === 'landscape' ? 'A4 Landscape' : 'A4 Portrait'}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Bottom Utilities */}
      <div className="p-3 border-t border-slate-200 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setIsDbModalOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Database className="w-4 h-4 text-slate-500" />
            Database MP
          </span>
          <span className="font-ui-mono text-[11px] text-slate-500">
            {mpDatabase.length}
          </span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 text-slate-500" />
            Ganti Logo
          </button>
          {customLogo && (
            <button
              type="button"
              onClick={handleResetLogo}
              title="Kembalikan logo bawaan"
              className="px-2 py-2 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
            >
              Reset
            </button>
          )}
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleSidebarLogoPick}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="app-shell min-h-screen flex bg-[#f8fafc] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-[268px] shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[85vw] bg-white h-full shadow-xl z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Sticky Top Bar (3 Clean Zones) */}
        <header className="no-print h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          {/* Left: Mobile Trigger + Active Doc Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Buka menu dokumen"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-ui-display text-sm font-bold text-slate-900 m-0 truncate">
                  {activeDocMeta.name}
                </h1>
                <span className="hidden xl:inline font-ui-mono text-[11px] text-slate-400">
                  {activeDocMeta.code}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Dual Mode Segmented Switch (Form Input vs Edit Inline) */}
          <div
            className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg shrink-0"
            role="tablist"
            aria-label="Mode Pengisian Dokumen"
          >
            <button
              type="button"
              role="tab"
              aria-selected={editMode === 'form'}
              onClick={() => setEditMode('form')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                editMode === 'form'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Mode Form
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={editMode === 'inline'}
              onClick={() => setEditMode('inline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                editMode === 'inline'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileEdit className="w-3.5 h-3.5" />
              Edit Inline
            </button>
          </div>

          {/* Right: Preview & Download PDF */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewBundle(activeBundle)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              Pratinjau A4
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPdf(activeBundle)}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {isExportingPdf ? 'Membuat PDF...' : 'Download PDF'}
            </button>
          </div>
        </header>

        {/* Main Content: Either Form Mode or Live Inline A4 Mode */}
        {editMode === 'form' ? (
          <main className="flex-1 p-4 sm:p-6">
            <DocumentComposer
              docType={activeDocType}
              payload={activePayload}
              onChangePayload={handleChangeActivePayload}
              attachments={activeAttachments}
              onChangeAttachments={handleChangeActiveAttachments}
              mpDatabase={mpDatabase}
              onReset={handleResetActiveDoc}
              onSwitchToInline={() => setEditMode('inline')}
              onPreview={() => setPreviewBundle(activeBundle)}
              onDownloadPdf={() => void handleDownloadPdf(activeBundle)}
              isExportingPdf={isExportingPdf}
            />
          </main>
        ) : (
          <main className="flex-1 flex flex-col min-h-0">
            {/* Inline Canvas Sub-Toolbar */}
            <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-600 m-0">
                Klik langsung pada kolom berwarna kuning di lembar A4 untuk
                mengedit. Perubahan tersinkron otomatis dengan Mode Form.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
                  role="group"
                  aria-label="Zoom lembar A4"
                >
                  {INLINE_ZOOM_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setInlineZoom(opt)}
                      className={`px-2 py-1 text-[11px] font-ui-mono font-medium rounded-md cursor-pointer ${
                        inlineZoom === opt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {Math.round(opt * 100)}%
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={activeAttachments.length >= 10}
                  onClick={() => inlineAttachmentInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Lampiran
                  {activeAttachments.length > 0
                    ? ` (${activeAttachments.length})`
                    : ''}
                </button>
                <input
                  ref={inlineAttachmentInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleInlineAttachmentUpload}
                />

                <button
                  type="button"
                  onClick={handleResetActiveDoc}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            </div>

            {/* Live Editable A4 Canvas */}
            <div className="flex-1 overflow-auto canvas-grid py-6 px-4">
              <div
                className="mx-auto w-fit"
                style={
                  inlineZoom !== 1
                    ? {
                        transform: `scale(${inlineZoom})`,
                        transformOrigin: 'top center',
                      }
                    : undefined
                }
              >
                <DocumentSheetStack
                  bundle={activeBundle}
                  mpDatabase={mpDatabase}
                  customLogo={customLogo}
                  onLogoUpload={handleLogoUpload}
                  editable
                  onChangePayload={handleChangeActivePayload}
                />
              </div>
            </div>
          </main>
        )}
      </div>

      {/* Read-Only Paper Preview Modal */}
      <DocumentPreviewModal
        bundle={previewBundle}
        mpDatabase={mpDatabase}
        customLogo={customLogo}
        onLogoUpload={handleLogoUpload}
        onDownloadPdf={(bundle) => void handleDownloadPdf(bundle)}
        isExportingPdf={isExportingPdf}
        onClose={() => setPreviewBundle(null)}
      />

      {/* Off-Screen Clean Print Host for Spotless PDF Export */}
      <div id="dms-pdf-export-host" className="dms-pdf-export-host">
        {pdfExportBundle && (
          <DocumentSheetStack
            bundle={pdfExportBundle}
            mpDatabase={mpDatabase}
            customLogo={customLogo}
            onLogoUpload={handleLogoUpload}
            editable={false}
          />
        )}
      </div>

      {/* Database MP Modal */}
      <DatabaseModal
        isOpen={isDbModalOpen}
        mpDatabase={mpDatabase}
        isSyncing={isSyncingMp}
        syncError={mpSyncError}
        onRefreshFromSheet={() => void syncFromGoogleSheet()}
        onClose={() => setIsDbModalOpen(false)}
        onSaveDatabase={handleSaveDatabase}
      />

      {/* PDF Export Progress Modal */}
      <PdfExportModal
        progress={pdfProgress}
        onCancel={() => {
          pdfCancelledRef.current = true;
          setPdfProgress((prev) => ({ ...prev, visible: false }));
          setPdfExportBundle(null);
        }}
        onClose={() => setPdfProgress((prev) => ({ ...prev, visible: false }))}
      />
    </div>
  );
}

export default App;
