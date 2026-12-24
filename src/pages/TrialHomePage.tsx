import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Camera, Lock, Sparkles, Wand2 } from "lucide-react";
import { errorMessage } from "../api";
import { useCurrentChild } from "../auth/authContext";
import { characterArt } from "../assets/art";
import Button from "../components/common/Button";
import LessonCardDeck from "../components/Storybook/LessonCardDeck";
import { LESSON_JOINER, STORY_MODES } from "../constants/storybook";
import { LOCKED_FEATURES, TRIAL_BOOKS_PER_CHILD, TRIAL_TEXT_MAX, TRIAL_TEXT_MIN } from "../constants/trial";
import { useSaveDiary } from "../hooks/useDiaries";
import { useCreateStorybook, useStorybooks } from "../hooks/useStorybooks";
import type { StoryMode } from "../types";
import { todayString } from "../utils/date";
import { nameForms } from "../utils/korean";

// 있었던 그대로의 일. 교훈이 없던 날이어도 아래 마음 카드로 동화 속에서 전한다.
const EXAMPLES = [
  "마트에서 공룡 장난감을 사 달라고 바닥에 누워 한참 울었다. 결국 못 사고 울면서 집에 왔다.",
  "동생이 한참 쌓은 블록 탑을 무너뜨려서 소리 지르며 울었다. 동생도 따라 울었다.",
  "놀이터에서 처음으로 혼자 미끄럼틀을 탔다. 무섭다더니 내려와서는 또 타겠다고 웃었다.",
];

