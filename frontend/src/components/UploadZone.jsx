import { useDropzone } from 'react-dropzone';
import { CloudUpload } from 'lucide-react';

export function UploadZone({ onDrop, fileName, fileSize, previewUrl, fileType }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false
  });

  return (
    <div
      {...getRootProps()}
      className={`cursor-pointer rounded-3xl border border-dashed px-6 py-10 transition ${
        isDragActive ? 'border-blue-400 bg-blue-500/10' : 'border-slate-700 bg-slate-950/50 hover:border-slate-500'
      }`}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 text-blue-300">
          <CloudUpload size={28} />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">Drop a file here</h3>
          <p className="mt-1 text-sm text-slate-400">or click to browse photos, videos, and documents</p>
        </div>

        {fileName ? (
          <div className="mt-4 w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-left">
            <p className="text-sm font-medium text-white">{fileName}</p>
            <p className="mt-1 text-sm text-slate-400">{fileSize}</p>
            {previewUrl ? (
              fileType === 'photo' ? (
                <img src={previewUrl} alt={fileName} className="mt-4 max-h-64 w-full rounded-xl object-cover" />
              ) : (
                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-300">Preview ready for upload</div>
              )
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
