import { useEffect, useRef, useState } from "react";
import { Camera, Check, Clock, ImageOff, LoaderCircle, RotateCcw, Sparkles, TriangleAlert } from "lucide-react";
import { PHOTO_LIMITS, errorMessage } from "../../api";
import { useSelectCharacter } from "../../hooks/useAccount";
import type { StyleCharacters, StyleStep } from "../../hooks/useStyleCharacters";
import type { Child, StyleCharacterMode } from "../../types";
import Button from "../common/Button";
import { CHARACTER_MODE_LABEL, STYLE_MODES, STYLE_MODE_INFO, isCharacterDrawing } from "./characterModes";

interface Props {
  child: Child;
  styles: StyleCharacters;
  // 고른 캐릭터를 주인공으로 정한 뒤 부른다.
  onPicked: (characterId: string) => void;
  pickLabel?: string;
}

// 사진 1장 → 세 방법으로 캐릭터 만들기 → 하나 고르기. 단계는 useStyleCharacters 가 정한다.
export default function StyleCharacterMaker({ child, styles, onPicked, pickLabel = "이 캐릭터로 정하기" }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const choosePhoto = (picked: File) => {
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const startOver = () => {
    setFile(null);
    setPreview(null);
    styles.reset();
  };

  if (styles.phase === "photo" || !styles.steps) {
    return <PhotoStep file={file} preview={preview} onChoose={choosePhoto} onStart={() => file && styles.start(file)} />;
  }
  if (styles.phase === "making") {
    return <MakingStep child={child} steps={styles.steps} now={styles.now} preview={preview} />;
  }
  return (
    <PickStep
      child={child}
      steps={styles.steps}
      onRetry={styles.retry}
      onRetryFailed={styles.retryFailed}
      onStartOver={startOver}
      onPicked={onPicked}
      pickLabel={pickLabel}
    />
  );
}

// ---------- 1. 사진 고르기와 동의 ----------

function PhotoStep({
  file,
  preview,
  onChoose,
  onStart,
}: {
  file: File | null;
  preview: string | null;
  onChoose: (file: File) => void;
  onStart: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (picked: File | undefined) => {
    setError(null);
    if (!picked) return;
    if (!(PHOTO_LIMITS.contentTypes as readonly string[]).includes(picked.type)) {
      setError("JPG, PNG, HEIC, WEBP 사진만 쓸 수 있어요.");
      return;
    }
    if (picked.size > PHOTO_LIMITS.maxBytes) {
      setError("사진 한 장은 10MB까지 쓸 수 있어요.");
      return;
    }
    onChoose(picked);
  };

  return (
    <div>
      <ol className="grid grid-cols-3 gap-2" aria-label="함께 만드는 세 가지 방법">
        {STYLE_MODES.map((mode) => (
          <li key={mode} className="rounded-xl bg-paper px-2.5 py-2.5 ring-1 ring-hairline">
            <span className="inline-block rounded-full bg-brown px-2 py-0.5 text-[11px] font-bold text-white">{STYLE_MODE_INFO[mode].badge}</span>
            <span className="mt-1.5 block text-[13px] font-bold leading-snug text-sand-ink">{CHARACTER_MODE_LABEL[mode].title}</span>
            <span className="mt-1 block text-[11px] leading-snug text-brown/55">{STYLE_MODE_INFO[mode].how}</span>
          </li>
        ))}
      </ol>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/heic,image/webp,.heic"
        className="sr-only"
        aria-label="아이 얼굴 사진 고르기"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {preview ? (
        <div className="mt-5 flex items-center gap-4 rounded-2xl bg-white p-3 ring-1 ring-hairline">
          <img src={preview} alt="고른 아이 사진" className="h-24 w-24 shrink-0 rounded-xl object-cover" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-brown">{file?.name}</p>
            <Button variant="secondary" size="sm" className="mt-2" onClick={() => input.current?.click()}>
              <Camera size={15} aria-hidden />
              다른 사진 고르기
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="mt-5 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sand/60 bg-sand-light/60 px-4 py-8 text-brown transition-colors hover:border-sand hover:bg-sand-light"
        >
          <Camera size={28} className="text-sand-ink" aria-hidden />
          <span className="text-[15px] font-bold">아이 사진 1장 올리기</span>
          <span className="text-xs text-brown/55">이 사진 한 장으로 세 가지 캐릭터를 함께 그려요</span>
        </button>
      )}
      <p className="mt-2.5 text-xs leading-relaxed text-brown/55">
        아이 혼자, 얼굴이 정면으로 또렷하게 나온 사진이 좋아요. 얼굴이 없거나 흐리거나 여러 명이 나온 사진은 그릴 수 없어요.
      </p>

      <label className="mt-5 flex cursor-pointer items-start gap-2.5 rounded-xl bg-canvas p-3.5 text-xs leading-relaxed text-brown/70 ring-1 ring-hairline/70">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-brown)]"
        />
        <span>
          <span className="font-semibold text-brown">[필수] 아이 사진을 AI로 보내는 데 동의해요.</span> 캐릭터를 그리기 위해 이 사진이
          하루동화가 빌려 쓰는 해외 GPU 서버(RunPod)로 전송돼요. 방법 ①은 사진에서 읽은 외형 설명 글만 그림 AI(OpenAI, 미국)로
          보내요. 사진은 캐릭터를 그린 직후 지우고, 완성된 캐릭터 그림은 동화 삽화를 그릴 때 함께 전송돼요.{" "}
          <a href="/privacy#overseas" target="_blank" rel="noreferrer" className="font-semibold text-ocean-deep underline underline-offset-2">
            자세히 보기
          </a>
        </span>
      </label>

      {error && (
        <p role="alert" className="mt-3 text-sm text-error">
          {error}
        </p>
      )}
      <Button size="lg" className="mt-5 w-full" disabled={!file || !consent} onClick={onStart}>
        <Sparkles size={17} aria-hidden />
        세 가지 캐릭터 만들기
      </Button>
      {file && !consent && <p className="mt-2 text-center text-xs text-brown/45">사진 전송에 동의해 주셔야 만들 수 있어요.</p>}
    </div>
  );
}

