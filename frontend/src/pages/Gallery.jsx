import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { bulkDownloadFiles, getAdminGroups } from '../api/api';
import { FileCard } from '../components/FileCard';
import { FileCardSkeleton } from '../components/Skeleton';
import { useToast } from '../components/Toast';
import { useFiles } from '../hooks/useFiles';
import { useAuth } from '../hooks/useAuth';

const typeFilters = [
  { label: 'All', value: 'all' },
  { label: '📷 Photos', value: 'photo' },
  { label: '🎥 Videos', value: 'video' },
  { label: '📄 Documents', value: 'document' }
];

const sortOptions = [
  { label: 'Newest', value: 'newest' },
  { label: 'Oldest', value: 'oldest' },
  { label: 'Largest', value: 'largest' }
];

export function GalleryPage() {
  const { isAdmin } = useAuth();
  const { pushToast } = useToast();
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState(new Set());

  const groupsQuery = useQuery({
    queryKey: ['admin-groups', 'gallery-tabs'],
    queryFn: getAdminGroups,
    enabled: isAdmin,
    staleTime: 30 * 1000
  });

  const groupTabs = useMemo(() => {
    if (!isAdmin) {
      return [{ label: 'All Files', value: null }];
    }

    return [
      { label: 'All Files', value: null },
      ...(groupsQuery.data || []).map((group) => ({ label: group.name, value: group._id }))
    ];
  }, [isAdmin, groupsQuery.data]);

  const queryParams = {
    type: typeFilter === 'all' ? undefined : typeFilter,
    sort: sortBy,
    groupId: selectedGroup || undefined,
    limit: 24
  };

  const query = useFiles(queryParams);
  const files = useMemo(() => query.data?.pages.flatMap((page) => page.items) || [], [query.data]);

  useEffect(() => {
    setSelectedFiles(new Set());
  }, [typeFilter, sortBy, selectedGroup]);

  const handleToggleFileSelection = (fileId) => {
    setSelectedFiles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(fileId)) {
        newSet.delete(fileId);
      } else {
        newSet.add(fileId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedFiles.size === files.length) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(new Set(files.map((file) => file._id)));
    }
  };

  const handleBulkDownload = async () => {
    if (selectedFiles.size === 0) {
      return;
    }

    try {
      const blob = await bulkDownloadFiles(Array.from(selectedFiles));
      const downloadUrl = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      anchor.download = `telegram-storage-${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(downloadUrl);
      pushToast({ title: 'Download started', description: 'ZIP archive is being prepared.' });
    } catch (error) {
      pushToast({
        title: 'Download failed',
        description: error.response?.data?.message || 'Could not create ZIP archive.',
        variant: 'error'
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-glow">
        <div className="flex flex-col justify-between sm:flex-row sm:items-center">
          <div>
            <h3 className="text-xl font-semibold text-white">Gallery</h3>
            <p className="mt-1 text-sm text-slate-400">Browse your private media archive.</p>
          </div>
          <div className="mt-4 flex gap-2 sm:mt-0">
            {selectionMode && (
              <button
                type="button"
                onClick={() => {
                  setSelectionMode(false);
                  setSelectedFiles(new Set());
                }}
                className="rounded-full border border-slate-800 bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
              >
                Cancel
              </button>
            )}
            <Link
              to="/upload"
              className="rounded-full border border-slate-800 bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-blue-500/40 hover:text-white"
            >
              ⬆️ Upload
            </Link>
          </div>
        </div>

        {/* Group Tabs - Admin only */}
        {isAdmin && (
          <div className="mt-4 flex gap-2 border-t border-slate-700 pt-4">
            {groupTabs.map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => setSelectedGroup(tab.value)}
                className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                  selectedGroup === tab.value
                    ? 'border-blue-500/40 bg-blue-500/15 text-white'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Type Filters */}
        <div className="mt-4 flex flex-wrap gap-2">
          {typeFilters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setTypeFilter(item.value)}
              className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                typeFilter === item.value
                  ? 'border-blue-500/40 bg-blue-500/15 text-white'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Sort and Selection Controls */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            <label className="text-sm text-slate-400">Sort:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1 text-sm text-slate-300 outline-none transition focus:border-blue-500/50"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectionMode(!selectionMode)}
              className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1 text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {selectionMode ? '✓ Selection Mode' : '☐ Select'}
            </button>
          )}
        </div>
      </div>

      {/* Selection Mode Bar */}
      {selectionMode && files.length > 0 && (
        <div className="sticky bottom-4 rounded-3xl border border-blue-500/40 bg-blue-500/10 p-4 backdrop-blur">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={selectedFiles.size === files.length}
                onChange={handleSelectAll}
                className="h-5 w-5 cursor-pointer rounded border-slate-600 accent-blue-500"
              />
              <span className="text-sm text-white">
                {selectedFiles.size} of {files.length} selected
              </span>
            </div>
            {selectedFiles.size > 0 && (
              <button
                type="button"
                onClick={handleBulkDownload}
                className="rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
              >
                ⬇️ Download ZIP ({selectedFiles.size})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Files Grid */}
      {query.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <FileCardSkeleton key={index} />
          ))}
        </div>
      ) : query.isError ? (
        <div className="rounded-3xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-100">
          Failed to load gallery. Please try again.
        </div>
      ) : files.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-10 text-center text-slate-400">
          No files found. Try uploading some media or adjusting your filters.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {files.map((file) => (
              <div
                key={file._id}
                className={`relative transition ${
                  selectionMode ? 'ring-2 ring-offset-2 ring-offset-slate-950' : ''
                } ${
                  selectedFiles.has(file._id)
                    ? 'ring-blue-500 rounded-3xl'
                    : 'ring-transparent'
                }`}
              >
                {selectionMode && (
                  <button
                    type="button"
                    onClick={() => handleToggleFileSelection(file._id)}
                    className="absolute left-2 top-2 z-10 h-6 w-6 rounded-full border-2 border-white bg-slate-950 transition hover:bg-slate-900"
                  >
                    {selectedFiles.has(file._id) && <span className="text-white text-sm">✓</span>}
                  </button>
                )}
                <FileCard file={file} isSelected={selectedFiles.has(file._id)} />
              </div>
            ))}
          </div>

          {query.hasNextPage && (
            <div className="flex justify-center pt-6">
              <button
                type="button"
                onClick={() => query.fetchNextPage()}
                disabled={query.isFetchingNextPage}
                className="rounded-full border border-slate-800 bg-slate-950/80 px-5 py-3 text-sm font-medium text-white transition hover:border-blue-500/40 disabled:opacity-60"
              >
                {query.isFetchingNextPage ? 'Loading more...' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
