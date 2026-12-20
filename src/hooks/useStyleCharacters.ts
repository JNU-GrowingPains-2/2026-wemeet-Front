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

// 서버에 보낸 요청. jobId 는 서버 character_jobs 의 id(완성되면 같은 id 의 캐릭터가 생긴다).
interface SentJob {
  jobId: string | null;
  // 요청 전에 이미 있던 이 방법의 캐릭터들. character_jobs 를 내려 주지 않는 예전 서버에서 새 캐릭터를 알아본다.
  knownIds: Set<string>;
}

type StepResult = Pick<StyleStep, "status" | "message" | "characterId" | "imageUrl">;

// 보낸 요청이 끝났는지 서버 상태로 판단한다. 아직 그리는 중이면 null.
function judge(child: Child, mode: StyleCharacterMode, sent: SentJob): StepResult | null {
  if (sent.jobId && child.characterJobs) {
    const job = child.characterJobs.find((j) => j.id === sent.jobId);
    // 요청 전에 시작된 조회가 늦게 오면 아직 작업이 안 보일 수 있다. 다음 조회를 기다린다.
    if (!job) return null;
    if (job.status === "ready") {
      const made = child.characters.find((c) => c.id === job.id);
      return { status: "done", message: null, characterId: job.id, imageUrl: made?.imageUrl ?? null };
    }
    if (job.status === "failed") {
      return { status: "failed", message: job.errorMessage ?? FAILED_STYLE_MESSAGE, characterId: null, imageUrl: null };
    }
    return null;
  }
  const made = child.characters.find((c) => c.mode === mode && !sent.knownIds.has(c.id));
  if (made) return { status: "done", message: null, characterId: made.id, imageUrl: made.imageUrl };
  if (isCharacterDrawing(child)) return null;
  const message = child.characterStatus === "failed" ? child.characterErrorMessage : null;
  return { status: "failed", message: message ?? FAILED_STYLE_MESSAGE, characterId: null, imageUrl: null };
}

// 사진 한 장으로 세 방법(vlm·facestyle·flux)의 캐릭터를 만든다.
// 서버는 세 방법을 함께 그리므로(방법마다 하나씩) 세 요청을 한 번에 보내고, 가장 느린 방법 하나만큼 기다린다.
// 얼굴 사진은 서버가 한 번 쓰면 지우므로 방법마다 사진을 따로 올린다. 상태는 GET /me 의 characterJobs 로 3초마다 본다.
// 서버가 다른 캐릭터(생김새 등)를 그리는 중이라 409 CHARACTER_IN_PROGRESS 면 그 방법만 5초 뒤 다시 보낸다.
export function useStyleCharacters(child: Child) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [steps, setSteps] = useState<Record<StyleCharacterMode, StyleStep> | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const childRef = useRef(child);
  useEffect(() => {
    childRef.current = child;
  }, [child]);
  // 방법마다 서버에 보낸 요청
  const sentRef = useRef<Partial<Record<StyleCharacterMode, SentJob>>>({});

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

  // 만드는 중에 창을 닫으려 하면 한 번 묻는다. 아직 못 보낸 방법은 이 화면에서 보내기 때문이다.
  useEffect(() => {
    if (!busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  // 그리고 있는 방법들의 결과를 확인한다.
  useEffect(() => {
    if (!steps) return;
    for (const mode of STYLE_MODES) {
      const sent = sentRef.current[mode];
      if (!sent || steps[mode].status !== "drawing") continue;
      const result = judge(child, mode, sent);
      if (!result) continue;
      delete sentRef.current[mode];
      update(mode, result);
    }
  }, [child, steps, update]);

  const send = useCallback(
    async (mode: StyleCharacterMode, photo: File) => {
      const knownIds = new Set(childRef.current.characters.filter((c) => c.mode === mode).map((c) => c.id));
      update(mode, { status: "sending", message: null, startedAt: Date.now() });
      try {
        const { photoId } = await api.uploadPhoto(photo);
        // 요청 전에 시작된 /me 조회가 늦게 도착해 새 상태를 덮어쓰지 않게 멈춘다.
        await queryClient.cancelQueries({ queryKey: queryKeys.me });
        const updated = await api.createCharacter(childRef.current.id, { mode, facePhotoId: photoId, faceConsent: true });
        // 응답에서 이 방법의 최근 요청이 방금 넣은 작업이다.
        const job = updated.characterJobs?.find((j) => j.mode === mode);
        sentRef.current[mode] = { jobId: job?.id ?? null, knownIds };
        // 함께 보낸 다른 방법의 응답이 먼저 와 있을 수 있어, 늦게 온 응답이 새 상태를 덮지 않게 작업 목록은 합친다.
        queryClient.setQueryData<MeResult>(queryKeys.me, (me) =>
          me ? { ...me, children: me.children.map((c) => (c.id === updated.id ? mergeChild(c, updated) : c)) } : me,
        );
        update(mode, { status: "drawing" });
      } catch (error) {
        if (isApiError(error, "CHARACTER_IN_PROGRESS")) {
          update(mode, { status: "waiting", startedAt: null, retryAt: Date.now() + IN_PROGRESS_RETRY_MS });
        } else {
          update(mode, { status: "failed", message: errorMessage(error) });
        }
      }
    },
    [queryClient, update],
  );

  // 차례가 된 방법을 모두 한꺼번에 보낸다.
  useEffect(() => {
    if (!steps || !file) return;
    const ready = STYLE_MODES.filter((mode) => steps[mode].status === "waiting" && steps[mode].retryAt <= now);
    if (!ready.length) return;
    const timer = window.setTimeout(() => ready.forEach((mode) => void send(mode, file)), 0);
    return () => window.clearTimeout(timer);
  }, [steps, file, now, send]);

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
    sentRef.current = {};
    setFile(null);
    setSteps(null);
  }, []);

  return { phase, steps, now, start, retry, retryFailed, reset };
}

export type StyleCharacters = ReturnType<typeof useStyleCharacters>;

// 같은 아이의 두 응답을 합친다. 작업은 id 마다 더 새로 받은 쪽(incoming)을 쓰고, 한쪽에만 있는 것도 남긴다.
function mergeChild(current: Child, incoming: Child): Child {
  if (!current.characterJobs || !incoming.characterJobs) return incoming;
  const byMode = new Map(current.characterJobs.map((job) => [job.mode, job]));
  for (const job of incoming.characterJobs) {
    const old = byMode.get(job.mode);
    if (!old || old.createdAt <= job.createdAt) byMode.set(job.mode, job);
  }
  const characterJobs = [...byMode.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const drawing = characterJobs.some((job) => job.status === "queued" || job.status === "processing");
  return { ...incoming, characterJobs, characterStatus: drawing ? "processing" : incoming.characterStatus };
}
