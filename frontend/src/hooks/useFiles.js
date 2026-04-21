import { useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteFile, getFileById, getFiles } from '../api/api';

export function useFiles({ type, search, limit = 24, sort, groupId, albumId, favourite, uploaderId }) {
  return useInfiniteQuery({
    queryKey: [
      'files',
      {
        type: type || 'all',
        search: search || '',
        limit,
        sort: sort || 'newest',
        groupId: groupId || '',
        albumId: albumId || '',
        favourite: favourite || '',
        uploaderId: uploaderId || ''
      }
    ],
    queryFn: ({ pageParam = 1 }) =>
      getFiles({
        page: pageParam,
        limit,
        type: type || undefined,
        search: search || undefined,
        sort: sort || undefined,
        group_id: groupId || undefined,
        album_id: albumId || undefined,
        favourite: favourite || undefined,
        uploader_id: uploaderId || undefined
      }),
    getNextPageParam: (lastPage) => {
      if (lastPage.page >= lastPage.totalPages) {
        return undefined;
      }
      return lastPage.page + 1;
    },
    initialPageParam: 1,
    staleTime: 30 * 1000
  });
}

export function useFileDetail(id) {
  return useQuery({
    queryKey: ['file', id],
    queryFn: () => getFileById(id),
    enabled: Boolean(id),
    staleTime: 60 * 1000
  });
}

export function useDeleteFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteFile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['file'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });
}

export function useDashboardStats() {
  return useQueries({
    queries: [
      {
        queryKey: ['dashboard', 'all'],
        queryFn: () => getFiles({ page: 1, limit: 1 }),
        staleTime: 60 * 1000
      },
      {
        queryKey: ['dashboard', 'photo'],
        queryFn: () => getFiles({ page: 1, limit: 1, type: 'photo' }),
        staleTime: 60 * 1000
      },
      {
        queryKey: ['dashboard', 'video'],
        queryFn: () => getFiles({ page: 1, limit: 1, type: 'video' }),
        staleTime: 60 * 1000
      },
      {
        queryKey: ['dashboard', 'document'],
        queryFn: () => getFiles({ page: 1, limit: 1, type: 'document' }),
        staleTime: 60 * 1000
      },
      {
        queryKey: ['dashboard', 'recent'],
        queryFn: () => getFiles({ page: 1, limit: 10 }),
        staleTime: 60 * 1000
      }
    ]
  });
}
