import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { FileCard } from '../components/FileCard';
import { FileCardSkeleton, StatCardSkeleton } from '../components/Skeleton';
import { useDashboardStats } from '../hooks/useFiles';
import { formatBytes, formatShortDate } from '../utils/format';

const statMeta = [
  { key: 'all', label: 'Total Files' },
  { key: 'photo', label: 'Total Photos' },
  { key: 'video', label: 'Total Videos' },
  { key: 'document', label: 'Total Documents' }
];

export function DashboardPage() {
  const queries = useDashboardStats();
  const isLoading = queries.some((query) => query.isLoading);
  const hasError = queries.some((query) => query.isError);

  const stats = useMemo(
    () => ({
      all: queries[0]?.data?.total || 0,
      photo: queries[1]?.data?.total || 0,
      video: queries[2]?.data?.total || 0,
      document: queries[3]?.data?.total || 0,
      recent: queries[4]?.data?.items || []
    }),
    [queries]
  );

  if (hasError) {
    return <div className="rounded-3xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-100">Failed to load dashboard data.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, index) => <StatCardSkeleton key={index} />)
          : statMeta.map((stat) => (
              <div key={stat.key} className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-glow">
                <p className="text-sm text-slate-400">{stat.label}</p>
                <p className="mt-3 text-3xl font-semibold text-white">{stats[stat.key]}</p>
              </div>
            ))}
      </div>

      <section className="space-y-4 rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-glow">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white">Recent Uploads</h3>
            <p className="text-sm text-slate-400">Last 10 files added to Telegram storage.</p>
          </div>
          <Link to="/gallery" className="text-sm font-medium text-blue-300 hover:text-blue-200">
            Open gallery
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-flow-col auto-cols-[minmax(16rem,1fr)] gap-4 overflow-x-auto pb-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <FileCardSkeleton key={index} />
            ))}
          </div>
        ) : stats.recent.length === 0 ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center text-slate-400">No recent uploads yet.</div>
        ) : (
          <div className="grid grid-flow-col auto-cols-[minmax(18rem,18rem)] gap-4 overflow-x-auto pb-2">
            {stats.recent.map((file) => (
              <div key={file._id} className="min-w-0">
                <FileCard file={file} compact />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
