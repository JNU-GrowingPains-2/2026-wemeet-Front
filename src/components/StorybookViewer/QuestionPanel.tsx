import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, LoaderCircle, MessageCircleQuestion, Mic, Square } from "lucide-react";
import { QUESTION_KIND_STYLE } from "../../constants/storybook";
import type { StorybookPage } from "../../types";

interface QuestionPanelProps {
  page: StorybookPage;
  // 소리 내어 읽어 주다가 이 쪽에서 멈춰 질문을 기다리는 중인지
  waiting: boolean;
  dark?: boolean;
  // 도토가 질문과 부모 한마디를 말풍선으로 건넬 때는 대답 칸만 남긴다.
  guided?: boolean;
  onNext: () => void;
  onSaveAnswer?: (pageNo: number, answer: string) => Promise<unknown>;
  // 아이가 말로 한 대답을 글로 받아쓴다. 없으면 마이크 단추를 보이지 않는다.
  onTranscribe?: (pageNo: number, audio: Blob) => Promise<string>;
}

// 녹음은 길어야 이만큼. 넘으면 저절로 멈추고 받아쓴다.
const RECORD_MAX_MS = 20_000;
const canRecord = () =>
  typeof window !== "undefined" && "MediaRecorder" in window && !!navigator.mediaDevices?.getUserMedia;
// 사파리는 mp4, 크롬·파이어폭스는 webm 으로 녹음한다. 서버가 받는 형식 가운데 되는 것을 고른다.
const recordType = () => ["audio/webm", "audio/mp4", "audio/ogg"].find((type) => MediaRecorder.isTypeSupported(type));

