import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type CharacterInput, type ChildInput, type Credentials, type MeResult, type PasswordChangeInput, type SignupInput } from "../api";
import { useAuth } from "../auth/authContext";
import type { Child } from "../types";
import { queryKeys } from "./queryKeys";

export function useLogin() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: async (input: Credentials) => signIn(await api.login(input)),
  });
}

export function useSignup() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: async (input: SignupInput) => signIn(await api.signup(input)),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: PasswordChangeInput) => api.changePassword(input),
  });
}

export function useCreateChild() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ChildInput) => api.createChild(input),
    onSuccess: (child) =>
      queryClient.setQueryData<MeResult>(queryKeys.me, (me) =>
        me ? { ...me, children: [child] } : me,
      ),
  });
}

function useReplaceChild() {
  const queryClient = useQueryClient();
  return (child: Child) =>
    queryClient.setQueryData<MeResult>(queryKeys.me, (me) =>
      me ? { ...me, children: me.children.map((c) => (c.id === child.id ? child : c)) } : me,
    );
}

export function useSelectCharacter(childId: string) {
  const replaceChild = useReplaceChild();
  return useMutation({
    mutationFn: (characterId: string) => api.selectCharacter(childId, characterId),
    onSuccess: replaceChild,
  });
}

export function useDeleteCharacter(childId: string) {
  const replaceChild = useReplaceChild();
  return useMutation({
    mutationFn: (characterId: string) => api.deleteCharacter(childId, characterId),
    onSuccess: replaceChild,
  });
}

export function useCreateCharacter(childId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input?: CharacterInput) => api.createCharacter(childId, input),
    onSuccess: (child) =>
      queryClient.setQueryData<MeResult>(queryKeys.me, (me) =>
        me ? { ...me, children: me.children.map((c) => (c.id === child.id ? child : c)) } : me,
      ),
  });
}

export function useUpdateChild(childId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ChildInput>) => api.updateChild(childId, input),
    onSuccess: (child) =>
      queryClient.setQueryData<MeResult>(queryKeys.me, (me) =>
        me ? { ...me, children: me.children.map((c) => (c.id === child.id ? child : c)) } : me,
      ),
  });
}

// 아이의 말 대답 녹음을 남길지. 거두면 서버가 남긴 녹음을 모두 지운다.
export function useVoiceConsent(childId: string) {
  const replaceChild = useReplaceChild();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (agree: boolean) => api.setVoiceConsent(childId, agree),
    onSuccess: (child) => {
      replaceChild(child);
      void queryClient.invalidateQueries({ queryKey: queryKeys.voices(childId) });
    },
  });
}

export function useVoices(childId: string, enabled: boolean) {
  return useQuery({ queryKey: queryKeys.voices(childId), queryFn: () => api.listVoices(childId), enabled });
}

export function useDeleteVoice(childId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (recordingId: string) => api.deleteVoice(childId, recordingId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.voices(childId) });
      // 그 녹음이 붙어 있던 동화도 다시 읽는다.
      void queryClient.invalidateQueries({ queryKey: ["storybook"] });
    },
  });
}

// 회원 탈퇴. 성공하면 이 기기에서도 로그아웃한다.
export function useDeleteAccount() {
  const { signOut } = useAuth();
  return useMutation({
    mutationFn: (password: string) => api.deleteAccount(password),
    onSuccess: () => signOut(),
  });
}
