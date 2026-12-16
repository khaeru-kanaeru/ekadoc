import React, { useRef } from 'react';
import { ImagePlus } from 'lucide-react';
import { DocumentAttachmentItem } from '../types';

interface AttachmentPageProps {
  pageNumber?: number;
  orientation?: 'portrait' | 'landscape';
  onDelete?: () => void;
  readOnlyImages?: DocumentAttachmentItem[];
  hidePageBar?: boolean;
}

export const AttachmentPage: React.FC<AttachmentPageProps> = ({
  pageNumber = 1,
  orientation = 'portrait',
  onDelete,
  readOnlyImages,
  hidePageBar = false,
}) => {
  const isLandscape = orientation === 'landscape';
  const areaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const insertResizableImage = (src: string) => {
    const area = areaRef.current;
    if (!area) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'img-resizable';
    wrapper.contentEditable = 'false';

    const img = document.createElement('img');
    img.className = 'wrapped';
    img.alt = 'Lampiran Bukti';
    img.onload = () => {
      const startWidth =
        img.naturalWidth > 0 ? Math.min(img.naturalWidth, 600) : 400;
      wrapper.style.width = `${startWidth}px`;
      wrapper.style.height = 'auto';
    };
    img.src = src;

    wrapper.style.width = '400px';
    wrapper.style.height = 'auto';
    wrapper.appendChild(img);
    area.appendChild(wrapper);
  };

  const wrapUnwrappedImages = () => {
    const area = areaRef.current;
    if (!area) return;

    const imgs = area.querySelectorAll('img:not(.wrapped)');
    imgs.forEach((node) => {
      const img = node as HTMLImageElement;
      img.classList.add('wrapped');

      const wrapper = document.createElement('div');
      wrapper.className = 'img-resizable';
      wrapper.contentEditable = 'false';

      const startWidth =
        img.naturalWidth > 0 ? Math.min(img.naturalWidth, 600) : 400;
      wrapper.style.width = `${startWidth}px`;
      wrapper.style.height = 'auto';

      img.parentNode?.insertBefore(wrapper, img);
      wrapper.appendChild(img);
    });
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (items) {
      let handledImageFile = false;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            handledImageFile = true;
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                insertResizableImage(reader.result);
              }
            };
            reader.readAsDataURL(blob);
          }
        }
      }
      if (handledImageFile) {
        e.preventDefault();
        return;
      }
    }

    setTimeout(wrapUnwrappedImages, 100);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          insertResizableImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  return (
    <div
      className={`page-wrapper${isLandscape ? ' page-wrapper-landscape' : ''}`}
    >
      {!hidePageBar && (
        <div className="page-bar no-print">
          <div className="text-xs font-medium text-slate-600 flex items-center gap-2">
            <span className="font-ui-mono text-slate-500">
              Halaman {pageNumber}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>Lampiran Bukti</span>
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
        className={`a4-page${isLandscape ? ' a4-page-landscape' : ''}`}
        data-orientation={orientation}
      >
        {readOnlyImages ? (
          <div className="flex-1 flex flex-col gap-3 overflow-hidden">
            <div className="text-[9pt] font-bold uppercase tracking-wide border-b border-black pb-1">
              Lampiran Bukti Pendukung
            </div>
            <div
              className={`grid gap-3 flex-1 items-start content-start ${
                readOnlyImages.length === 1
                  ? 'grid-cols-1'
                  : 'grid-cols-2'
              }`}
            >
              {readOnlyImages.map((att, idx) => (
                <figure
                  key={att.id || idx}
                  className="m-0 border border-slate-300 p-1.5 bg-white flex flex-col items-center"
                >
                  <img
                    src={att.imageDataUrl}
                    alt={att.caption || `Lampiran ${idx + 1}`}
                    className={`w-full object-contain ${
                      readOnlyImages.length === 1
                        ? isLandscape
                          ? 'max-h-[155mm]'
                          : 'max-h-[235mm]'
                        : isLandscape
                          ? 'max-h-[74mm]'
                          : 'max-h-[112mm]'
                    }`}
                  />
                  {att.caption && (
                    <figcaption className="mt-1 text-[8pt] text-center text-black">
                      {att.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="no-print flex justify-end mb-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md cursor-pointer transition-colors"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Pilih Gambar Lampiran
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFilePick}
              />
            </div>

            <div
              ref={areaRef}
              className="attachment-area"
              contentEditable
              suppressContentEditableWarning
              onPaste={handlePaste}
              data-placeholder="📄 Klik di sini, lalu tekan Ctrl+V (atau Paste) untuk menempelkan foto/gambar bukti. Arahkan mouse ke sudut Kanan Bawah gambar untuk menarik/memperbesar ukurannya (Garis resize otomatis hilang saat dicetak)."
            />
          </>
        )}
      </div>
    </div>
  );
};
