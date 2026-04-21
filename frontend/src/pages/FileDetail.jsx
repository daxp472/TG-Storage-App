import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Download, Trash2, ArrowLeft, Play, Star, BookOpen } from 'lucide-react';
import { useDeleteFile, useFileDetail } from '../hooks/useFiles';
import { toggleFavourite, getAlbums, moveFileToAlbum } from '../api/api';
import { formatBytes, formatDate } from '../utils/format';
import { VideoPlayer } from '../components/VideoPlayer';
import { Skeleton } from '../components/Skeleton';
import { useToast } from '../components/Toast';
import { useAuthContext } from '../context/AuthContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export function FileDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { groupId } = useAuthContext();
  const queryClient = useQueryClient();
  const query = useFileDetail(id);
  const deleteMutation = useDeleteFile();
  const [showConfirm, setShowConfirm] = useState(false);
  const [showAlbumMenu, setShowAlbumMenu] = useState(false);
  const [albumsLoading, setAlbumsLoading] = useState(false);
  const [albums, setAlbums] = useState([]);

  const file = query.data?.file;
  const downloadUrl = query.data?.downloadUrl;

  const favoriteMutation = useMutation({
    mutationFn: toggleFavourite,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['file', id] });
      pushToast({ title: 'Success', description: file?.is_favourite ? 'Removed from favorites' : 'Added to favorites' });
    },
    onError: () => {
      pushToast({ title: 'Error', description: 'Could not update favorite status', variant: 'error' });
    }
  });

  const moveToAlbumMutation = useMutation({
    mutationFn: ({ albumId, newAlbumId }) => moveFileToAlbum(albumId, id, newAlbumId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['file', id] });
      queryClient.invalidateQueries({ queryKey: ['albums'] });
      setShowAlbumMenu(false);
      pushToast({ title: 'Success', description: 'File moved to album' });
    },
    onError: () => {
      pushToast({ title: 'Error', description: 'Could not move file to album', variant: 'error' });
    }
  });

  const handleFavoriteClick = () => {
    favoriteMutation.mutate(id);
  };

  const handleAlbumClick = async () => {
    if (!showAlbumMenu) {
      setAlbumsLoading(true);
      try {
        const response = await getAlbums({ group_id: groupId });
        setAlbums(response.albums || []);
      } catch (error) {
        pushToast({ title: 'Error', description: 'Could not load albums', variant: 'error' });
      }
      setAlbumsLoading(false);
    }
    setShowAlbumMenu(!showAlbumMenu);
  };

  const handleMoveToAlbum = (albumId) => {
    moveToAlbumMutation.mutate({ albumId, newAlbumId: albumId });
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(id);
      pushToast({ title: 'Deleted', description: 'Metadata removed from MongoDB.' });
      navigate('/gallery', { replace: true });
    } catch (error) {
      pushToast({ title: 'Delete failed', description: 'Could not delete the file.', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/gallery')}
        className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-950/70 px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
      >
        <ArrowLeft size={16} /> Back to gallery
      </button>

      {query.isLoading ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Skeleton className="aspect-[4/3] w-full rounded-3xl" />
          <Skeleton className="h-[28rem] w-full rounded-3xl" />
        </div>
      ) : query.isError || !file ? (
        <div className="rounded-3xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-100">File not found.</div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-4 shadow-glow">
            {file.type === 'photo' && downloadUrl ? (
              <img src={downloadUrl} alt={file.original_name} className="max-h-[70vh] w-full rounded-2xl object-contain" />
            ) : file.type === 'video' && downloadUrl ? (
              <VideoPlayer src={downloadUrl} className="max-h-[70vh]" />
            ) : downloadUrl ? (
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-300">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-slate-800 bg-slate-950 text-blue-300">
                  <Play size={30} />
                </div>
                <p className="mt-4 text-sm">This file can be downloaded below.</p>
              </div>
            ) : null}
          </div>

          <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Metadata</p>
              <h3 className="mt-2 text-2xl font-semibold text-white">{file.original_name}</h3>
              <p className="mt-1 text-sm text-slate-400">Uploaded {formatDate(file.created_at)}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <Meta label="Type" value={file.type} />
              <Meta label="Size" value={formatBytes(file.size)} />
              <Meta label="Tags" value={file.tags?.length ? file.tags.join(', ') : 'None'} className="col-span-2" />
              <Meta label="Description" value={file.description || 'No description'} className="col-span-2" />
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.open(downloadUrl, '_blank', 'noopener,noreferrer')}
                className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-500"
              >
                <Download size={16} /> Download
              </button>

              <button
                type="button"
                onClick={handleFavoriteClick}
                disabled={favoriteMutation.isPending}
                className="inline-flex items-center gap-2 rounded-2xl border border-yellow-600/50 bg-yellow-500/10 px-4 py-3 text-sm font-medium text-yellow-100 transition hover:bg-yellow-500/20 disabled:opacity-50"
                title={file?.is_favourite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star size={16} fill={file?.is_favourite ? 'currentColor' : 'none'} />
                {file?.is_favourite ? 'Favorited' : 'Favorite'}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={handleAlbumClick}
                  disabled={moveToAlbumMutation.isPending || albumsLoading}
                  className="inline-flex items-center gap-2 rounded-2xl border border-blue-600/50 bg-blue-500/10 px-4 py-3 text-sm font-medium text-blue-100 transition hover:bg-blue-500/20 disabled:opacity-50"
                  title="Add to album"
                >
                  <BookOpen size={16} />
                  Album
                </button>

                {showAlbumMenu && (
                  <div className="absolute left-0 top-full z-50 mt-2 w-48 rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl">
                    {albumsLoading ? (
                      <div className="p-3 text-center text-xs text-slate-400">Loading albums...</div>
                    ) : albums.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-400">No albums yet</div>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-1 p-2">
                        {albums.map((album) => (
                          <button
                            key={album._id}
                            type="button"
                            onClick={() => handleMoveToAlbum(album._id)}
                            className={`w-full text-left rounded-xl px-3 py-2 text-xs transition ${
                              file?.album_id === album._id
                                ? 'bg-blue-600/30 text-blue-300'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            📁 {album.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                className="inline-flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20"
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirm ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-2xl">
            <h4 className="text-lg font-semibold text-white">Delete this file?</h4>
            <p className="mt-2 text-sm text-slate-400">This only removes the MongoDB metadata record. The Telegram file itself stays in the channel.</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setShowConfirm(false)} className="rounded-2xl border border-slate-800 px-4 py-2 text-sm text-slate-300">
                Cancel
              </button>
              <button type="button" onClick={handleDelete} className="rounded-2xl bg-rose-600 px-4 py-2 text-sm font-medium text-white">
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Meta({ label, value, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-800 bg-slate-900/80 p-4 ${className}`}>
      <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm text-white">{value}</p>
    </div>
  );
}