// 책 아래에 지금 쪽의 질문을 보여 주고, 아이의 대답을 적게 한다.
export default function QuestionPanel({ page, waiting, dark = false, guided = false, onNext, onSaveAnswer, onTranscribe }: QuestionPanelProps) {
  const saved = page.childAnswer ?? "";
  // 쪽이 바뀌면 key 로 새로 만들어지므로 초기값만 맞추면 된다.
  const [answer, setAnswer] = useState(saved);
  const [showTip, setShowTip] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  // 마이크: idle → recording → transcribing → idle
  const [mic, setMic] = useState<"idle" | "recording" | "transcribing">("idle");
  const [micError, setMicError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stopTimer = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  // 쪽을 넘기거나 화면을 떠나면 녹음을 버리고 마이크를 놓는다.
  useEffect(
    () => () => {
      window.clearTimeout(stopTimer.current);
      const active = recorder.current;
      recorder.current = null;
      if (active && active.state !== "inactive") {
        active.ondataavailable = null;
        active.onstop = null;
        active.stop();
      }
      active?.stream.getTracks().forEach((track) => track.stop());
    },
    [],
  );
  if (!page.question) return null;
  // 도토와 함께일 때 적을 곳도, 기다리는 중도 아니면 보여 줄 것이 없다.
  if (guided && !onSaveAnswer && !waiting) return null;

  const dirty = answer.trim() !== saved;
  const save = async () => {
    if (!onSaveAnswer || !dirty) return;
    setSaving(true);
    setError(false);
    try {
      await onSaveAnswer(page.pageNo, answer);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const stopRecording = () => {
    window.clearTimeout(stopTimer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
  };
  const startRecording = async () => {
    if (!onTranscribe || mic !== "idle") return;
    setMicError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMicError("마이크를 쓸 수 없어요. 브라우저에서 마이크를 허용하거나 글로 적어 주세요.");
      return;
    }
    const type = recordType();
    const active = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    active.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    active.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());
      recorder.current = null;
      // 형식에 붙은 코덱 표시는 떼고 보낸다.
      const audio = new Blob(chunks, { type: (active.mimeType || type || "audio/webm").split(";")[0] });
      if (!audio.size) {
        setMic("idle");
        return;
      }
      setMic("transcribing");
      try {
        const text = (await onTranscribe(page.pageNo, audio)).trim();
        if (text) setAnswer(text);
        else setMicError("말소리를 듣지 못했어요. 조금 더 크게 다시 말해 주세요.");
        input.current?.focus();
      } catch {
        setMicError("말을 알아듣지 못했어요. 다시 말하거나 글로 적어 주세요.");
      } finally {
        setMic("idle");
      }
    };
    recorder.current = active;
    active.start();
    setMic("recording");
    stopTimer.current = window.setTimeout(stopRecording, RECORD_MAX_MS);
  };
  const showMic = !!onTranscribe && canRecord();

  return (
    <section
      aria-live="polite"
      className={[
        "mx-auto mt-4 w-full max-w-xl rounded-xl transition-shadow",
        guided ? "p-2.5" : "p-4",
        dark ? "bg-white/10 text-white" : "bg-white ring-1 ring-hairline",
        waiting ? (dark ? "ring-2 ring-sand" : "ring-2 ring-sand shadow-lift") : "",
      ].join(" ")}
    >
      {!guided && (
        <>
      <div className="flex items-center gap-2 text-xs font-semibold">
        <MessageCircleQuestion size={16} className={dark ? "text-sand" : "text-sand-ink"} aria-hidden />
        <span className={dark ? "text-white/70" : "text-brown/55"}>{page.pageNo}장면에서 함께 이야기해요</span>
        {page.questionKind && (
          <span className={`ml-auto rounded-full px-2.5 py-0.5 ${QUESTION_KIND_STYLE[page.questionKind] ?? "bg-paper text-brown"}`}>
            {page.questionKind}
          </span>
        )}
      </div>
      <p className={`mt-2 font-book text-lg leading-snug ${dark ? "text-white" : "text-brown"}`}>{page.question}</p>
      {page.questionTip && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setShowTip((v) => !v)}
            aria-expanded={showTip}
            className={`text-xs font-medium underline underline-offset-4 ${dark ? "text-white/70" : "text-ocean-deep"}`}
          >
            {showTip ? "부모 한마디 접기" : "아이가 대답하면 이렇게 받아 주세요"}
          </button>
          {showTip && (
            <p className={`mt-1.5 rounded-lg px-3 py-2 text-sm ${dark ? "bg-white/10 text-white/85" : "bg-ocean-light text-brown"}`}>
              “{page.questionTip}”
            </p>
          )}
        </div>
      )}
        </>
      )}
      {onSaveAnswer && (
        <div className={`flex gap-2 ${guided ? "" : "mt-3"}`}>
          <label htmlFor={`answer-${page.pageNo}`} className="sr-only">
            아이의 대답
          </label>
          {showMic && (
            <button
              type="button"
              onClick={() => (mic === "recording" ? stopRecording() : void startRecording())}
              disabled={mic === "transcribing"}
              aria-pressed={mic === "recording"}
              aria-label={mic === "recording" ? "녹음 멈추고 받아쓰기" : mic === "transcribing" ? "받아쓰는 중" : "아이의 대답을 말로 녹음하기"}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg disabled:opacity-60 ${
                mic === "recording" ? "animate-pulse bg-error text-white" : dark ? "bg-white/15 text-white" : "bg-ocean-light text-ocean-deep"
              }`}
            >
              {mic === "recording" ? <Square size={16} fill="currentColor" aria-hidden /> : mic === "transcribing" ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Mic size={18} aria-hidden />}
            </button>
          )}
          <input
            ref={input}
            id={`answer-${page.pageNo}`}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              // 책장 넘기기 단축키(← →)와 겹치지 않게 막는다.
              e.stopPropagation();
              if (e.key === "Enter") void save();
            }}
            maxLength={300}
            placeholder={
              mic === "recording"
                ? "듣고 있어요. 다 말하면 멈춤을 눌러 주세요"
                : mic === "transcribing"
                  ? "받아쓰는 중이에요"
                  : showMic
                    ? guided ? "마이크를 누르고 말하거나 적어서 도토에게 들려주세요" : "마이크를 누르고 말하거나 대답을 적어 주세요"
                    : guided ? "아이의 대답을 적어 도토에게 들려주세요" : "아이의 대답을 적어 두면 다음 동화의 재료가 돼요"
            }
            className={`min-h-11 min-w-0 flex-1 rounded-lg border px-3 font-handwriting text-lg outline-none focus:ring-4 ${
              dark
                ? "border-white/20 bg-white/10 text-white placeholder:font-body placeholder:text-sm placeholder:text-white/40 focus:ring-white/15"
                : "border-hairline bg-canvas text-brown placeholder:font-body placeholder:text-sm placeholder:text-brown/35 focus:border-ocean focus:ring-ocean/15"
            }`}
          />
          <button
            type="button"
            onClick={() => void save()}
            disabled={!dirty || saving}
            className={`flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-3 text-sm font-semibold disabled:opacity-40 ${dark ? "bg-white/15 text-white" : "bg-sand text-brown"}`}
          >
            {!dirty && saved ? <Check size={15} aria-hidden /> : null}
            {saving ? "저장 중" : !dirty && saved ? "적었어요" : "적기"}
          </button>
        </div>
      )}
      {micError && <p role="alert" className={`mt-1.5 text-xs ${dark ? "text-white/80" : "text-error"}`}>{micError}</p>}
      {mic === "idle" && showMic && dirty && answer.trim() && !micError && (
        <p className={`mt-1.5 text-xs ${dark ? "text-white/60" : "text-brown/50"}`}>받아쓴 말이 다르면 고친 뒤 눌러 주세요. 녹음은 저장하지 않아요.</p>
      )}
      {error && <p role="alert" className="mt-1.5 text-xs text-error">대답을 저장하지 못했어요. 다시 눌러 주세요.</p>}
      {waiting && (
        <button
          type="button"
          onClick={onNext}
          className="mt-3 flex min-h-11 w-full items-center justify-center gap-1 rounded-lg bg-sand text-sm font-semibold text-brown"
        >
          이야기 나눴으면 다음 장으로
          <ChevronRight size={16} aria-hidden />
        </button>
      )}
    </section>
  );
}
