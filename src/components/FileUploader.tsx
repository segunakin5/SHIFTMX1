import { useRef, useState, useCallback } from 'react';

interface Props {
  onFileSelected: (file: File) => void;
  accept?: string;
  label: string;
  description: string;
}

export default function FileUploader({ onFileSelected, accept = '.csv', label, description }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = useCallback((file: File) => {
    setFileName(file.name);
    onFileSelected(file);
  }, [onFileSelected]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`
        cursor-pointer border-2 border-dashed rounded-2xl p-10 text-center transition-all
        ${dragActive
          ? 'border-indigo-500 bg-indigo-50 scale-[1.01]'
          : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/50'}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
      />

      <div className="flex flex-col items-center gap-3">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl shadow-lg transition-colors
          ${fileName ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'}
        `}>
          <i className={`fa-solid ${fileName ? 'fa-check' : 'fa-cloud-arrow-up'}`}></i>
        </div>

        {fileName ? (
          <>
            <p className="text-sm font-black text-emerald-700 uppercase tracking-tight">{fileName}</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Click or drag to replace</p>
          </>
        ) : (
          <>
            <p className="text-sm font-black text-slate-700 uppercase tracking-tight">{label}</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{description}</p>
          </>
        )}
      </div>
    </div>
  );
}
