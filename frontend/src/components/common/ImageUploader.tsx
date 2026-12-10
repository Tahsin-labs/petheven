'use client';

import { Upload, X } from 'lucide-react';
import { useRef } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

interface ImageUploaderProps {
  files: File[];
  onChange: (files: File[]) => void;
  maxFiles?: number;
  maxSizeMb?: number;
}

export function ImageUploader({
  files,
  onChange,
  maxFiles = 5,
  maxSizeMb = 5,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const valid: File[] = [];
    for (const file of selected) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast.error(`${file.name}: only jpg, png, webp allowed`);
        continue;
      }
      if (file.size > maxSizeMb * 1024 * 1024) {
        toast.error(`${file.name}: exceeds ${maxSizeMb} MB`);
        continue;
      }
      valid.push(file);
    }
    const merged = [...files, ...valid].slice(0, maxFiles);
    onChange(merged);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={maxFiles > 1}
        className="hidden"
        onChange={handleSelect}
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
        disabled={files.length >= maxFiles}
      >
        <Upload className="mr-2 h-4 w-4" />
        Upload Images ({files.length}/{maxFiles})
      </Button>
      {files.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {files.map((file, idx) => (
            <div
              key={`${file.name}-${idx}`}
              className="relative flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs"
            >
              <span className="max-w-[140px] truncate">{file.name}</span>
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => onChange(files.filter((_, i) => i !== idx))}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
