import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getAlbums, createAlbum } from '../api/api';
import { useToast } from '../components/Toast';
import { useAuth } from '../hooks/useAuth';
import { getAdminGroups } from '../api/api';

export function AlbumsPage() {
  const { pushToast } = useToast();
  const { isAdmin, groupId } = useAuth();
  const [albums, setAlbums] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [newAlbumDesc, setNewAlbumDesc] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const groupsQuery = useQuery({
    queryKey: ['admin-groups', 'albums'],
    queryFn: getAdminGroups,
    enabled: isAdmin,
    staleTime: 30 * 1000
  });

  const activeGroupId = isAdmin ? selectedGroupId || '' : groupId || '';

  const groups = groupsQuery.data || [];

  useEffect(() => {
    if (isAdmin && !selectedGroupId && groups.length > 0) {
      setSelectedGroupId(groups[0]._id);
    }
  }, [isAdmin, groups, selectedGroupId]);

  useEffect(() => {
    loadAlbums();
  }, [activeGroupId]);

  const loadAlbums = async () => {
    try {
      setIsLoading(true);
      const response = await getAlbums({ limit: 50, group_id: activeGroupId || undefined });
      setAlbums(response.albums || []);
    } catch (error) {
      pushToast({
        title: 'Error',
        description: 'Failed to load albums',
        variant: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    if (!newAlbumName.trim()) return;

    if (!activeGroupId) {
      pushToast({
        title: 'Select a group first',
        description: 'Albums are created inside a group.',
        variant: 'error'
      });
      return;
    }

    setIsCreating(true);
    try {
      const newAlbum = await createAlbum({
        name: newAlbumName,
        description: newAlbumDesc,
        group_id: activeGroupId
      });
      setAlbums([newAlbum, ...albums]);
      setNewAlbumName('');
      setNewAlbumDesc('');
      setShowCreateForm(false);
      pushToast({
        title: 'Success',
        description: 'Album created'
      });
    } catch (error) {
      pushToast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to create album',
        variant: 'error'
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-glow">
        <div className="flex flex-col justify-between sm:flex-row sm:items-center">
          <div>
            <h3 className="text-2xl font-semibold text-white">📁 Albums</h3>
            <p className="mt-1 text-sm text-slate-400">Organize your files into collections.</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 sm:mt-0 sm:items-center">
            {isAdmin ? (
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="rounded-full border border-slate-800 bg-slate-900/80 px-4 py-2 text-sm text-white outline-none transition focus:border-blue-500/50"
              >
                <option value="">Select group</option>
                {groups.map((group) => (
                  <option key={group._id} value={group._id}>
                    {group.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="rounded-full border border-slate-800 bg-slate-900/60 px-4 py-2 text-sm text-slate-300">
                {groupId ? 'Your group albums' : 'No group assigned'}
              </div>
            )}
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
            >
              + New Album
            </button>
          </div>
        </div>

        {/* Create Album Form */}
        {showCreateForm && (
          <form onSubmit={handleCreateAlbum} className="mt-6 space-y-4 border-t border-slate-700 pt-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Album Name</label>
              <input
                type="text"
                value={newAlbumName}
                onChange={(e) => setNewAlbumName(e.target.value)}
                placeholder="e.g., Vacation 2024"
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-2 text-white outline-none transition focus:border-blue-500/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Description (optional)</label>
              <textarea
                value={newAlbumDesc}
                onChange={(e) => setNewAlbumDesc(e.target.value)}
                placeholder="Add notes about this album..."
                rows="2"
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-2 text-white outline-none transition focus:border-blue-500/50"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isCreating || !newAlbumName.trim()}
                className="flex-1 rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                {isCreating ? 'Creating...' : 'Create'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="flex-1 rounded-full border border-slate-800 bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Albums Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 rounded-3xl border border-slate-800 bg-slate-950/70 animate-pulse" />
          ))}
        </div>
      ) : albums.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-10 text-center text-slate-400">
          <p className="text-lg">No albums yet</p>
          <p className="mt-2 text-sm">Create an album to start organizing your files.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((album) => (
            <Link
              key={album._id}
              to={`/gallery?album_id=${album._id}`}
              className="group relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/70 transition hover:border-blue-500/40"
            >
              {/* Cover Image */}
              <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-slate-800 to-slate-900">
                <div className="flex h-full items-center justify-center text-4xl opacity-50">📁</div>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
              </div>

              {/* Album Info */}
              <div className="p-4">
                <h3 className="text-lg font-semibold text-white truncate">{album.name}</h3>
                <p className="mt-1 text-sm text-slate-400 line-clamp-2">{album.description}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-700 pt-3 text-xs text-slate-500">
                  <span>{album.file_count || 0} files</span>
                  <span>by {album.created_by?.name}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