// ---------- 2. 기다리기 ----------

function elapsedText(startedAt: number | null, now: number) {
  if (!startedAt) return "";
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return seconds < 60 ? `${seconds}초` : `${Math.floor(seconds / 60)}분 ${seconds % 60}초`;
}

function MakingStep({
  child,
  steps,
  now,
  preview,
}: {
  child: Child;
  steps: Record<StyleCharacterMode, StyleStep>;
  now: number;
  preview: string | null;
}) {
  const doneCount = STYLE_MODES.filter((mode) => steps[mode].status === "done").length;
  const nothingSent = STYLE_MODES.every((mode) => steps[mode].status === "waiting");
  const otherDrawing = nothingSent && isCharacterDrawing(child);

  const statusText = (step: StyleStep) => {
    switch (step.status) {
      case "waiting":
        return otherDrawing ? "먼저 그리던 캐릭터가 끝나면 시작해요" : "차례를 기다려요";
      case "sending":
        return "사진을 보내고 있어요";
      case "drawing":
        return `그리는 중 · ${elapsedText(step.startedAt, now)}`;
      case "done":
        return "완성했어요";
      case "failed":
        return step.message ?? "";
    }
  };

  return (
    <div>
      <div role="status" className="flex items-start gap-3 rounded-xl bg-sand-light px-4 py-3.5 text-sm leading-relaxed text-brown">
        <Clock size={18} className="mt-0.5 shrink-0 text-sand-ink" aria-hidden />
        <p>
          <span className="font-bold">처음에는 1~3분 걸릴 수 있어요.</span> AI 서버를 깨우는 데 시간이 들어요. 세 방법을 차례로 그리니
          이 화면을 닫지 말고 기다려 주세요. ({doneCount}/3 완성)
        </p>
      </div>

      <ul className="mt-5 flex flex-col gap-3">
        {STYLE_MODES.map((mode) => {
          const step = steps[mode];
          return (
            <li
              key={mode}
              className={[
                "flex items-center gap-3.5 rounded-2xl bg-white p-3 ring-1",
                step.status === "drawing" || step.status === "sending" ? "ring-sand shadow-card" : "ring-hairline",
              ].join(" ")}
            >
              <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-paper">
                {step.status === "done" && step.imageUrl ? (
                  <img src={step.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : step.status === "failed" ? (
                  <TriangleAlert size={22} className="text-error" aria-hidden />
                ) : step.status === "waiting" ? (
                  preview ? (
                    <img src={preview} alt="" className="h-full w-full object-cover opacity-30 grayscale" />
                  ) : (
                    <Clock size={20} className="text-brown/30" aria-hidden />
                  )
                ) : (
                  <LoaderCircle size={24} className="animate-spin text-sand-ink" aria-hidden />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-brown/50">{STYLE_MODE_INFO[mode].badge}</p>
                <p className="text-sm font-bold leading-snug text-brown">{CHARACTER_MODE_LABEL[mode].title}</p>
                <p
                  className={[
                    "mt-0.5 flex items-center gap-1 text-xs",
                    step.status === "failed" ? "text-error" : step.status === "done" ? "text-forest" : "text-brown/55",
                  ].join(" ")}
                >
                  {step.status === "done" && <Check size={13} aria-hidden />}
                  {statusText(step)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------- 3. 고르기 ----------

function PickStep({
  child,
  steps,
  onRetry,
  onRetryFailed,
  onStartOver,
  onPicked,
  pickLabel,
}: {
  child: Child;
  steps: Record<StyleCharacterMode, StyleStep>;
  onRetry: (mode: StyleCharacterMode) => void;
  onRetryFailed: () => void;
  onStartOver: () => void;
  onPicked: (characterId: string) => void;
  pickLabel: string;
}) {
  const selectCharacter = useSelectCharacter(child.id);
  const [picked, setPicked] = useState<StyleCharacterMode | null>(null);
  const made = STYLE_MODES.filter((mode) => steps[mode].status === "done" && steps[mode].characterId);
  const failures = STYLE_MODES.filter((mode) => steps[mode].status === "failed");
  const pickedId = picked ? steps[picked].characterId : null;

  const confirm = () => {
    if (!pickedId) return;
    // 서버는 마지막으로 완성된 캐릭터를 자동으로 고르므로, 부모가 고른 것으로 다시 정한다.
    if (pickedId === child.selectedCharacterId) {
      onPicked(pickedId);
      return;
    }
    selectCharacter.mutate(pickedId, { onSuccess: () => onPicked(pickedId) });
  };

  // 세 방법 모두 실패: 대개 사진 문제라서 서버 안내를 그대로 보여 주고 다른 사진을 받는다.
  if (made.length === 0) {
    const messages = [...new Set(failures.map((mode) => steps[mode].message ?? ""))].filter(Boolean);
    return (
      <div>
        <div role="alert" className="rounded-2xl bg-error-light px-4 py-4 text-sm leading-relaxed text-brown">
          <p className="flex items-center gap-2 font-bold">
            <ImageOff size={18} className="text-error" aria-hidden />이 사진으로는 캐릭터를 그리지 못했어요
          </p>
          {messages.map((message) => (
            <p key={message} className="mt-1.5">
              {message}
            </p>
          ))}
        </div>
        <Button size="lg" className="mt-5 w-full" onClick={onStartOver}>
          <Camera size={17} aria-hidden />
          다른 사진 올리기
        </Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={onRetryFailed}>
          <RotateCcw size={15} aria-hidden />
          같은 사진으로 다시 시도
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="세 가지 캐릭터 중 고르기">
        {STYLE_MODES.map((mode) => {
          const step = steps[mode];
          if (step.status !== "done" || !step.imageUrl) {
            return (
              <div key={mode} className="flex flex-col overflow-hidden rounded-2xl bg-paper ring-1 ring-hairline">
                <div className="flex aspect-[2/3] flex-col items-center justify-center gap-2 px-2 text-center">
                  <TriangleAlert size={22} className="text-error" aria-hidden />
                  <p className="text-[11px] leading-snug text-brown/70">이 방법은 실패했어요</p>
                  <Button variant="secondary" size="sm" className="!min-h-8 !gap-1 whitespace-nowrap !px-2 text-xs" onClick={() => onRetry(mode)}>
                    <RotateCcw size={12} aria-hidden />
                    다시 시도
                  </Button>
                </div>
                <ModeCaption mode={mode} />
              </div>
            );
          }
          const active = picked === mode;
          return (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setPicked(mode)}
              className={[
                "relative flex flex-col overflow-hidden rounded-2xl bg-white text-left transition-all",
                active ? "ring-[3px] ring-brown shadow-lift" : "ring-1 ring-hairline hover:ring-sand",
              ].join(" ")}
            >
              <img src={step.imageUrl} alt={`${CHARACTER_MODE_LABEL[mode].title}로 그린 캐릭터`} className="aspect-[2/3] w-full bg-paper object-cover" />
              <ModeCaption mode={mode} />
              {active && (
                <span className="animate-pop-in absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-brown text-white">
                  <Check size={14} aria-hidden />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 min-h-[68px] rounded-xl bg-sand-light px-4 py-3 text-sm text-brown">
        {picked ? (
          <>
            <p className="font-bold">
              {STYLE_MODE_INFO[picked].badge} {CHARACTER_MODE_LABEL[picked].title}
            </p>
            <p className="mt-0.5 text-brown/65">{CHARACTER_MODE_LABEL[picked].hint}</p>
          </>
        ) : (
          <p className="pt-2.5 text-center text-brown/60">마음에 드는 캐릭터를 눌러 골라 주세요.</p>
        )}
      </div>

      {failures.length > 0 && (
        <p className="mt-3 text-xs leading-relaxed text-brown/55">
          {failures.map((mode) => STYLE_MODE_INFO[mode].badge).join(", ")}은 그리지 못했어요. 다시 시도하거나 완성된 캐릭터 중에서 골라 주세요.
        </p>
      )}
      {selectCharacter.isError && (
        <p role="alert" className="mt-3 rounded-xl bg-error-light px-4 py-3 text-sm text-brown">
          {errorMessage(selectCharacter.error)}
        </p>
      )}

      <Button size="lg" className="mt-5 w-full" disabled={!pickedId} loading={selectCharacter.isPending} onClick={confirm}>
        {pickedId ? pickLabel : "하나를 골라 주세요"}
      </Button>
      <Button variant="ghost" className="mt-2 w-full" onClick={onStartOver}>
        <Camera size={16} aria-hidden />
        다른 사진으로 다시 만들기
      </Button>
      <p className="mt-2 text-center text-xs text-brown/45">고른 캐릭터는 나중에 설정에서 언제든 바꿀 수 있어요.</p>
    </div>
  );
}

function ModeCaption({ mode }: { mode: StyleCharacterMode }) {
  return (
    <span className="block px-2 pb-2.5 pt-1.5">
      <span className="block text-[11px] font-bold text-brown/50">{STYLE_MODE_INFO[mode].badge}</span>
      <span className="block text-[12px] font-bold leading-snug text-brown">{CHARACTER_MODE_LABEL[mode].title}</span>
    </span>
  );
}
