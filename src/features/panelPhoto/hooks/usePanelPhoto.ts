import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { pickPhoto } from '@/shared/lib/photo/pickPhoto';

import type { PanelReading } from '../domain/panelReading';
import { useAccessCodeRepository } from '../services/accessCodeRepository';
import { usePanelReader } from '../services/panelReader';

export const accessCodeKeys = {
  current: ['panelPhotoAccessCode'] as const,
};

export function useAccessCode() {
  const repository = useAccessCodeRepository();
  return useQuery({ queryKey: accessCodeKeys.current, queryFn: () => repository.get() });
}

export function useSaveAccessCode() {
  const repository = useAccessCodeRepository();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => repository.save(code.trim()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accessCodeKeys.current }),
  });
}

/** Takes or picks a photo and reads it; resolves null when the user cancels. */
export function useReadPanelPhoto() {
  const reader = usePanelReader();
  return useMutation({
    mutationFn: async (accessCode: string): Promise<PanelReading | null> => {
      const photo = await pickPhoto();
      return photo ? reader.read(photo, accessCode) : null;
    },
  });
}
