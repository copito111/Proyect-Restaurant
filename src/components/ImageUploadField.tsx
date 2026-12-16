import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  Images,
  Link2,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ACCEPTED_IMAGE_ATTR,
  getImageSourceLabel,
  readAndOptimizeImageFile,
  validateImageUrl,
} from '../utils/imageUpload';

export interface ImagePresetOption {
  readonly label: string;
  readonly path: string;
}

interface ImageUploadFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (nextImage: string) => void;
  readonly presets?: readonly ImagePresetOption[];
  readonly aspect?: 'dish' | 'avatar';
  readonly allowClear?: boolean;
  readonly helperText?: string;
  readonly testIdPrefix?: string;
}

type UploadMode = 'file' | 'url' | 'gallery';

export function ImageUploadField({
  label,
  value,
  onChange,
  presets = [],
  aspect = 'dish',
  allowClear = false,
  helperText = 'JPG, PNG, WebP o AVIF (máx. 5 MB). Se optimiza automáticamente.',
  testIdPrefix = 'image-upload',
}: ImageUploadFieldProps) {
  const [mode, setMode] = useState<UploadMode>('file');
  const [urlDraft, setUrlDraft] = useState(
    value && !value.startsWith('data:image/') ? value : '',
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const processSelectedFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setStatusNote(null);
    setIsProcessing(true);

    const maxDim = aspect === 'avatar' ? 400 : 960;
    const result = await readAndOptimizeImageFile(file, maxDim);
    setIsProcessing(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    onChange(result.dataUrl);
    setStatusNote(`Cargada correctamente (${result.sizeLabel})`);
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    void processSelectedFile(file);
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    void processSelectedFile(file);
  };

  const handleApplyUrl = () => {
    setError(null);
    setStatusNote(null);
    const validationError = validateImageUrl(urlDraft);
    if (validationError) {
      setError(validationError);
      return;
    }
    onChange(urlDraft.trim());
    setStatusNote('Imagen cargada desde URL');
  };

  const isAvatar = aspect === 'avatar';

  return (
    <div className="rounded-2xl border border-[#1B2620]/12 bg-[#FAF8F3] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#141A16]">{label}</span>

        {/* Source Mode Switcher */}
        <div className="inline-flex rounded-xl bg-[#EFE9DC] p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            data-testid={`${testIdPrefix}-tab-file`}
            onClick={() => {
              setMode('file');
              setError(null);
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
              mode === 'file'
                ? 'bg-[#141A16] text-[#FAF8F3]'
                : 'text-[#4A554D] hover:text-[#141A16]'
            }`}
          >
            <Upload className="h-3 w-3" />
            Subir
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-tab-url`}
            onClick={() => {
              setMode('url');
              setError(null);
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
              mode === 'url'
                ? 'bg-[#141A16] text-[#FAF8F3]'
                : 'text-[#4A554D] hover:text-[#141A16]'
            }`}
          >
            <Link2 className="h-3 w-3" />
            URL
          </button>
          {presets.length > 0 && (
            <button
              type="button"
              data-testid={`${testIdPrefix}-tab-gallery`}
              onClick={() => {
                setMode('gallery');
                setError(null);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                mode === 'gallery'
                  ? 'bg-[#141A16] text-[#FAF8F3]'
                  : 'text-[#4A554D] hover:text-[#141A16]'
              }`}
            >
              <Images className="h-3 w-3" />
              Galería ({presets.length})
            </button>
          )}
        </div>
      </div>

      {/* Preview + Upload Controls */}
      <div className="mt-3 grid gap-3 sm:grid-cols-[128px_1fr]">
        {/* Live Preview */}
        <div className="flex flex-col items-center justify-center gap-1.5">
          <div
            className={`relative overflow-hidden border border-[#1B2620]/15 bg-[#EFE9DC] shadow-xs ${
              isAvatar ? 'h-24 w-24 rounded-full' : 'aspect-[4/3] w-full rounded-xl'
            }`}
          >
            {value ? (
              <img
                src={value}
                alt="Vista previa de imagen seleccionada"
                data-testid={`${testIdPrefix}-preview`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center text-[#7D877F]">
                <ImageIcon className="h-6 w-6" />
                <span className="mt-1 text-[10px]">Sin foto</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-center">
            <span className="text-[10px] font-medium text-[#5C665E]">
              {getImageSourceLabel(value)}
            </span>
            {allowClear && value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setStatusNote(null);
                }}
                aria-label="Quitar imagen"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Source Area */}
        <div className="min-w-0">
          {mode === 'file' && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-4 text-center transition-colors ${
                isDragging
                  ? 'border-[#C97A16] bg-[#C97A16]/10'
                  : 'border-[#1B2620]/20 bg-white hover:border-[#C97A16]/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_ATTR}
                onChange={handleFileInputChange}
                aria-label={`Subir archivo para ${label}`}
                data-testid={`${testIdPrefix}-file-input`}
                className="sr-only"
              />

              {isProcessing ? (
                <div className="flex items-center gap-2 py-2 text-xs font-semibold text-[#141A16]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#C97A16]" />
                  Optimizando imagen...
                </div>
              ) : (
                <>
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2ECE0] text-[#C97A16]">
                    <Upload className="h-4 w-4" />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[#141A16]">
                    Arrastra tu foto aquí o{' '}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[#A55F0A] underline decoration-[#C97A16]/60 underline-offset-2 hover:text-[#141A16] cursor-pointer"
                    >
                      explora tu equipo
                    </button>
                  </p>
                  <p className="mt-1 text-[11px] text-[#6A746C]">{helperText}</p>
                </>
              )}
            </div>
          )}

          {mode === 'url' && (
            <div className="space-y-2 rounded-xl border border-[#1B2620]/12 bg-white p-3">
              <label
                htmlFor={`${testIdPrefix}-url-input`}
                className="block text-[11px] font-semibold text-[#3C473F]"
              >
                Enlace directo de la imagen
              </label>
              <div className="flex gap-2">
                <input
                  id={`${testIdPrefix}-url-input`}
                  data-testid={`${testIdPrefix}-url-input`}
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://ejemplo.com/mi-plato.jpg"
                  className="min-w-0 flex-1 rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                />
                <button
                  type="button"
                  data-testid={`${testIdPrefix}-apply-url`}
                  onClick={handleApplyUrl}
                  className="shrink-0 rounded-xl bg-[#141A16] px-3.5 py-2 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                >
                  Cargar
                </button>
              </div>
              <p className="text-[11px] text-[#6A746C]">
                Acepta rutas locales (`/dishes/...`) o enlaces `https://`.
              </p>
            </div>
          )}

          {mode === 'gallery' && presets.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-xl border border-[#1B2620]/12 bg-white p-2">
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {presets.map((preset) => {
                  const selected = value === preset.path;
                  return (
                    <button
                      key={preset.path}
                      type="button"
                      onClick={() => {
                        onChange(preset.path);
                        setError(null);
                        setStatusNote(`Seleccionado: ${preset.label}`);
                      }}
                      title={preset.label}
                      className={`group relative overflow-hidden rounded-lg border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#C97A16] ring-2 ring-[#C97A16]/40'
                          : 'border-[#1B2620]/10 hover:border-[#C97A16]/60'
                      }`}
                    >
                      <img
                        src={preset.path}
                        alt={preset.label}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      {selected && (
                        <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C97A16] text-[#141A16] shadow-xs">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              data-testid={`${testIdPrefix}-error`}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#B42318]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          )}

          {!error && statusNote && (
            <p
              data-testid={`${testIdPrefix}-status`}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#2F6B4F]"
            >
              <Check className="h-3.5 w-3.5 shrink-0" />
              {statusNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