// 체험판 홈: 아이에게 있었던 일 하나를 적으면, 기본 캐릭터가 주인공인 동화 한 권이 만들어진다.
export default function TrialHomePage() {
  const child = useCurrentChild();
  const navigate = useNavigate();
  const books = useStorybooks(child.id);
  const saveDiary = useSaveDiary(child.id);
  const createBook = useCreateStorybook(child.id);
  const [text, setText] = useState("");
  const [lessons, setLessons] = useState<string[]>([]);
  const [storyMode, setStoryMode] = useState<StoryMode | null>(null);
  const [submitted, setSubmitted] = useState(false);
  // 캐릭터 화면 아래쪽에서 넘어오면 스크롤이 남아 있어서, 들어올 때 맨 위에서 시작한다.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const forms = nameForms(child.name);
  const gender = child.gender ?? "girl";
  // 사진으로 그린 닮은 캐릭터가 주인공이면 그 그림을, 아니면 기본 캐릭터를 보여 준다.
  const hasLookalike = child.characters.some((c) => c.mode !== "appearance");
  const made = books.data?.length ?? 0;
  const left = Math.max(0, TRIAL_BOOKS_PER_CHILD - made);
  const inProgress = books.data?.find((b) => b.status === "queued" || b.status === "processing");
  const trimmed = text.trim();
  const textError =
    trimmed.length < TRIAL_TEXT_MIN ? `있었던 일을 ${TRIAL_TEXT_MIN}자 이상 적어 주세요. 짧아도 괜찮아요.` : undefined;
  const busy = saveDiary.isPending || createBook.isPending;
  const error = saveDiary.error ?? createBook.error;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (textError || busy || left === 0 || inProgress) return;
    const today = todayString();
    try {
      await saveDiary.mutateAsync({ date: today, input: { text: trimmed, photoIds: [] } });
      const book = await createBook.mutateAsync({
        periodStart: today,
        periodEnd: today,
        parentMessage: "",
        lessonTag: lessons.join(LESSON_JOINER) || null,
        storyMode,
      });
      navigate(`/storybooks/${book.id}`);
    } catch {
      // 오류는 아래에 보여 준다.
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-10">
      {/* 인사 */}
      <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-sand-light via-paper to-blush/50 p-6 sm:p-8">
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-sand-ink">
          <Sparkles size={13} aria-hidden />
          {TRIAL_BOOKS_PER_CHILD === 1 ? "체험판 · 동화 한 권을 무료로 만들어 드려요" : `체험판 · 동화 ${left}권 더 만들 수 있어요`}
        </span>
        <div className="flex items-end gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold leading-snug text-brown sm:text-3xl">
              {forms.의} 하루가
              <br />
              그림동화가 돼요
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-brown/70">
              아이에게 있었던 일 하나만 적어 주세요. {forms.가} 주인공인 6쪽짜리 그림동화를 그려 드려요. 다 읽고 나면 다람쥐 도토가 {forms.에게} 질문도 건네요.
            </p>
          </div>
          <img
            src={child.characterImageUrl ?? characterArt[gender].full}
            alt={`${forms.의} 동화 주인공`}
            className="hidden h-40 w-auto shrink-0 rounded-2xl drop-shadow-sm sm:block"
          />
        </div>
      </section>

      {!hasLookalike && left > 0 && (
        <Link
          to="/characters/new"
          className="mb-8 flex items-center gap-4 rounded-2xl border border-sand-soft bg-white p-5 shadow-sm transition-colors hover:bg-sand-light/60"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sand-light text-sand-ink">
            <Camera size={22} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-brown">먼저 사진 한 장으로 {forms.를} 닮은 주인공을 만들어 보세요</p>
            <p className="text-sm text-brown/60">세 가지 그림체로 그려 드려요. 사진은 그린 뒤 바로 지워요. 건너뛰면 기본 캐릭터로 만들어요.</p>
          </div>
          <ArrowRight size={18} className="text-brown/45" aria-hidden />
        </Link>
      )}

      {inProgress && (
        <Link
          to={`/storybooks/${inProgress.id}`}
          className="mb-8 flex items-center gap-4 rounded-2xl border border-ocean/20 bg-ocean-light/60 p-5 transition-colors hover:bg-ocean-light"
        >
          <Wand2 className="shrink-0 text-ocean-deep" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-brown">동화를 그리고 있어요</p>
            <p className="text-sm text-brown/65">보통 1~2분 걸려요. 눌러서 진행 상황을 볼 수 있어요.</p>
          </div>
          <ArrowRight size={18} className="text-brown/45" aria-hidden />
        </Link>
      )}

      {left > 0 && !inProgress && (
        <form onSubmit={submit} className="mb-10 space-y-8">
          <section>
            <h2 className="mb-1 text-lg font-bold text-brown">1. 아이에게 어떤 일이 있었나요?</h2>
            <p className="mb-3 text-sm text-brown/60">
              누가, 어디서, 무엇을 했는지 있었던 그대로 두세 문장이면 충분해요. 꼭 오늘 일이 아니어도 괜찮아요.
              {TRIAL_BOOKS_PER_CHILD === 1 && " 체험판은 한 권만 만들 수 있으니, 아이와 꼭 함께 읽고 싶은 하루를 골라 주세요."}
            </p>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={TRIAL_TEXT_MAX}
              rows={5}
              placeholder={EXAMPLES[0]}
              aria-invalid={submitted && !!textError}
              className="w-full rounded-2xl border border-hairline bg-white px-4 py-3.5 text-base leading-relaxed text-brown shadow-sm placeholder:text-brown/35 focus:border-sand focus:outline-none"
            />
            <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
              <span className="text-error" role={submitted && textError ? "alert" : undefined}>
                {submitted ? textError : ""}
              </span>
              <span className="shrink-0 text-brown/40">
                {trimmed.length}/{TRIAL_TEXT_MAX}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {EXAMPLES.map((example, i) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setText(example)}
                  className="min-h-9 rounded-full bg-sand-light px-3 text-xs font-medium text-sand-ink hover:bg-sand-soft"
                >
                  예시 {i + 1} 넣어 보기
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-1 text-lg font-bold text-brown">2. 동화에 담고 싶은 마음이 있나요? <span className="text-sm font-medium text-brown/45">(골라도, 안 골라도 돼요)</span></h2>
            <p className="mb-4 text-sm text-brown/60">그날엔 없었던 깨달음이어도 괜찮아요. 고른 마음을 주인공이 이야기 속에서 스스로 깨달아요. 두 장까지 고를 수 있어요.</p>
            <LessonCardDeck value={lessons} onChange={setLessons} />
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold text-brown">3. 어떤 이야기로 만들까요?</h2>
            <div className="grid gap-2 sm:grid-cols-3">
              {STORY_MODES.map(({ mode, label, hint }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={storyMode === mode}
                  onClick={() => setStoryMode(mode)}
                  className={[
                    "rounded-2xl border p-4 text-left transition-colors",
                    storyMode === mode ? "border-sand bg-sand-light" : "border-hairline bg-white hover:bg-sand-light/50",
                  ].join(" ")}
                >
                  <span className="block font-semibold text-brown">{label}</span>
                  <span className="text-sm text-brown/60">{hint}</span>
                </button>
              ))}
            </div>
          </section>

          {error && (
            <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error" role="alert">
              {errorMessage(error)}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            <Wand2 size={18} aria-hidden />
            {forms.의} 동화 만들기
          </Button>
        </form>
      )}

      {left === 0 && !inProgress && (
        <section className="mb-10 rounded-2xl border border-hairline bg-white p-6 text-center">
          <h2 className="text-lg font-bold text-brown">체험판 동화가 완성됐어요</h2>
          <p className="mt-1 text-sm text-brown/65">
            만든 동화를 다시 읽어 보고, 아래 설문에 한마디 남겨 주시면 정식 버전에 꼭 반영할게요.
          </p>
        </section>
      )}

      {/* 만든 동화 */}
      {made > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-lg font-bold text-brown">만든 동화</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {books.data!.map((book) => (
              <li key={book.id}>
                <Link
                  to={`/storybooks/${book.id}`}
                  className="flex items-center gap-4 rounded-2xl border border-hairline bg-white p-3 transition-colors hover:bg-sand-light/50"
                >
                  {book.coverImageUrl ? (
                    <img src={book.coverImageUrl} alt="" className="h-20 w-14 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="flex h-20 w-14 shrink-0 items-center justify-center rounded-lg bg-sand-light text-sand-ink">
                      <BookOpen size={20} aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-brown">{book.title ?? "그리는 중이에요"}</span>
                    <span className="text-sm text-brown/55">
                      {book.status === "completed" ? "읽고 설문 남기기" : book.status === "failed" ? "다시 시도할 수 있어요" : "그리는 중"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 정식 버전 미리보기 */}
      <section className="mb-6">
        <h2 className="mb-1 text-lg font-bold text-brown">곧 정식 출시와 함께 열려요</h2>
        <p className="mb-4 text-sm text-brown/60">써 보시고 설문에 의견을 남겨 주시면, 어떤 기능부터 열지 정하는 데 그대로 반영할게요.</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {Object.entries(LOCKED_FEATURES).map(([key, feature]) => (
            <li key={key} className="rounded-2xl border border-dashed border-sand-soft bg-paper p-4">
              <p className="mb-1 flex items-center gap-1.5 font-semibold text-brown">
                <Lock size={14} className="text-sand-ink" aria-hidden />
                {feature.title}
              </p>
              <p className="text-sm leading-relaxed text-brown/65">{feature.body}</p>
            </li>
          ))}
        </ul>

      </section>
    </main>
  );
}
