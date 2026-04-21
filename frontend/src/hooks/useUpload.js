import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { uploadFile } from '../api/api';

export function useUpload() {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: ({ formData }) =>
      uploadFile(formData, (event) => {
        if (!event.total) {
          return;
        }
        const percent = Math.round((event.loaded * 100) / event.total);
        setProgress(percent);
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onSettled: () => {
      window.setTimeout(() => setProgress(0), 1200);
    }
  });

  const startUpload = async (formData) => {
    setProgress(0);
    return mutation.mutateAsync({ formData });
  };

  return {
    ...mutation,
    progress,
    startUpload
  };
}
