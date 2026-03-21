import React, { useState, useCallback } from 'react';
import { UploadCloud, FileVideo } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface DropzoneProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

export function Dropzone({ onFileSelect, disabled }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('video/')) {
      onFileSelect(file);
    } else {
      alert('Please drop a valid video file.');
    }
  }, [disabled, onFileSelect]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  }, [disabled, onFileSelect]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "relative flex flex-col items-center justify-center w-full h-64 p-6 border-2 border-dashed rounded-2xl transition-colors",
        isDragging ? "border-emerald-500 bg-emerald-50/50" : "border-slate-300 bg-slate-50 hover:bg-slate-100",
        disabled && "opacity-50 cursor-not-allowed"
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept="video/*"
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        onChange={handleChange}
        disabled={disabled}
      />
      <div className="flex flex-col items-center justify-center space-y-4 text-center">
        <div className="p-4 bg-white rounded-full shadow-sm">
          {isDragging ? (
            <FileVideo className="w-8 h-8 text-emerald-500" />
          ) : (
            <UploadCloud className="w-8 h-8 text-slate-400" />
          )}
        </div>
        <div>
          <p className="text-lg font-medium text-slate-700">
            Click or drag a video to transcribe
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Audio will be extracted locally to save bandwidth
          </p>
        </div>
      </div>
    </motion.div>
  );
}
