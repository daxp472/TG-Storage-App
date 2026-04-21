import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAdminGroup,
  createAdminUser,
  deleteAdminUser,
  getAdminGroups,
  getAdminStats,
  getAdminUsers
} from '../api/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/Toast';
import { formatBytes, formatShortDate } from '../utils/format';

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-glow">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-white">{value}</p>
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <label className="block space-y-2">
      <span className="block text-sm font-medium text-slate-300">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export function AdminPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [memberForm, setMemberForm] = useState({ name: '', email: '', password: '', group_id: '' });
  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    telegram_channel_id: '',
    telegram_bot_token: '',
    cover_image_url: ''
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: getAdminUsers,
    staleTime: 30 * 1000
  });

  const groupsQuery = useQuery({
    queryKey: ['admin-groups'],
    queryFn: getAdminGroups,
    staleTime: 30 * 1000
  });

  const statsQuery = useQuery({
    queryKey: ['admin-stats'],
    queryFn: getAdminStats,
    staleTime: 30 * 1000
  });

  const createMemberMutation = useMutation({
    mutationFn: createAdminUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setMemberForm({ name: '', email: '', password: '', group_id: '' });
      pushToast({ title: 'Member created', description: 'New user was added successfully.' });
    },
    onError: (error) => {
      pushToast({
        title: 'Failed to create member',
        description: error.response?.data?.message || 'Please check the form and try again.',
        variant: 'error'
      });
    }
  });

  const createGroupMutation = useMutation({
    mutationFn: createAdminGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-groups'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setGroupForm({
        name: '',
        description: '',
        telegram_channel_id: '',
        telegram_bot_token: '',
        cover_image_url: ''
      });
      pushToast({ title: 'Group created', description: 'Friends/Family group added successfully.' });
    },
    onError: (error) => {
      pushToast({
        title: 'Failed to create group',
        description: error.response?.data?.message || 'Please check the form and try again.',
        variant: 'error'
      });
    }
  });

  const deactivateUserMutation = useMutation({
    mutationFn: deleteAdminUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      pushToast({ title: 'Member deactivated', description: 'User access has been disabled.' });
    },
    onError: (error) => {
      pushToast({
        title: 'Failed to deactivate',
        description: error.response?.data?.message || 'Please try again.',
        variant: 'error'
      });
    }
  });

  const groups = groupsQuery.data || [];
  const users = usersQuery.data || [];
  const stats = statsQuery.data || {};

  const totalStorage = useMemo(() => formatBytes(stats.total_storage || 0), [stats.total_storage]);

  const handleCreateMember = (event) => {
    event.preventDefault();
    createMemberMutation.mutate(memberForm);
  };

  const handleCreateGroup = (event) => {
    event.preventDefault();
    createGroupMutation.mutate(groupForm);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Administration</p>
            <h3 className="mt-2 text-2xl font-semibold text-white">Admin Dashboard</h3>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Manage members, create groups, and track storage usage across Friends and Family.
            </p>
          </div>
          <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 px-4 py-3 text-sm text-blue-100">
            Logged in as {user?.name || 'Admin'}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Files" value={stats.total_files ?? 0} />
        <StatCard label="Total Storage" value={totalStorage} />
        <StatCard label="Groups" value={groups.length} />
        <StatCard label="Members" value={users.length} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-lg font-semibold text-white">Create Member</h4>
              <p className="mt-1 text-sm text-slate-400">Add a login for Friends or Family.</p>
            </div>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleCreateMember}>
            <Field label="Name">
              <input
                value={memberForm.name}
                onChange={(event) => setMemberForm((prev) => ({ ...prev, name: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
                placeholder="e.g. Ali"
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={memberForm.email}
                onChange={(event) => setMemberForm((prev) => ({ ...prev, email: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
                placeholder="ali@example.com"
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                value={memberForm.password}
                onChange={(event) => setMemberForm((prev) => ({ ...prev, password: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
                placeholder="Set login password"
              />
            </Field>
            <Field label="Group">
              <select
                value={memberForm.group_id}
                onChange={(event) => setMemberForm((prev) => ({ ...prev, group_id: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition focus:border-blue-500/50"
              >
                <option value="">Select a group</option>
                {groups.map((group) => (
                  <option key={group._id} value={group._id}>
                    {group.name}
                  </option>
                ))}
              </select>
            </Field>
            <button
              type="submit"
              disabled={createMemberMutation.isPending}
              className="rounded-2xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {createMemberMutation.isPending ? 'Creating...' : 'Create Member'}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-lg font-semibold text-white">Create Group</h4>
              <p className="mt-1 text-sm text-slate-400">Add a Telegram channel-backed group.</p>
            </div>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleCreateGroup}>
            <Field label="Group Name" hint="Use short names like Friends or Family.">
              <input
                value={groupForm.name}
                onChange={(event) => setGroupForm((prev) => ({ ...prev, name: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
                placeholder="Friends"
              />
            </Field>
            <Field label="Description">
              <input
                value={groupForm.description}
                onChange={(event) => setGroupForm((prev) => ({ ...prev, description: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
                placeholder="Family circle, school group, etc."
              />
            </Field>
            <Field label="Telegram Channel ID">
              <input
                value={groupForm.telegram_channel_id}
                onChange={(event) => setGroupForm((prev) => ({ ...prev, telegram_channel_id: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
                placeholder="-1001234567890"
              />
            </Field>
            <Field label="Telegram Bot Token">
              <input
                value={groupForm.telegram_bot_token}
                onChange={(event) => setGroupForm((prev) => ({ ...prev, telegram_bot_token: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
                placeholder="123456:ABC-DEF..."
              />
            </Field>
            <Field label="Cover Image URL" hint="Optional, can be changed later.">
              <input
                value={groupForm.cover_image_url}
                onChange={(event) => setGroupForm((prev) => ({ ...prev, cover_image_url: event.target.value }))}
                className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500/50"
                placeholder="https://..."
              />
            </Field>
            <button
              type="submit"
              disabled={createGroupMutation.isPending}
              className="rounded-2xl bg-amber-500 px-5 py-3 font-medium text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {createGroupMutation.isPending ? 'Creating...' : 'Create Group'}
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="text-lg font-semibold text-white">Groups</h4>
            <p className="mt-1 text-sm text-slate-400">Storage and member count for each group.</p>
          </div>
        </div>

        {groupsQuery.isLoading ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-40 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/50" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center text-slate-400">
            No groups found. Create Friends and Family first.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => (
              <div key={group._id} className="rounded-3xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-white">{group.name}</p>
                    <p className="mt-1 text-sm text-slate-400">{group.description || 'No description'}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-right text-xs text-slate-400">
                    <p>{group.member_count || 0} members</p>
                    <p>{group.file_count || 0} files</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-4 text-sm text-slate-400">
                  <span>Channel: {group.telegram_channel_id}</span>
                  <span>{formatBytes(group.storage_used || 0)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-lg font-semibold text-white">Members</h4>
              <p className="mt-1 text-sm text-slate-400">Manage logins and group access.</p>
            </div>
          </div>

          {usersQuery.isLoading ? (
            <div className="mt-6 space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-14 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center text-slate-400">
              No users found.
            </div>
          ) : (
            <div className="mt-6 overflow-hidden rounded-3xl border border-slate-800">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-800 text-sm">
                  <thead className="bg-slate-900/70 text-slate-400">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">Name</th>
                      <th className="px-4 py-3 text-left font-medium">Email</th>
                      <th className="px-4 py-3 text-left font-medium">Group</th>
                      <th className="px-4 py-3 text-left font-medium">Files</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-950/50 text-slate-300">
                    {users.map((member) => (
                      <tr key={member._id}>
                        <td className="px-4 py-3 font-medium text-white">{member.name}</td>
                        <td className="px-4 py-3">{member.email}</td>
                        <td className="px-4 py-3">{member.group_id?.name || '—'}</td>
                        <td className="px-4 py-3">{member.file_count || 0}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${member.is_active ? 'bg-emerald-500/15 text-emerald-200' : 'bg-slate-700 text-slate-300'}`}>
                            {member.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {member.role === 'admin' ? (
                            <span className="text-xs text-slate-500">Protected</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => deactivateUserMutation.mutate(member._id)}
                              className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                            >
                              Deactivate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow">
            <h4 className="text-lg font-semibold text-white">Recent Activity</h4>
            <p className="mt-1 text-sm text-slate-400">Latest uploads across all groups.</p>

            <div className="mt-6 space-y-3">
              {(stats.recent_uploads || []).slice(0, 8).map((file) => (
                <div key={file._id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{file.original_name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {file.group_id?.name || 'Unknown group'} · {file.uploaded_by?.name || 'Unknown user'}
                      </p>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <p>{formatBytes(file.size || 0)}</p>
                      <p>{formatShortDate(file.created_at)}</p>
                    </div>
                  </div>
                </div>
              ))}
              {(!stats.recent_uploads || stats.recent_uploads.length === 0) && (
                <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center text-slate-400">
                  No recent uploads yet.
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-glow">
            <h4 className="text-lg font-semibold text-white">Tips</h4>
            <div className="mt-4 space-y-3 text-sm text-slate-400">
              <p>• Admin can create both users and groups.</p>
              <p>• Members stay limited to their assigned group.</p>
              <p>• Upload and album forms will now use the chosen group instead of breaking on admin accounts.</p>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
