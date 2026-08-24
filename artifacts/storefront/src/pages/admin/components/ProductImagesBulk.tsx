import { useState, useRef } from 'react';
import { Button, Input } from '@/components/ui';
import { Image as ImageIcon, UploadCloud, X, MoveLeft, MoveRight, RotateCw, AlertCircle } from 'lucide-react';
import { ImageInput } from '@workspace/api-client-react';
import { customFetch } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';

interface ProductImagesBulkProps {
  images: ImageInput[];
  onChange: (images: ImageInput[]) => void;
}

type UploadItem = {
  name: string;
  file: File;
  status: 'uploading' | 'complete' | 'failed';
  error?: string;
};

export function ProductImagesBulk({ images, onChange }: ProductImagesBulkProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{current: number, total: number} | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadItems, setUploadItems] = useState<UploadItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateUploadItem = (file: File, updates: Partial<UploadItem>) => {
    setUploadItems((current) => current.map((item) => item.file === file ? { ...item, ...updates } : item));
  };

  const uploadFiles = async (fileArray: File[]) => {
    if (!fileArray.length) return;
    
    setUploading(true);
    setError(null);
    setProgress({ current: 0, total: fileArray.length });
    setUploadItems((current) => [
      ...current.filter((item) => !fileArray.includes(item.file)),
      ...fileArray.map((file) => ({ name: file.name, file, status: 'uploading' as const })),
    ]);
    let nextImages = [...images];

    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i];
      try {
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
          throw new Error(`${file.name} is not a supported image type.`);
        }
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`${file.name} is larger than 10 MB.`);
        }
        
        const request = await customFetch<{ uploadURL: string; objectPath: string }>('/api/storage/product-images/request-url', {
          method: 'POST',
          body: JSON.stringify({ name: file.name, contentType: file.type, size: file.size }),
        });
        
        const { uploadURL, objectPath } = request;
        const uploadRes = await fetch(uploadURL, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
        
        if (!uploadRes.ok) {
          const body = await uploadRes.json().catch(() => null) as { error?: string } | null;
          throw new Error(body?.error || `Could not upload ${file.name}.`);
        }
        
        const finalize = await customFetch<{ publicUrl: string }>('/api/storage/product-images/finalize', {
          method: 'POST',
          body: JSON.stringify({ objectPath }),
        });
        
        nextImages = [...nextImages, {
          url: finalize.publicUrl, 
          altText: file.name.replace(/\.[^/.]+$/, ''),
          displayOrder: nextImages.length,
        }];
        onChange(nextImages.map((img, index) => ({ ...img, displayOrder: index })));
        updateUploadItem(file, { status: 'complete' });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Image upload failed.';
        updateUploadItem(file, { status: 'failed', error: message });
        setError('One or more images need attention. Retry the failed files below.');
      } finally {
        setProgress({ current: i + 1, total: fileArray.length });
      }
    }
    setUploading(false);
    setProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFiles = (files: FileList | null) => {
    if (files?.length) void uploadFiles(Array.from(files));
  };

  const retryFile = (file: File) => {
    void uploadFiles([file]);
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    onChange(newImages.map((img, idx) => ({ ...img, displayOrder: idx })));
  };

  const setPrimary = (index: number) => {
    if (index === 0) return;
    const newImages = [...images];
    const [target] = newImages.splice(index, 1);
    newImages.unshift(target);
    onChange(newImages.map((img, idx) => ({ ...img, displayOrder: idx })));
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const destination = index + direction;
    if (destination < 0 || destination >= images.length) return;
    const reordered = [...images];
    [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
    onChange(reordered.map((image, position) => ({ ...image, displayOrder: position })));
  };

  const updateAlt = (index: number, altText: string) => {
    const newImages = [...images];
    newImages[index] = { ...newImages[index], altText };
    onChange(newImages);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-muted-foreground" />
            Media Assets
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Drag & drop or upload JPEGs, PNGs, WebP. First image is the primary thumbnail.
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-destructive/10 border-l-4 border-destructive p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive font-medium">{error}</p>
        </div>
      )}

      <div 
        className={cn(
          "border-2 border-dashed p-8 transition-colors text-center relative",
          uploading ? "border-primary bg-primary/5 pointer-events-none" : "border-muted-foreground/30 hover:border-primary/50 hover:bg-card bg-background"
        )}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!uploading && e.dataTransfer.files?.length) {
             handleFiles(e.dataTransfer.files);
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        
        {uploading && progress ? (
          <div className="flex flex-col items-center justify-center space-y-3">
            <UploadCloud className="w-10 h-10 text-primary animate-pulse" />
            <div className="font-mono text-sm font-semibold">
              UPLOADING {progress.current} / {progress.total}
            </div>
            <div className="w-64 h-2 bg-muted overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300" 
                style={{ width: `${(progress.current / progress.total) * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-3">
            <UploadCloud className="w-10 h-10 text-muted-foreground" />
            <p className="font-medium text-sm">Drop images here to upload</p>
            <p className="text-xs text-muted-foreground">or</p>
            <Button type="button" variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
              Browse Files
            </Button>
          </div>
        )}
      </div>

      {uploadItems.some((item) => item.status === 'failed') && (
        <div className="space-y-2 border bg-destructive/5 p-3">
          <p className="font-mono text-xs uppercase text-muted-foreground">Upload recovery</p>
          {uploadItems.filter((item) => item.status === 'failed').map((item) => (
            <div key={`${item.name}-${item.file.lastModified}`} className="flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{item.name}</p>
                <p className="text-xs text-destructive">{item.error}</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => retryFile(item.file)} disabled={uploading} className="shrink-0 font-mono text-xs uppercase">
                <RotateCw className="w-3 h-3 mr-1" /> Retry
              </Button>
            </div>
          ))}
        </div>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          {images.map((img, i) => (
            <div key={img.url} className={cn(
              "group relative border bg-card overflow-hidden",
              i === 0 ? "ring-2 ring-primary border-primary" : "border-border"
            )}>
              <div className="aspect-square relative bg-muted">
                <img src={img.url} alt={img.altText || ''} className="w-full h-full object-cover" />
                
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                  {i !== 0 && (
                    <Button type="button" variant="secondary" size="sm" className="h-8 w-28 text-xs font-mono" onClick={() => setPrimary(i)}>
                      Make Primary
                    </Button>
                  )}
                  <div className="flex gap-1">
                    <Button type="button" variant="secondary" size="icon" className="h-8 w-8" disabled={i === 0} onClick={() => moveImage(i, -1)} title="Move earlier">
                      <MoveLeft className="w-3 h-3" />
                    </Button>
                    <Button type="button" variant="secondary" size="icon" className="h-8 w-8" disabled={i === images.length - 1} onClick={() => moveImage(i, 1)} title="Move later">
                      <MoveRight className="w-3 h-3" />
                    </Button>
                  </div>
                  <Button type="button" variant="destructive" size="sm" className="h-8 w-28 text-xs font-mono" onClick={() => removeImage(i)}>
                    <X className="w-3 h-3 mr-1" /> Delete
                  </Button>
                </div>
                
                {i === 0 && (
                  <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-[10px] font-mono font-bold px-2 py-1 uppercase">
                    Primary
                  </div>
                )}
              </div>
              <div className="p-2 border-t bg-card">
                <Input 
                  value={img.altText || ''} 
                  onChange={(e) => updateAlt(i, e.target.value)}
                  placeholder="Alt text"
                  className="h-7 text-xs font-mono bg-background border-none shadow-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
