import { useEffect, useRef, useState, type ReactNode } from "react";
import { Camera, Check, Clock, ImageOff, ImagePlus, RotateCcw, Sparkles, TriangleAlert, Upload } from "lucide-react";
import { PHOTO_LIMITS, errorMessage } from "../../api";
import { useSelectCharacter } from "../../hooks/useAccount";
import { useCoarsePointer, useFileDrop } from "../../hooks/useFileDrop";
import type { StyleCharacters, StyleStep } from "../../hooks/useStyleCharacters";
import type { Child, StyleCharacterMode } from "../../types";
import Button from "../common/Button";
import { STYLE_MODES, STYLE_MODE_NAME, isCharacterDrawing } from "./characterModes";
import DrawingWait from "./DrawingWait";

interface Props {
  child: Child;
  styles: StyleCharacters;
  // 고른 캐릭터를 주인공으로 정한 뒤 부른다.
  onPicked: (characterId: string) => void;
  pickLabel?: string;
  // 휴대폰에서 고르기 버튼을 화면 아래에 붙여 둘 때, 아래 탭 메뉴가 있으면 그 위로 올린다.
  bottomNav?: boolean;
}

// 사진 1장 → 세 방법으로 캐릭터 만들기 → 크게 세 명을 보여 주고 하나 고르기. 단계는 useStyleCharacters 가 정한다.
export default function StyleCharacterMaker({ child, styles, onPicked, pickLabel = "이 캐릭터로 정하기", bottomNav = false }: Props) {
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
      bottomNav={bottomNav}
    />
  );
}

// ---------- 1. 사진 고르기와 동의 ----------

