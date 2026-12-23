import React, { useMemo, useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import { DOCUMENT_TYPES } from '../data/documentTypes';
import {
  CutiPayload,
  DocumentAttachmentItem,
  DocumentModuleId,
  DocumentPayload,
  LemburPayload,
  Manpower,
  PmkPayload,
  PpamPayload,
  PpkPayload,
} from '../types';
import { AttachmentPage } from './AttachmentPage';
import { CutiFormPage } from './CutiFormPage';
import { FormPage } from './FormPage';
import { LemburFormPage } from './LemburFormPage';
import { PpamFormPage } from './PpamFormPage';
import { PpkFormPage } from './PpkFormPage';

export interface PrintableDocumentBundle {
  docType: DocumentModuleId;
  title: string;
  payload: DocumentPayload;
  attachments: DocumentAttachmentItem[];
}

interface DocumentSheetStackProps {
  bundle: PrintableDocumentBundle;
  mpDatabase: Manpower[];
  customLogo: string | null;
  onLogoUpload: (dataUrl: string) => void;
  editable?: boolean;
  onChangePayload?: (
    updater: (prev: DocumentPayload) => DocumentPayload
  ) => void;
}

function chunkAttachments(
  items: DocumentAttachmentItem[],
  size = 4
): DocumentAttachmentItem[][] {
  if (items.length === 0) return [];
  const chunks: DocumentAttachmentItem[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export const DocumentSheetStack: React.FC<DocumentSheetStackProps> = ({
  bundle,
  mpDatabase,
  customLogo,
  onLogoUpload,
  editable = false,
  onChangePayload,
}) => {
  const docMeta =
    DOCUMENT_TYPES.find((d) => d.id === bundle.docType) ?? DOCUMENT_TYPES[0];
  const orientation = docMeta.orientation;
  const attachmentPages = useMemo(
    () => chunkAttachments(bundle.attachments, 4),
    [bundle.attachments]
  );

  return (
    <div
      className={`${editable ? '' : 'dms-sheet-preview '}workspace${
        orientation === 'landscape' ? ' workspace-landscape' : ''
      }`}
    >
      {bundle.docType === 'pmk' && (
        <FormPage
          pageNumber={1}
          mpDatabase={mpDatabase}
          customLogo={customLogo}
          onLogoUpload={onLogoUpload}
          payload={bundle.payload as PmkPayload}
          onChangePayload={
            editable && onChangePayload
              ? (updater) =>
                  onChangePayload((prev) => updater(prev as PmkPayload))
              : undefined
          }
          hidePageBar
        />
      )}

      {bundle.docType === 'cuti' && (
        <CutiFormPage
          pageNumber={1}
          mpDatabase={mpDatabase}
          customLogo={customLogo}
          onLogoUpload={onLogoUpload}
          payload={bundle.payload as CutiPayload}
          onChangePayload={
            editable && onChangePayload
              ? (updater) =>
                  onChangePayload((prev) => updater(prev as CutiPayload))
              : undefined
          }
          hidePageBar
        />
      )}

      {bundle.docType === 'lembur' && (
        <LemburFormPage
          pageNumber={1}
          payload={bundle.payload as LemburPayload}
          mpDatabase={mpDatabase}
          onChangePayload={
            editable && onChangePayload
              ? (updater) =>
                  onChangePayload((prev) => updater(prev as LemburPayload))
              : undefined
          }
          hidePageBar
        />
      )}

      {bundle.docType === 'ppam' && (
        <PpamFormPage
          pageNumber={1}
          mpDatabase={mpDatabase}
          customLogo={customLogo}
          onLogoUpload={onLogoUpload}
          payload={bundle.payload as PpamPayload}
          onChangePayload={
            editable && onChangePayload
              ? (updater) =>
                  onChangePayload((prev) => updater(prev as PpamPayload))
              : undefined
          }
          hidePageBar
        />
      )}

      {bundle.docType === 'ppk' && (
        <PpkFormPage
          pageNumber={1}
          mpDatabase={mpDatabase}
          customLogo={customLogo}
          onLogoUpload={onLogoUpload}
          payload={bundle.payload as PpkPayload}
          onChangePayload={
            editable && onChangePayload
              ? (updater) =>
                  onChangePayload((prev) => updater(prev as PpkPayload))
              : undefined
          }
          hidePageBar
        />
      )}

      {attachmentPages.map((group, idx) => (
        <AttachmentPage
          key={`att-page-${idx}`}
          pageNumber={idx + 2}
          orientation={orientation}
          readOnlyImages={group}
          hidePageBar
        />
      ))}
    </div>
  );
};

interface DocumentPreviewModalProps {
  bundle: PrintableDocumentBundle | null;
  mpDatabase: Manpower[];
  customLogo: string | null;
  onLogoUpload: (dataUrl: string) => void;
  onDownloadPdf: (bundle: PrintableDocumentBundle) => void;
  isExportingPdf: boolean;
  onClose: () => void;
}

const PREVIEW_ZOOM_OPTIONS = [0.6, 0.75, 0.9, 1] as const;

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  bundle,
  mpDatabase,
  customLogo,
  onLogoUpload,
  onDownloadPdf,
  isExportingPdf,
  onClose,
}) => {
  const [zoom, setZoom] = useState<number>(0.75);

  if (!bundle) return null;

  const docMeta =
    DOCUMENT_TYPES.find((d) => d.id === bundle.docType) ?? DOCUMENT_TYPES[0];

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-[2px] flex flex-col">
      {/* Top Preview Toolbar */}
      <div className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-ui-mono text-xs font-semibold text-slate-500 whitespace-nowrap">
            {docMeta.code}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <h3 className="font-ui-display text-sm font-bold text-slate-900 m-0 truncate">
            Pratinjau A4 — {bundle.title}
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="hidden sm:flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
            role="group"
            aria-label="Zoom pratinjau"
          >
            {PREVIEW_ZOOM_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setZoom(opt)}
                className={`px-2 py-1 text-[11px] font-ui-mono font-medium rounded-md cursor-pointer ${
                  zoom === opt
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
            onClick={() => window.print()}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Browser
          </button>

          <button
            type="button"
            onClick={() => onDownloadPdf(bundle)}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {isExportingPdf ? 'Membuat PDF...' : 'Download PDF'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup pratinjau"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable A4 Viewport */}
      <div className="flex-1 overflow-auto canvas-grid py-6 px-4">
        <div
          className="mx-auto w-fit"
          style={
            zoom !== 1
              ? {
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top center',
                }
              : undefined
          }
        >
          <DocumentSheetStack
            bundle={bundle}
            mpDatabase={mpDatabase}
            customLogo={customLogo}
            onLogoUpload={onLogoUpload}
          />
        </div>
      </div>
    </div>
  );
};
