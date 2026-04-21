import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileCard } from '../components/FileCard';
import { FileCardSkeleton } from '../components/Skeleton';
import { useFiles } from '../hooks/useFiles';

export function FavouritesPage() {
  const [sortBy, setSortBy] = useState('newest');

  const query = useFiles({
    favourite: 'true',
    sort: sortBy,
    limit: 24
  });

  const files = useMemo(() => query.data?.pages.flatMap((page) => page.items) || [], [query.data]);

  const sortOptions = [
    { label: 'Newest', value: 'newest' },
    { label: 'Oldest', value: 'oldest' },
    { label: 'Largest', value: 'largest' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-glow">
        <div className="flex flex-col justify-between sm:flex-row sm:items-center">
          <div>
            <h3 className="text-2xl font-semibold text-white">⭐ Favourites</h3>
            <p className="mt-1 text-sm text-slate-400">Your favorite files from all albums.</p>
          </div>
          <div className="mt-4 sm:mt-0">
            <Link
              to="/gallery"
              className="rounded-full border border-slate-800 bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-blue-500/40 hover:text-white"
            >
              ← Back to Gallery
            </Link>
          </div>
        </div>

        {/* Sort Controls */}
        <div className="mt-4 flex items-center gap-3 border-t border-slate-700 pt-4">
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
      </div>

      {/* Files Grid */}
      {query.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <FileCardSkeleton key={index} />
          ))}
        </div>
      ) : query.isError ? (
        <div className="rounded-3xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-100">
          Failed to load favourites. Please try again.
        </div>
      ) : files.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-10 text-center text-slate-400">
          <p className="text-lg">No favourites yet</p>
          <p className="mt-2 text-sm">Star your favorite files to see them here.</p>
          <Link
            to="/gallery"
            className="mt-4 inline-block rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
          >
            Browse Gallery
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {files.map((file) => (
              <FileCard key={file._id} file={file} />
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
