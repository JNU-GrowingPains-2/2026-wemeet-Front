import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AudioLines, BookOpen, CopyPlus, PenLine, RotateCcw, Trash2 } from "lucide-react";
import { USE_MOCK, errorMessage, isApiError, api } from "../api";
import { useCurrentChild } from "../auth/authContext";
import Button from "../components/common/Button";
import ConfirmDialog from "../components/common/ConfirmDialog";
import ErrorBox from "../components/common/ErrorBox";
import Skeleton from "../components/common/Skeleton";
import { useToast } from "../components/common/toastContext";
import StoryBook from "../components/StorybookViewer/StoryBook";
import { useDiaries } from "../hooks/useDiaries";
import {
  useDeleteStorybook,
  useMakeNarration,
  useMakeDotoReply,
  useMakeDotoVoice,
  useMarkStorybookRead,
  useRetryStorybook,
  useSavePageAnswer,
  useSaveStorybookFeedback,
  useStorybook,
} from "../hooks/useStorybooks";
import { VOICES } from "../constants/storybook";
import { brandArt } from "../assets/art";
import type { Storybook, StoryReaction } from "../types";
import { formatPeriod, todayString } from "../utils/date";
import { nameForms, possessive } from "../utils/korean";
import type { StorybookDraft } from "./StorybookNewPage";
import TrialSurvey from "../components/Trial/TrialSurvey";
import { TRIAL_MODE } from "../constants/trial";

// 동화를 만드는 1~2분 동안 보여 주는 화면. 서아·도윤이 그림을 그리고, 하는 말이 몇 초마다 바뀐다.
// 진행 막대는 만든 뒤 지난 시간을 보통 걸리는 시간에 견준 어림이라 끝나기 전에는 95%를 넘기지 않는다.
const STORY_MESSAGE_MS = 3500;
const STORY_EXPECTED_SECONDS = 90;

function storyMessages(name: string) {
  const forms = nameForms(name);
  return [
    `서아랑 도윤이가 ${forms.call} 이야기를 읽어요`,
    "어떤 장면부터 그릴지 둘이 머리를 맞대요",
    `${forms.가} 나오는 장면에 색을 칠해요`,
    "물감이 마르길 호호 불며 기다려요",
    "한 장씩 모아 예쁘게 묶고 있어요",
    "조금만 더! 마지막 장을 그려요",
  ];
}

function InProgressView({ book, childName }: { book: Storybook; childName: string }) {
  const lines = storyMessages(childName);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const startedAt = Date.parse(book.createdAt);
  const elapsed = Number.isNaN(startedAt) ? 0 : Math.max(0, (now - startedAt) / 1000);
  const percent = Math.round(Math.min(95, 4 + (elapsed / STORY_EXPECTED_SECONDS) * 91));
  const left = STORY_EXPECTED_SECONDS - elapsed;
  const message = lines[Math.floor(elapsed / (STORY_MESSAGE_MS / 1000)) % lines.length];
  const timeText = left > 50 ? "약 1분 남았어요" : left > 15 ? "1분도 안 남았어요" : "거의 다 됐어요!";

  return (
    <section
      role="status"
      aria-live="polite"
      className="mx-auto max-w-2xl overflow-hidden rounded-3xl bg-white ring-1 ring-hairline"
    >
      <div className="relative flex justify-center px-6 pt-5">
        <img
          src={brandArt.makingBook}
          alt="서아와 도윤이 그림을 그리는 모습"
          className="drawing-bob soft-edges h-56 w-auto mix-blend-multiply sm:h-64"
        />
        <span className="sparkle" style={{ left: "14%", top: "16%", animationDelay: "0s" }} aria-hidden>
          ✦
        </span>
        <span className="sparkle" style={{ right: "16%", top: "10%", animationDelay: "0.8s" }} aria-hidden>
          ✦
        </span>
        <span className="sparkle small" style={{ right: "26%", top: "52%", animationDelay: "1.5s" }} aria-hidden>
          ✦
        </span>
        <span className="sparkle small" style={{ left: "24%", top: "58%", animationDelay: "2.2s" }} aria-hidden>
          ✦
        </span>
      </div>
      <div className="px-6 pb-6 pt-4 text-center">
        <p key={message} className="animate-fade-up break-keep text-[17px] font-bold leading-snug text-brown">
          <span className="drawing-brush mr-1" aria-hidden>
            🖌
          </span>
          {message}
        </p>
        <div className="mx-auto mt-4 h-2.5 max-w-sm overflow-hidden rounded-full bg-sand-light" aria-hidden>
          <div
            className="h-full rounded-full bg-sand transition-[width] duration-1000 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-xs font-semibold text-brown/50">{timeText}</p>
        <p className="mt-5 text-sm leading-relaxed text-brown/60">
          보통 1분 30초쯤 걸려요.
          <br />
          {TRIAL_MODE
            ? "다 되면 이 화면에서 바로 펼쳐져요."
            : "이 화면을 닫아도 계속 만들어지고, 완성되면 서재에서 볼 수 있어요."}
        </p>
      </div>
    </section>
  );
}

