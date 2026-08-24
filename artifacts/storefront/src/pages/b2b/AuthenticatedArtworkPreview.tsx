import { useEffect, useState } from 'react';
import { FileImage } from 'lucide-react';
import { customFetch } from '@workspace/api-client-react';

type AuthenticatedArtworkPreviewProps = {
  url: string;
  name: string;
  fileType: string;
  imageClassName?: string;
  fallbackClassName?: string;
};

export function AuthenticatedArtworkPreview({
  url,
  name,
  fileType,
  imageClassName,
  fallbackClassName,
}: AuthenticatedArtworkPreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const isImage = fileType.startsWith('image/');

  useEffect(() => {
    if (!isImage) {
      setPreviewUrl(null);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;
    const controller = new AbortController();

    setPreviewUrl(null);
    void customFetch<Blob>(url, { responseType: 'blob', signal: controller.signal })
      .then((file) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(file);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setPreviewUrl(null);
      });

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isImage, url]);

  if (!isImage || !previewUrl) {
    return <FileImage className={fallbackClassName ?? 'w-10 h-10 text-zinc-300'} />;
  }

  return <img src={previewUrl} alt={name} className={imageClassName} />;
}