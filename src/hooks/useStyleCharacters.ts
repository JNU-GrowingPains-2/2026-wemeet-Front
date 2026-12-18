import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage, isApiError, type MeResult } from "../api";
import { STYLE_MODES, isCharacterDrawing } from "../components/Character/characterModes";
import type { Child, StyleCharacterMode } from "../types";
import { queryKeys } from "./queryKeys";

export type StyleStepStatus = "waiting" | "sending" | "drawing" | "done" | "failed";

export interface StyleStep {
  status: StyleStepStatus;
  // failed 일 때 보여 줄 안내
  message: string | null;
  // done 일 때 완성된 캐릭터
  characterId: string | null;
  imageUrl: string | null;
  // 이 방법을 서버로 보낸 시각(ms). 기다린 시간을 보여 준다.
  startedAt: number | null;
  // 서버가 다른 캐릭터를 그리는 중이라 미룬 경우, 이 시각 뒤에 다시 보낸다(ms)
  retryAt: number;
}

export type StylePhase = "photo" | "making" | "pick";

export const FAILED_STYLE_MESSAGE = "이 방법으로는 그리지 못했어요. 다시 시도해 주세요.";
// 서버가 사진과 상관없이 실패했을 때 남기는 문구. 이 밖의 문구는 사진 거절로 본다.
const GENERIC_SERVER_FAILURES = [
  "캐릭터를 그리지 못했어요. 다시 만들어 주세요.",
  "얼굴 사진을 읽을 수 없어요. 다른 사진으로 다시 만들어 주세요.",
];
const POLL_MS = 3_000;
const IN_PROGRESS_RETRY_MS = 5_000;

const freshStep = (): StyleStep => ({
  status: "waiting",
  message: null,
  characterId: null,
  imageUrl: null,
  startedAt: null,
  retryAt: 0,
});

const isActive = (step: StyleStep) => step.status === "waiting" || step.status === "sending" || step.status === "drawing";

