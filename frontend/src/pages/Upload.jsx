import { useEffect, useMemo, useState } from 'react';
import { FileText, Image as ImageIcon, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { UploadZone } from '../components/UploadZone';
import { useToast } from '../components/Toast';
import { formatBytes } from '../utils/format';
import { useUpload } from '../hooks/useUpload';
import { createAlbum, getAdminGroups, getAlbums } from '../api/api';
import { useAuth } from '../hooks/useAuth';

function detectType(file) {
  if (file?.type?.startsWith('video/')) {
    return 'video';
  }
  if (file?.type?.startsWith('image/')) {
    return 'photo';
  }
  return 'document';
}

export function UploadPage() {
  const { user, isAdmin, groupId } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [selectedAlbumId, setSelectedAlbumId] = useState('');
  const [newAlbumName, setNewAlbumName] = useState('');
  const [newAlbumDescription, setNewAlbumDescription] = useState('');
  const [showNewAlbumForm, setShowNewAlbumForm] = useState(false);
  const { pushToast } = useToast();
  const upload = useUpload();

  const fileType = useMemo(() => detectType(selectedFile), [selectedFile]);

  const groupsQuery = useQuery({
    queryKey: ['admin-groups', 'upload'],
    queryFn: getAdminGroups,
    enabled: isAdmin,
    staleTime: 30 * 1000
  });

  const activeGroupId = isAdmin ? selectedGroupId || '' : groupId || '';

  const albumsQuery = useQuery({
    queryKey: ['albums', 'upload', activeGroupId],
    queryFn: () => getAlbums({ limit: 50, group_id: activeGroupId || undefined }),
    enabled: Boolean(activeGroupId),
    staleTime: 30 * 1000
  });

  useEffect(() => {
    if (isAdmin && !selectedGroupId && groupsQuery.data?.length) {
      setSelectedGroupId(groupsQuery.data[0]._id);
    }
  }, [isAdmin, groupsQuery.data, selectedGroupId]);

  useEffect(() => {
    setSelectedAlbumId('');
  }, [activeGroupId]);

  const handleCreateAlbum = async () => {
    if (!newAlbumName.trim()) {
      pushToast({ title: 'Album name required', description: 'Enter a title before creating an album.', variant: 'error' });
      return;
    }

    if (!activeGroupId) {
      pushToast({ title: 'Select a group first', description: 'Albums are created inside a group.', variant: 'error' });
      return;
    }

    try {
      const created = await createAlbum({
        name: newAlbumName.trim(),
        description: newAlbumDescription.trim(),
        group_id: activeGroupId
      });

      setNewAlbumName('');
      setNewAlbumDescription('');
      setShowNewAlbumForm(false);
      setSelectedAlbumId(created._id);
      pushToast({ title: 'Album created', description: 'You can now select it for uploads.' });
    } catch (error) {
      pushToast({
        title: 'Album creation failed',
        description: error.response?.data?.message || 'Please try again.',
        variant: 'error'
      });
    }
  };

  const handleDrop = (acceptedFiles) => {
    const file = acceptedFiles?.[0];
    if (!file) {
      return;
    }

    setSelectedFile(file);
    setDescription('');
    setTags('');

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl('');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      pushToast({ title: 'Pick a file first', description: 'Choose a media file before uploading.', variant: 'error' });
      return;
    }

    if (!activeGroupId) {
      pushToast({ title: 'Group missing', description: 'Select a group before uploading.', variant: 'error' });
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    if (description.trim()) {
      formData.append('description', description.trim());
    }
    if (tags.trim()) {
      formData.append('tags', tags.trim());
    }
    formData.append('type', fileType);
    formData.append('original_name', selectedFile.name);
    formData.append('group_id', activeGroupId);
    if (selectedAlbumId) {
      formData.append('album_id', selectedAlbumId);
    }

    try {
      await upload.startUpload(formData);
      pushToast({ title: 'Uploaded!', description: 'File saved in Telegram and metadata stored in MongoDB.' });
      setDescription('');
      setTags('');
    } catch (error) {
      pushToast({
        title: 'Upload failed',
        description: error.response?.data?.message || error.message || 'Try again.',
        variant: 'error'
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-glow">
        <h3 className="text-xl font-semibold text-white">Upload</h3>
        <p className="mt-1 text-sm text-slate-400">Send files to the Telegram storage channel and keep only metadata here.</p>
      </div>

      <UploadZone
        onDrop={handleDrop}
        fileName={selectedFile?.name}
        fileSize={selectedFile ? formatBytes(selectedFile.size) : ''}
        previewUrl={previewUrl}
        fileType={fileType}
      />

      {selectedFile ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 lg:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-300">Description</label>
            <textarea
              rows="4"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
              placeholder="Optional description"
            />

            <label className="mb-2 mt-4 block text-sm font-medium text-slate-300">Tags</label>
            <input
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
              placeholder="comma,separated,tags"
            />

            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-white">Album</p>
                  <p className="mt-1 text-xs text-slate-500">Pick an existing album or create a new one for this upload.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewAlbumForm((prev) => !prev)}
                  className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:text-white"
                >
                  {showNewAlbumForm ? 'Hide new album' : 'Create album'}
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
                <select
                  value={selectedAlbumId}
                  onChange={(event) => setSelectedAlbumId(event.target.value)}
                  className="w-full rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-white outline-none transition focus:border-blue-500/50"
                >
                  <option value="">No album</option>
                  {(albumsQuery.data?.albums || []).map((album) => (
                    <option key={album._id} value={album._id}>
                      {album.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-xs text-slate-500">
                  {albumsQuery.isLoading ? 'Loading albums...' : `${albumsQuery.data?.albums?.length || 0} available`}
                </div>
              </div>

              {showNewAlbumForm ? (
                <div className="mt-4 space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                  <input
                    value={newAlbumName}
                    onChange={(event) => setNewAlbumName(event.target.value)}
                    className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition focus:border-blue-500/50"
                    placeholder="New album name"
                  />
                  <textarea
                    rows="2"
                    value={newAlbumDescription}
                    onChange={(event) => setNewAlbumDescription(event.target.value)}
                    className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition focus:border-blue-500/50"
                    placeholder="Optional description"
                  />
                  <button
                    type="button"
                    onClick={handleCreateAlbum}
                    className="rounded-full bg-amber-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-amber-400"
                  >
                    Create album
                  </button>
                </div>
              ) : null}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleUpload}
                disabled={upload.isPending}
                className="rounded-2xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {upload.isPending ? 'Uploading...' : 'Upload file'}
              </button>
              {upload.progress > 0 ? (
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex justify-between text-xs text-slate-400">
                    <span>Upload progress</span>
                    <span>{upload.progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${upload.progress}%` }} />
                  </div>
                </div>
              ) : null}
            </div>

            {upload.isSuccess ? (
              <div className="mt-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                Uploaded!{' '}
                <Link className="font-semibold underline" to={`/file/${upload.data?.file?._id}`}>
                  View file
                </Link>
              </div>
            ) : null}

            {upload.isError ? (
              <div className="mt-5 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-100">
                Upload failed. Please try again.
                <button
                  type="button"
                  onClick={handleUpload}
                  className="ml-3 rounded-full border border-rose-300/30 px-3 py-1 text-xs font-medium text-white"
                >
                  Retry
                </button>
              </div>
            ) : null}
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5">
            <h4 className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">Selected file</h4>
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3 text-blue-300">
                {fileType === 'photo' ? <ImageIcon size={18} /> : fileType === 'video' ? <Video size={18} /> : <FileText size={18} />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{selectedFile.name}</p>
                <p className="mt-1 text-sm text-slate-400">{formatBytes(selectedFile.size)}</p>
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-300">
              <p className="font-medium text-white">Upload target</p>
              <p className="mt-2 text-slate-400">{isAdmin ? 'Admin selected group will receive this upload.' : 'Your assigned group will receive this upload.'}</p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
