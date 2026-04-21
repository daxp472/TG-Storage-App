import { Play, FileText, Film, Image as ImageIcon, Star, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getFileById, toggleFavourite, getAlbums, moveFileToAlbum } from '../api/api';
import { formatBytes, formatShortDate } from '../utils/format';
import { Skeleton } from './Skeleton';
import { useToast } from './Toast';
import { useAuthContext } from '../context/AuthContext';
import { useState } from 'react';

export function FileCard({ file, compact = false, onRefresh }) {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { groupId } = useAuthContext();
  const queryClient = useQueryClient();
  const [showAlbumMenu, setShowAlbumMenu] = useState(false);
  const [albumsLoading, setAlbumsLoading] = useState(false);
  const [albums, setAlbums] = useState([]);

  const detailQuery = useQuery({
    queryKey: ['file-download', file._id],
    queryFn: () => getFileById(file._id),
    staleTime: 60 * 60 * 1000
  });

  const favoriteMutation = useMutation({
    mutationFn: toggleFavourite,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['file-download', file._id] });
      pushToast({ title: 'Success', description: file.is_favourite ? 'Removed from favorites' : 'Added to favorites' });
    },
    onError: () => {
      pushToast({ title: 'Error', description: 'Could not update favorite status', variant: 'error' });
    }
  });

  const moveToAlbumMutation = useMutation({
    mutationFn: ({ albumId, newAlbumId }) => moveFileToAlbum(albumId, file._id, newAlbumId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['albums'] });
      setShowAlbumMenu(false);
      pushToast({ title: 'Success', description: 'File moved to album' });
    },
    onError: () => {
      pushToast({ title: 'Error', description: 'Could not move file to album', variant: 'error' });
    }
  });

  const handleFavoriteClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    favoriteMutation.mutate(file._id);
  };

  const handleAlbumClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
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

  const downloadUrl = detailQuery.data?.downloadUrl;
  const isVideo = file.type === 'video';
  const isPhoto = file.type === 'photo';

  return (
    <button
      type="button"
      onClick={() => navigate(`/file/${file._id}`)}
      className="group overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/70 text-left shadow-glow transition hover:-translate-y-1 hover:border-blue-500/40"
    >
      <div className={`relative overflow-hidden ${compact ? 'aspect-[4/3]' : 'aspect-[4/3]'}`}>
        {detailQuery.isLoading ? (
          <Skeleton className="h-full w-full rounded-none" />
        ) : isPhoto && downloadUrl ? (
          <img src={downloadUrl} alt={file.original_name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : isVideo && downloadUrl ? (
          <div className="relative h-full w-full bg-slate-900">
            <video src={downloadUrl} className="h-full w-full object-cover" muted playsInline preload="metadata" />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <div className="rounded-full border border-white/20 bg-black/40 p-3 text-white backdrop-blur">
                <Play size={22} fill="currentColor" />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-900 text-slate-400">
            {file.type === 'document' ? <FileText size={48} /> : isVideo ? <Film size={48} /> : <ImageIcon size={48} />}
          </div>
        )}

        <div className="absolute left-3 top-3 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-200 backdrop-blur">
          {file.type}
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="space-y-1">
          <h3 className="truncate text-sm font-semibold text-white">{file.original_name}</h3>
          <p className="text-xs text-slate-500">{formatShortDate(file.created_at)}</p>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
          <span className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 capitalize">{file.type}</span>
          <span>{formatBytes(file.size)}</span>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={handleFavoriteClick}
            disabled={favoriteMutation.isPending}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-yellow-400 disabled:opacity-50"
            title={file.is_favourite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star size={14} fill={file.is_favourite ? 'currentColor' : 'none'} />
            Favorite
          </button>

          <div className="relative flex-1">
            <button
              type="button"
              onClick={handleAlbumClick}
              disabled={moveToAlbumMutation.isPending || albumsLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-blue-400 disabled:opacity-50"
              title="Add to album"
            >
              <BookOpen size={14} />
              Album
            </button>

            {showAlbumMenu && (
              <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl">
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
                          file.album_id === album._id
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
        </div>
      </div>
    </button>
  );
}