// 사진 한 장으로 세 방법(vlm·facestyle·flux)의 캐릭터를 만든다.
// 서버는 한 아이에 캐릭터를 하나씩만 그리고(그리는 중이면 409 CHARACTER_IN_PROGRESS), 얼굴 사진은 한 번 쓰면 지운다.
// 그래서 방법마다 사진을 새로 올리고, 앞의 캐릭터가 끝나면 다음 방법을 보낸다. 상태는 GET /me 로 3초마다 본다.
// 이 화면을 떠나면 아직 보내지 않은 방법은 보내지 않는다.
export function useStyleCharacters(child: Child) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [steps, setSteps] = useState<Record<StyleCharacterMode, StyleStep> | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const childRef = useRef(child);
  useEffect(() => {
    childRef.current = child;
  }, [child]);
  const sendingRef = useRef(false);
  // 지금 서버가 그리고 있는 방법. prevId 와 다른 캐릭터가 생기면 완성, 그리는 중을 한 번 본 뒤 failed 면 실패다.
  const sentRef = useRef<{ mode: StyleCharacterMode; prevId: string | null; seenProgress: boolean } | null>(null);

  const busy = steps !== null && STYLE_MODES.some((mode) => isActive(steps[mode]));
  const phase: StylePhase = steps === null ? "photo" : busy ? "making" : "pick";

  useQuery({
    queryKey: queryKeys.me,
    queryFn: api.getMe,
    refetchInterval: busy ? POLL_MS : false,
  });

  const update = useCallback((mode: StyleCharacterMode, patch: Partial<StyleStep>) => {
    setSteps((current) => (current ? { ...current, [mode]: { ...current[mode], ...patch } } : current));
  }, []);

  // 기다린 시간 표시와 미뤄 둔 요청을 위해 1초마다 시계를 돌린다.
  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [busy]);

  // 만드는 중에 창을 닫으려 하면 한 번 묻는다. 남은 방법은 이 화면에서 보내기 때문이다.
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  // 서버가 그리고 있는 방법의 결과를 확인한다.
  useEffect(() => {
    const sent = sentRef.current;
    if (!sent || steps?.[sent.mode].status !== "drawing") return;
    if (isCharacterDrawing(child)) {
      sent.seenProgress = true;
      return;
    }
    const made = child.characters.find((c) => c.mode === sent.mode);
    if (made && made.id !== sent.prevId) {
      sentRef.current = null;
      update(sent.mode, { status: "done", characterId: made.id, imageUrl: made.imageUrl });
    } else if (sent.seenProgress) {
      sentRef.current = null;
      const serverMessage = child.characterStatus === "failed" ? child.characterErrorMessage : null;
      const message = serverMessage ?? FAILED_STYLE_MESSAGE;
      // 사진 거절(얼굴 없음·흐림 등)이면 남은 방법도 같은 사진으로는 안 되므로 보내지 않는다(하루 한도를 아낀다).
      const photoRejected = !!serverMessage && !GENERIC_SERVER_FAILURES.includes(serverMessage);
      setSteps((current) => {
        if (!current) return current;
        const next = { ...current, [sent.mode]: { ...current[sent.mode], status: "failed" as const, message } };
        if (photoRejected) {
          for (const mode of STYLE_MODES) {
            if (next[mode].status === "waiting") next[mode] = { ...next[mode], status: "failed", message };
          }
        }
        return next;
      });
    }
  }, [child, steps, update]);

  const send = useCallback(
    async (mode: StyleCharacterMode, photo: File) => {
      sendingRef.current = true;
      const prevId = childRef.current.characters.find((c) => c.mode === mode)?.id ?? null;
      update(mode, { status: "sending", message: null, startedAt: Date.now() });
      try {
        const { photoId } = await api.uploadPhoto(photo);
        // 요청 전에 시작된 /me 조회가 늦게 도착해 새 상태를 덮어쓰지 않게 멈춘다.
        await queryClient.cancelQueries({ queryKey: queryKeys.me });
        const updated = await api.createCharacter(childRef.current.id, { mode, facePhotoId: photoId, faceConsent: true });
        sentRef.current = { mode, prevId, seenProgress: isCharacterDrawing(updated) };
        queryClient.setQueryData<MeResult>(queryKeys.me, (me) =>
          me ? { ...me, children: me.children.map((c) => (c.id === updated.id ? updated : c)) } : me,
        );
        update(mode, { status: "drawing" });
      } catch (error) {
        if (isApiError(error, "CHARACTER_IN_PROGRESS")) {
          update(mode, { status: "waiting", retryAt: Date.now() + IN_PROGRESS_RETRY_MS });
        } else {
          update(mode, { status: "failed", message: errorMessage(error) });
        }
      } finally {
        sendingRef.current = false;
      }
    },
    [queryClient, update],
  );

  // 서버가 비어 있으면 차례가 된 다음 방법을 보낸다.
  useEffect(() => {
    if (!steps || !file || sendingRef.current || sentRef.current || isCharacterDrawing(child)) return;
    const next = STYLE_MODES.find((mode) => steps[mode].status === "waiting" && steps[mode].retryAt <= now);
    if (!next) return;
    const timer = window.setTimeout(() => void send(next, file), 0);
    return () => window.clearTimeout(timer);
  }, [steps, file, child, now, send]);

  const start = useCallback((photo: File) => {
    setFile(photo);
    setNow(Date.now());
    setSteps({ vlm: freshStep(), facestyle: freshStep(), flux: freshStep() });
  }, []);

  const retry = useCallback((mode: StyleCharacterMode) => update(mode, freshStep()), [update]);

  // 실패한 방법만 같은 사진으로 다시 보낸다.
  const retryFailed = useCallback(() => {
    setSteps((current) =>
      current
        ? (Object.fromEntries(
            STYLE_MODES.map((mode) => [mode, current[mode].status === "failed" ? freshStep() : current[mode]]),
          ) as Record<StyleCharacterMode, StyleStep>)
        : current,
    );
  }, []);

  const reset = useCallback(() => {
    sentRef.current = null;
    setFile(null);
    setSteps(null);
  }, []);

  return { phase, steps, now, start, retry, retryFailed, reset };
}

export type StyleCharacters = ReturnType<typeof useStyleCharacters>;