function OriginEntries({ book }: { book: Storybook }) {
  const diariesQuery = useDiaries(book.childId, book.periodStart, book.periodEnd);
  const entries = diariesQuery.data ?? [];
  if (entries.length === 0) return null;
  return (
    <section className="rounded-xl bg-white p-5 ring-1 ring-hairline sm:p-6">
      <h2 className="text-base font-bold text-brown">이 이야기의 시작이 된 기록</h2>
      <p className="mt-0.5 text-sm text-brown/50">
        {formatPeriod(book.periodStart, book.periodEnd)} · 기록 {entries.length}개
      </p>
      <div className="scrollbar-none -mx-1 mt-4 flex gap-3 overflow-x-auto px-1 pb-1">
        {entries.map((entry) => (
          <Link
            key={entry.date}
            to={`/diary/${entry.date}`}
            className="w-44 shrink-0 rounded-lg bg-canvas p-2.5 ring-1 ring-hairline/60 transition-colors hover:bg-sand-light"
          >
            {entry.photos[0] ? (
              <img src={entry.photos[0].url} alt="" loading="lazy" className="mb-2 aspect-[4/3] w-full rounded-xl object-cover" />
            ) : (
              <span className="mb-2 flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-sand-light">
                <PenLine size={20} className="text-brown/40" aria-hidden />
              </span>
            )}
            <p className="text-[11px] font-semibold text-brown/45">{formatPeriod(entry.date, entry.date)}</p>
            <p className="mt-0.5 line-clamp-3 font-handwriting text-[15px] leading-snug text-brown/80">{entry.text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

const REACTIONS: { value: StoryReaction; emoji: string; label: string }[] = [
  { value: "loved", emoji: "😍", label: "또 읽어 달래요" },
  { value: "liked", emoji: "🙂", label: "재미있게 들었어요" },
  { value: "meh", emoji: "😐", label: "시큰둥했어요" },
];

// 읽어 주기 목소리 고르기와 아이 반응 남기기
function ReadingTools({ book }: { book: Storybook }) {
  const toast = useToast();
  const makeNarration = useMakeNarration(book.id);
  const saveFeedback = useSaveStorybookFeedback(book.id);
  const [voice, setVoice] = useState(book.narrationVoice ?? VOICES[0].id);
  const ready = book.narrationVoice === voice && book.pages.every((p) => p.audioUrl);
  const current = VOICES.find((v) => v.id === book.narrationVoice);

  return (
    <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2">
      <section className="rounded-xl bg-white p-5 ring-1 ring-hairline">
        <h2 className="flex items-center gap-1.5 text-base font-bold text-brown">
          <AudioLines size={18} className="text-sand-ink" aria-hidden />
          목소리 입혀 읽어 주기
        </h2>
        <p className="mt-1 text-sm text-brown/55">
          {USE_MOCK
            ? "체험 버전에서는 브라우저 기본 목소리로 읽어 줘요."
            : current && book.pages.every((p) => p.audioUrl)
              ? `지금은 ${current.label}로 읽어 줘요. 책 아래 '읽어주기'를 눌러 보세요.`
              : "목소리를 고르면 쪽마다 읽어 줄 음성을 만들어요. 10초쯤 걸려요."}
        </p>
        <div className="mt-3 flex gap-2">
          <label htmlFor="narration-voice" className="sr-only">
            목소리
          </label>
          <select
            id="narration-voice"
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-hairline bg-canvas px-3 text-sm text-brown"
          >
            {VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
          <Button
            variant="secondary"
            disabled={ready}
            loading={makeNarration.isPending}
            onClick={() =>
              makeNarration.mutate(voice, {
                onSuccess: () => toast.show("목소리를 입혔어요. 책 아래 읽어주기를 눌러 보세요."),
                onError: (error) => toast.show(errorMessage(error), "error"),
              })
            }
          >
            {ready ? "준비됐어요" : "이 목소리로"}
          </Button>
        </div>
        <p className="mt-2 text-xs text-brown/45">엄마·아빠의 실제 목소리로 읽어 주는 기능은 준비 중이에요.</p>
      </section>
      <section className="rounded-xl bg-white p-5 ring-1 ring-hairline">
        <h2 className="text-base font-bold text-brown">아이 반응은 어땠나요?</h2>
        <p className="mt-1 text-sm text-brown/55">남겨 주시면 다음 동화를 더 잘 지을 수 있어요.</p>
        <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="아이 반응">
          {REACTIONS.map((r) => {
            const active = book.reaction === r.value;
            return (
              <button
                key={r.value}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={saveFeedback.isPending}
                onClick={() =>
                  saveFeedback.mutate(
                    { reaction: r.value },
                    { onError: (error) => toast.show(errorMessage(error), "error") },
                  )
                }
                className={`flex min-h-16 flex-col items-center justify-center rounded-lg text-xs transition-colors ${active ? "bg-brown text-white" : "bg-canvas text-brown ring-1 ring-hairline/70 hover:bg-sand-light"}`}
              >
                <span className="text-xl" aria-hidden>
                  {r.emoji}
                </span>
                {r.label}
              </button>
            );
          })}
        </div>
        {!!book.readCount && <p className="mt-2 text-xs text-brown/45">끝까지 {book.readCount}번 읽었어요.</p>}
      </section>
    </div>
  );
}

export default function StorybookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const child = useCurrentChild();
  const storybookQuery = useStorybook(id);
  const retryStorybook = useRetryStorybook();
  const deleteStorybook = useDeleteStorybook(child.id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const book = storybookQuery.data;
  const savePageAnswer = useSavePageAnswer(id ?? "");
  const markRead = useMarkStorybookRead(id ?? "");
  const { mutateAsync: saveAnswer } = savePageAnswer;
  const { mutate: countRead } = markRead;
  const { mutateAsync: makeDotoReply } = useMakeDotoReply(id ?? "");
  const { mutate: makeDotoVoice } = useMakeDotoVoice(id ?? "");
  // 완성된 책을 처음 펼칠 때 도토 목소리를 한 번 만든다. 실패해도 말풍선은 그대로 보인다.
  const needsDotoVoice =
    book?.status === "completed" &&
    ((book.dotoLines ?? []).length === 0 || book.pages.some((p) => p.question && !p.questionAudioUrl));
  const askedDotoVoice = useRef<string | null>(null);
  useEffect(() => {
    // 체험판은 도토 목소리를 만들지 않는다(서버도 막는다).
    if (TRIAL_MODE || !needsDotoVoice || !book || askedDotoVoice.current === book.id) return;
    askedDotoVoice.current = book.id;
    makeDotoVoice();
  }, [needsDotoVoice, book, makeDotoVoice]);
  // 말로 한 대답의 녹음(보호자가 보관에 동의했을 때만 생긴다). 그 쪽의 대답을 저장할 때 함께 붙인다.
  const recordings = useRef<Record<number, string>>({});
  const handleTranscribe = useCallback(
    async (pageNo: number, audio: Blob) => {
      const result = await api.transcribeAnswer(id ?? "", pageNo, audio);
      if (result.recordingId) recordings.current[pageNo] = result.recordingId;
      else delete recordings.current[pageNo];
      return result.text;
    },
    [id],
  );
  const handleSaveAnswer = useCallback(
    async (pageNo: number, answer: string) => {
      const recordingId = recordings.current[pageNo] ?? null;
      const saved = await saveAnswer({ pageNo, answer, recordingId });
      delete recordings.current[pageNo];
      return saved;
    },
    [saveAnswer],
  );
  const handleFinish = useCallback(() => countRead(), [countRead]);

  // 보고 있는 동안 완성되면 알려준다.
  const previousStatus = useRef(book?.status);
  useEffect(() => {
    const prev = previousStatus.current;
    previousStatus.current = book?.status;
    if (!prev || prev === book?.status) return;
    if (book?.status === "completed") toast.show("그림동화가 완성됐어요! 함께 읽어 보세요.");
    if (book?.status === "failed") toast.show("동화를 만들지 못했어요. 다시 만들 수 있어요.", "error");
  }, [book?.status, toast]);

  const draft: StorybookDraft | undefined = book && {
    parentMessage: book.parentMessage,
    lessonTag: book.lessonTag,
    storyMode: book.storyMode ?? null,
    periodStart: book.periodStart,
    periodEnd: book.periodEnd,
  };
  const goNewWithSameSettings = () => navigate("/storybooks/new", { state: { draft } });

  const handleDelete = () => {
    if (!id) return;
    deleteStorybook.mutate(id, {
      onSuccess: () => {
        toast.show("동화를 삭제했어요.");
        navigate("/storybooks", { replace: true });
      },
      onError: (error) => {
        setConfirmDelete(false);
        toast.show(errorMessage(error), "error");
      },
    });
  };

  const handleRetry = () => {
    if (!id) return;
    retryStorybook.mutate(id, { onError: (error) => toast.show(errorMessage(error), "error") });
  };

  let content;
  if (storybookQuery.isPending) {
    content = (
      <div className="space-y-4" role="status" aria-label="동화를 불러오는 중">
        <Skeleton className="mx-auto h-10 w-64" />
        <Skeleton className="mx-auto aspect-[1.44] w-full max-w-5xl" />
      </div>
    );
  } else if (storybookQuery.isError) {
    content =
      isApiError(storybookQuery.error) && storybookQuery.error.status === 404 ? (
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl bg-white p-10 text-center shadow-card">
          <img src={brandArt.emptyLibrary} alt="" className="h-40 w-auto mix-blend-multiply soft-edges" />
          <p className="text-lg font-bold text-brown">동화를 찾을 수 없어요</p>
          <p className="text-sm text-brown/60">삭제되었거나 주소가 잘못되었어요.</p>
          <Link
            to="/storybooks"
            className="mt-2 flex min-h-12 items-center gap-1.5 rounded-lg bg-sand px-5 text-sm font-semibold text-brown"
          >
            <BookOpen size={16} aria-hidden />
            서재로 가기
          </Link>
        </div>
      ) : (
        <ErrorBox
          message={`동화를 불러오지 못했어요. ${errorMessage(storybookQuery.error)}`}
          onRetry={() => void storybookQuery.refetch()}
        />
      );
  } else {
    const b = storybookQuery.data;
    const period = formatPeriod(b.periodStart, b.periodEnd);
    content = (
      <div className="space-y-8">
        <div className="text-center">
          <p className="text-sm font-semibold text-sand-ink">
            {period}의 기록으로 만든 {b.lessonTag ? `${b.lessonTag} 이야기` : "그림동화"}
          </p>
          <h1 className="mt-1.5 font-book text-[26px] font-bold leading-snug text-brown sm:text-4xl">
            {b.title ?? `${possessive(child.name)} 그림동화`}
          </h1>
        </div>

        {(b.status === "queued" || b.status === "processing") && <InProgressView book={b} childName={child.name} />}

        {b.status === "failed" && (
          <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl bg-white p-8 text-center ring-1 ring-hairline">
            <img src={brandArt.emptyDiary} alt="" className="h-40 w-auto mix-blend-multiply soft-edges" />
            <p className="text-lg font-bold text-brown">이번에는 책을 완성하지 못했어요</p>
            <p className="text-sm leading-relaxed text-brown/60">
              {b.errorMessage ?? "잠시 후 다시 만들어 주세요."}
              <br />
              적어 주신 메시지와 기간은 그대로 남아 있어요.
            </p>
            <Button onClick={handleRetry} loading={retryStorybook.isPending} className="mt-2">
              <RotateCcw size={18} aria-hidden />
              같은 내용으로 다시 만들기
            </Button>
          </div>
        )}

        {b.status === "completed" && b.pages.length > 0 && (
          <>
            <StoryBook
              key={b.id}
              book={{
                title: b.title ?? `${possessive(child.name)} 그림동화`,
                coverImageUrl: b.coverImageUrl,
                pages: b.pages,
                questions: b.questions,
                parentMessage: b.parentMessage,
                protagonistName: child.name,
                periodLabel: period,
                lessonTag: b.lessonTag,
                letter: b.letter,
                voiceLabel: VOICES.find((v) => v.id === b.narrationVoice)?.label ?? null,
                dotoLines: b.dotoLines,
              }}
              guide={!TRIAL_MODE}
              readAloud={!TRIAL_MODE}
              onSaveAnswer={handleSaveAnswer}
              onTranscribe={TRIAL_MODE ? undefined : handleTranscribe}
              onDotoReply={TRIAL_MODE ? undefined : makeDotoReply}
              onFinish={handleFinish}
            />
            <p className="mx-auto -mt-2 max-w-5xl text-center text-xs text-brown/45">
              {TRIAL_MODE ? "이 동화의 글과 그림은 AI로 만들었어요." : "이 동화의 글과 그림, 읽어 주기와 도토의 목소리는 AI로 만들었어요."}
            </p>
            {TRIAL_MODE ? (
              <div className="mx-auto w-full max-w-2xl">
                <TrialSurvey storybookId={b.id} />
              </div>
            ) : (
              <ReadingTools book={b} />
            )}
            <div className={["mx-auto grid gap-6", TRIAL_MODE ? "max-w-2xl" : "max-w-5xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"].join(" ")}>
              <section className="rounded-xl bg-sand-light p-6">
                <p className="text-xs font-semibold tracking-wider text-sand-ink">이 동화에 담은 마음</p>
                {b.parentMessage ? (
                  <p className="mt-3 font-handwriting text-[22px] leading-snug text-brown">“{b.parentMessage}”</p>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed text-brown/60">
                    {b.lessonTag ? `마음 카드 「${b.lessonTag}」로 지은 이야기예요.` : "기록을 읽고 가장 마음이 움직인 순간으로 지은 이야기예요."}
                  </p>
                )}
                {b.completedAt && (
                  <p className="mt-4 text-xs text-brown/45">
                    {new Date(b.completedAt).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })} 완성
                  </p>
                )}
              </section>
              {!TRIAL_MODE && <OriginEntries book={b} />}
            </div>
            {USE_MOCK && (
              <p className="text-center text-xs text-brown/45">체험 버전에서는 미리 그려 둔 삽화로 동화를 보여드려요.</p>
            )}
          </>
        )}

        <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 border-t border-hairline pt-6 sm:flex-row sm:justify-center">
          {TRIAL_MODE ? (
            <Button variant="secondary" onClick={() => navigate("/")}>
              <CopyPlus size={16} aria-hidden />
              체험판 처음으로
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={goNewWithSameSettings}>
                <CopyPlus size={16} aria-hidden />
                같은 마음으로 새 동화 만들기
              </Button>
              <Button variant="ghost" onClick={() => navigate(`/diary/${todayString()}`)}>
                <PenLine size={16} aria-hidden />
                오늘 기록 남기기
              </Button>
            </>
          )}
          {!TRIAL_MODE && (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)} className="text-error hover:bg-error-light hover:text-error">
              <Trash2 size={16} aria-hidden />
              동화 삭제
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Link
        to={TRIAL_MODE ? "/" : "/storybooks"}
        className="-ml-2 mb-4 inline-flex min-h-10 items-center gap-1 rounded-xl px-2 text-sm font-medium text-brown/55 hover:bg-sand-light hover:text-brown"
      >
        <BookOpen size={16} aria-hidden />
        {TRIAL_MODE ? "체험판 처음으로" : "서재로"}
      </Link>
      {content}
      <ConfirmDialog
        open={confirmDelete}
        title="이 동화를 삭제할까요?"
        description="삭제한 동화는 되돌릴 수 없어요. 동화를 만든 기록은 그대로 남아 있어요."
        confirmLabel="삭제하기"
        destructive
        pending={deleteStorybook.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