const ACCEPT = "image/jpeg,image/png,image/heic,image/webp,.heic";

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
  const album = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const coarse = useCoarsePointer();
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (picked: File | undefined) => {
    setError(null);
    if (!picked) return;
    const heic = /\.heic$/i.test(picked.name);
    if (!heic && !(PHOTO_LIMITS.contentTypes as readonly string[]).includes(picked.type)) {
      setError("JPG, PNG, HEIC, WEBP 사진만 쓸 수 있어요.");
      return;
    }
    if (picked.size > PHOTO_LIMITS.maxBytes) {
      setError("사진 한 장은 10MB까지 쓸 수 있어요.");
      return;
    }
    onChoose(picked);
  };
  // 사진을 끌어다 놓거나 붙여 넣어도 된다. 여러 장이면 첫 장만 쓴다.
  const { dragging, dropProps } = useFileDrop((files) => pick(files[0]), { paste: true });

  const fileInput = (ref: typeof album, capture?: "user") => (
    <input
      ref={ref}
      type="file"
      accept={capture ? "image/*" : ACCEPT}
      capture={capture}
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => {
        pick(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  return (
    <div className="mx-auto max-w-xl">
      {fileInput(album)}
      {fileInput(camera, "user")}

      <div
        {...dropProps}
        className={[
          "relative rounded-3xl border-2 border-dashed transition-colors",
          dragging ? "border-sand bg-sand-light" : preview ? "border-transparent" : "border-sand/60 bg-sand-light/50",
        ].join(" ")}
      >
        {preview ? (
          <div className="flex flex-row items-center gap-4 rounded-3xl bg-white p-4 ring-1 ring-hairline sm:p-5">
            <img src={preview} alt="고른 아이 사진" className="h-28 w-24 shrink-0 rounded-2xl object-cover sm:h-32 sm:w-32" />
            <div className="min-w-0 text-left">
              <p className="truncate text-sm font-semibold text-brown">{file?.name}</p>
              <p className="mt-1 text-xs text-brown/55">{coarse ? "다른 사진으로 바꿀 수 있어요." : "다른 사진을 끌어다 놓아도 바뀌어요."}</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => album.current?.click()}>
                <ImagePlus size={15} aria-hidden />
                다른 사진 고르기
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-sand-ink shadow-sm">
              <Upload size={28} aria-hidden />
            </span>
            <p className="text-[17px] font-bold text-brown">{dragging ? "여기에 놓아 주세요" : "아이 사진 1장을 올려 주세요"}</p>
            <p className="text-sm text-brown/55">
              {coarse ? "바로 찍거나 앨범에서 골라 주세요" : "끌어다 놓거나, 눌러서 고르거나, 붙여 넣어도(⌘/Ctrl+V) 돼요"}
            </p>
            <div className="mt-2 flex w-full max-w-sm flex-col gap-2 sm:flex-row">
              {coarse && (
                <Button size="lg" className="flex-1" onClick={() => camera.current?.click()}>
                  <Camera size={18} aria-hidden />
                  사진 찍기
                </Button>
              )}
              <Button size="lg" variant={coarse ? "secondary" : "primary"} className="flex-1" onClick={() => album.current?.click()}>
                <ImagePlus size={18} aria-hidden />
                {coarse ? "앨범에서 고르기" : "사진 고르기"}
              </Button>
            </div>
            <p className="text-xs text-brown/45">JPG·PNG·HEIC·WEBP, 10MB까지</p>
          </div>
        )}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-brown/60">
        아이 혼자, <span className="font-semibold text-brown/80">얼굴이 정면으로 크게</span> 나온 사진이 좋아요.
      </p>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-canvas p-4 text-[13px] leading-relaxed text-brown/70 ring-1 ring-hairline/70">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brown)]"
        />
        <span>
          <span className="font-semibold text-brown">[필수] 캐릭터를 그리는 데 아이 사진을 쓰는 것에 동의해요.</span> 사진은 자체 AI 로만
          그리고, 그린 직후 바로 지워요.{" "}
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

// ---------- 큰 카드 세 장 (기다리기·고르기 공통) ----------

// 넓은 화면은 세 장을 나란히, 휴대폰은 옆으로 넘기며 한 장씩 크게 본다.
function CardRow({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div
      role={label ? "radiogroup" : undefined}
      aria-label={label}
      className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {children}
    </div>
  );
}

const CARD = "relative flex w-[78%] shrink-0 snap-center flex-col overflow-hidden rounded-3xl bg-white sm:w-auto";

function elapsedText(startedAt: number | null, now: number) {
  if (!startedAt) return "";
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return seconds < 60 ? `${seconds}초` : `${Math.floor(seconds / 60)}분 ${seconds % 60}초`;
}

// ---------- 2. 기다리기 ----------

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
  const started = STYLE_MODES.map((mode) => steps[mode].startedAt).filter((t): t is number => t !== null);
  const startedAt = started.length ? Math.min(...started) : null;

  const statusText = (step: StyleStep) => {
    switch (step.status) {
      case "waiting":
        return otherDrawing ? "먼저 그리던 캐릭터가 끝나면 시작해요" : "곧 시작해요";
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
      <DrawingWait
        childName={child.name}
        startedAt={startedAt}
        now={now}
        done={doneCount}
        total={STYLE_MODES.length}
      />

      <CardRow>
        {STYLE_MODES.map((mode) => {
          const step = steps[mode];
          const busy = step.status === "drawing" || step.status === "sending";
          return (
            <div key={mode} className={`${CARD} ${busy ? "ring-2 ring-sand shadow-card" : "ring-1 ring-hairline"}`}>
              <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-paper">
                {step.status === "done" && step.imageUrl ? (
                  <img src={step.imageUrl} alt={STYLE_MODE_NAME[mode]} className="animate-pop-in h-full w-full object-contain" />
                ) : step.status === "failed" ? (
                  <TriangleAlert size={36} className="text-error" aria-hidden />
                ) : (
                  <>
                    {preview && <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover opacity-15 blur-[2px] grayscale" />}
                    {busy ? (
                      <span className="relative flex flex-col items-center gap-2 text-sand-ink" aria-hidden>
                        <span className="drawing-brush text-4xl">🖌️</span>
                        <span className="text-xs font-bold">그리는 중</span>
                      </span>
                    ) : (
                      <Clock size={32} className="relative text-brown/30" aria-hidden />
                    )}
                  </>
                )}
              </div>
              <div className="px-4 py-3">
                <p className="text-[15px] font-bold text-brown">{STYLE_MODE_NAME[mode]}</p>
                <p
                  className={[
                    "mt-0.5 flex items-center gap-1 text-[13px]",
                    step.status === "failed" ? "text-error" : step.status === "done" ? "text-forest" : "text-brown/55",
                  ].join(" ")}
                >
                  {step.status === "done" && <Check size={14} aria-hidden />}
                  {statusText(step)}
                </p>
              </div>
            </div>
          );
        })}
      </CardRow>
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
  bottomNav,
}: {
  child: Child;
  steps: Record<StyleCharacterMode, StyleStep>;
  onRetry: (mode: StyleCharacterMode) => void;
  onRetryFailed: () => void;
  onStartOver: () => void;
  onPicked: (characterId: string) => void;
  pickLabel: string;
  bottomNav: boolean;
}) {
  const selectCharacter = useSelectCharacter(child.id);
  const made = STYLE_MODES.filter((mode) => steps[mode].status === "done" && steps[mode].characterId);
  // 휴대폰에서는 위에 크게 하나를 보여 주므로, 처음부터 첫 완성본을 골라 둔다.
  const [picked, setPicked] = useState<StyleCharacterMode | null>(made[0] ?? null);
  const failures = STYLE_MODES.filter((mode) => steps[mode].status === "failed");
  const pickedId = picked ? steps[picked].characterId : null;

  const confirm = () => {
    if (!pickedId) return;
    // 서버는 세 후보 중 하나를 주인공으로 바꾸지 않으므로(주인공이 없을 때만 정한다), 부모가 고른 것으로 정한다.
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
      <div className="mx-auto max-w-xl">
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

  const shown = picked ?? made[0];
  return (
    <div>
      {/* 휴대폰: 고른 캐릭터를 위에 크게, 세 후보는 아래 한 줄에 모두 보여 준다 */}
      <div className="sm:hidden">
        <div className="relative mx-auto aspect-[5/6] w-[72%] overflow-hidden rounded-3xl bg-paper shadow-card ring-1 ring-hairline">
          {shown && steps[shown].imageUrl && (
            <img key={shown} src={steps[shown].imageUrl!} alt={`${STYLE_MODE_NAME[shown]} 크게 보기`} className="animate-pop-in h-full w-full object-contain" />
          )}
          {shown && (
            <span className="absolute left-3 top-3 rounded-full bg-brown px-3 py-1 text-xs font-bold text-white">{STYLE_MODE_NAME[shown]}</span>
          )}
        </div>
        <div role="radiogroup" aria-label="세 가지 캐릭터 중 고르기" className="mt-4 grid grid-cols-3 gap-2.5">
          {STYLE_MODES.map((mode) => {
            const step = steps[mode];
            if (step.status !== "done" || !step.imageUrl) {
              return (
                <button key={mode} type="button" onClick={() => onRetry(mode)} className="flex flex-col overflow-hidden rounded-2xl bg-white text-center ring-1 ring-hairline">
                  <span className="flex aspect-[3/4] flex-col items-center justify-center gap-1.5 bg-paper px-2">
                    <TriangleAlert size={22} className="text-error" aria-hidden />
                    <span className="text-[11px] font-semibold text-brown/70">다시 시도</span>
                  </span>
                  <span className="py-1.5 text-xs font-bold text-brown">{STYLE_MODE_NAME[mode]}</span>
                </button>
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
                className={["flex flex-col overflow-hidden rounded-2xl bg-white transition-all", active ? "ring-[3px] ring-sand" : "ring-1 ring-hairline"].join(" ")}
              >
                <img src={step.imageUrl} alt={STYLE_MODE_NAME[mode]} className="aspect-[3/4] w-full bg-paper object-contain" />
                <span className={`flex items-center justify-center gap-1 py-1.5 text-xs font-bold ${active ? "text-sand-ink" : "text-brown"}`}>
                  {active && <Check size={13} aria-hidden />}
                  {STYLE_MODE_NAME[mode]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="hidden sm:block">
      <CardRow label="세 가지 캐릭터 중 고르기">
        {STYLE_MODES.map((mode) => {
          const step = steps[mode];
          if (step.status !== "done" || !step.imageUrl) {
            return (
              <div key={mode} className={`${CARD} ring-1 ring-hairline`}>
                <div className="flex aspect-[3/4] flex-col items-center justify-center gap-3 bg-paper px-4 text-center">
                  <TriangleAlert size={32} className="text-error" aria-hidden />
                  <p className="text-sm leading-snug text-brown/70">{step.message ?? "그리지 못했어요"}</p>
                  <Button variant="secondary" size="sm" onClick={() => onRetry(mode)}>
                    <RotateCcw size={14} aria-hidden />
                    다시 시도
                  </Button>
                </div>
                <p className="px-4 py-3 text-center text-[15px] font-bold text-brown">{STYLE_MODE_NAME[mode]}</p>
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
                CARD,
                "text-left transition-all",
                active ? "ring-4 ring-brown shadow-lift sm:-translate-y-1" : "ring-1 ring-hairline hover:ring-sand",
              ].join(" ")}
            >
              <img src={step.imageUrl} alt={STYLE_MODE_NAME[mode]} className="aspect-[3/4] w-full bg-paper object-contain" />
              <span className="flex items-center justify-center gap-1.5 px-4 py-3 text-[15px] font-bold text-brown">
                {active && <Check size={16} aria-hidden />}
                {STYLE_MODE_NAME[mode]}
              </span>
              {active && (
                <span className="animate-pop-in absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-brown text-white shadow">
                  <Check size={20} aria-hidden />
                </span>
              )}
            </button>
          );
        })}
      </CardRow>
      </div>

      {failures.length > 0 && (
        <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-brown/60">
          {failures.map((mode) => STYLE_MODE_NAME[mode]).join(", ")}는 그리지 못했어요. 다시 시도하거나 완성된 캐릭터 중에서 골라 주세요.
        </p>
      )}
      {selectCharacter.isError && (
        <p role="alert" className="mx-auto mt-3 max-w-xl rounded-xl bg-error-light px-4 py-3 text-sm text-brown">
          {errorMessage(selectCharacter.error)}
        </p>
      )}

      {/* 휴대폰에서는 고르기 버튼을 화면 아래에 붙여 둔다(아래 탭 메뉴가 있으면 그 위로) */}
      <div
        className={[
          "sticky z-20 -mx-5 mt-5 bg-gradient-to-t from-canvas via-canvas/95 to-transparent px-5 pb-3 pt-4 sm:static sm:mx-auto sm:max-w-md sm:bg-none sm:p-0",
          bottomNav ? "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]" : "bottom-[env(safe-area-inset-bottom)]",
        ].join(" ")}
      >
        <Button size="lg" className="w-full" disabled={!pickedId} loading={selectCharacter.isPending} onClick={confirm}>
          {pickedId ? pickLabel : "마음에 드는 캐릭터를 골라 주세요"}
        </Button>
      </div>
      <div className="mx-auto max-w-md">
        <Button variant="ghost" className="mt-2 w-full" onClick={onStartOver}>
          <Camera size={16} aria-hidden />
          다른 사진으로 다시 만들기
        </Button>
        <p className="mt-2 text-center text-xs text-brown/45">고른 캐릭터는 나중에 설정에서 언제든 바꿀 수 있어요.</p>
      </div>
    </div>
  );
}
