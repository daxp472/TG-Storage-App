import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSharedFile } from '../api/api';

export function SharedPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSharedFile = async () => {
      try {
        const response = await getSharedFile(token);
        setFile(response.file);
        setDownloadUrl(response.downloadUrl);
      } catch (err) {
        if (err.response?.status === 410) {
          setError('This sharing link has expired.');
        } else {
          setError('This link is invalid or no longer available.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchSharedFile();
  }, [token]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading shared file...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl border border-rose-500/20 bg-rose-500/10 p-8 text-center">
          <p className="text-lg font-semibold text-white">Unable to Access File</p>
          <p className="mt-2 text-sm text-slate-400">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="mt-6 rounded-full bg-blue-600 px-6 py-2 font-medium text-white transition hover:bg-blue-500"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  if (!file) {
    return null;
  }

  const isPhoto = file.type === 'photo';
  const isVideo = file.type === 'video';
  const expiresAt = new Date(file.share_expires_at);
  const hoursRemaining = Math.ceil((expiresAt - new Date()) / (1000 * 60 * 60));

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        {/* Header */}
        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow text-center">
          <p className="text-sm text-slate-400">Shared File</p>
          <h1 className="mt-2 text-2xl font-semibold text-white break-all">{file.original_name}</h1>
          {hoursRemaining > 0 && (
            <p className="mt-3 inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-200">
              Expires in {hoursRemaining}h
            </p>
          )}
        </div>

        {/* Preview */}
        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/70 p-6 overflow-hidden">
          {isPhoto && (
            <img
              src={downloadUrl}
              alt={file.original_name}
              className="w-full rounded-2xl"
            />
          )}
          {isVideo && (
            <video
              src={downloadUrl}
              controls
              className="w-full rounded-2xl bg-black"
              style={{ maxHeight: '500px' }}
            />
          )}
          {!isPhoto && !isVideo && (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-900 py-12 text-center">
              <div className="text-4xl mb-3">📄</div>
              <p className="text-slate-400">{file.original_name}</p>
              <p className="mt-1 text-sm text-slate-500">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          )}
        </div>

        {/* Info and Actions */}
        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">File Type</p>
              <p className="mt-1 font-medium text-white capitalize">{file.type}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Size</p>
              <p className="mt-1 font-medium text-white">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>

          {downloadUrl && (
            <a
              href={downloadUrl}
              download
              className="mt-6 flex w-full items-center justify-center rounded-full bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-500"
            >
              ⬇️ Download File
            </a>
          )}
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-slate-500">
          This is a temporary sharing link. Keep it private and do not share with others.
        </p>
      </div>
    </div>
  );
}
