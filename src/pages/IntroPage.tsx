import { useMemo, useState } from "react";
import InstallAppCard from "../components/common/InstallAppCard";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookHeart,
  Camera,
  CloudCheck,
  Ear,
  Gift,
  Lock,
  MessageCircleQuestion,
  Mic,
  PenLine,
  ShieldCheck,
  Sparkles,
  Sticker as StickerIcon,
  Volume2,
} from "lucide-react";
import { DEMO_ACCOUNT, USE_MOCK } from "../api";
import { useAuth } from "../auth/authContext";
import { brandArt, characterArt } from "../assets/art";
import { DiaryView } from "../components/Diary/DiaryPaper";
import Brand from "../components/layout/Brand";
import StoryBook from "../components/StorybookViewer/StoryBook";
import { useLogin } from "../hooks/useAccount";
import { buildExampleEntries } from "../mock/diaryEntries";
import { buildStory } from "../mock/stories";
import type { ChildGender } from "../types";
import { previewArt } from "../assets/preview";
import { dotoImage } from "../components/StorybookViewer/doto";
import { TRIAL_BOOKS_PER_CHILD, TRIAL_MODE } from "../constants/trial";
import PhotoPromise from "../components/Character/PhotoPromise";

const NAV_LINKS = [
  { href: "#why", label: "하루동화는" },
  { href: "#lookalike", label: "닮은 주인공" },
  { href: "#book", label: "미리 읽기" },
  { href: "#doto", label: "길잡이 도토" },
  { href: "#faq", label: "자주 묻는 질문" },
];

// 하루동화가 만드는 세 가지 동화
const BOOK_KINDS = [
  {
    icon: Gift,
    tone: "bg-blush/60 text-brown",
    title: "마음을 전하는 교훈 동화",
    body: "동생과 다툰 날, 처음 혼자 해낸 날. 실제 있었던 일에 '나눔', '용기'처럼 전하고 싶은 마음을 담으면, 잔소리 대신 아이가 스스로 느끼는 이야기가 돼요.",
  },
  {
    icon: BookHeart,
    tone: "bg-sand-light text-sand-ink",
    title: "오래 남는 추억 동화",
    body: "금방 잊혀 버릴 작은 순간들이 우리 아이가 주인공인 그림책 한 권으로 남아요. 사진첩보다 다정하게, 그때를 기억해요.",
  },
  {
    icon: Volume2,
    tone: "bg-ocean-light text-ocean-deep",
    title: "다시 꺼내 읽고 들려주는 동화",
    body: "잠자리에서 소리 내어 읽어 주고, 몇 년 뒤에도 서재에서 꺼내 다시 펼쳐요. 그때 아이가 했던 대답까지 목소리로 남겨 둘 수 있어요.",
  },
];

// 길잡이 다람쥐 도토가 하는 일
const DOTO_STEPS = [
  { pose: "hello", icon: Sparkles, title: "반갑게 인사해요", body: "책을 펼치면 아이 이름을 불러 주며 함께 읽자고 말을 걸어요." },
  { pose: "curious", icon: MessageCircleQuestion, title: "생각을 여는 질문", body: "\"너라면 어떻게 했을까?\" 정답이 없는 질문으로 아이의 생각을 꺼내요." },
  { pose: "listen", icon: Ear, title: "아이 말에 귀 기울여요", body: "아이가 말로 대답하면 알아듣고, 그 말을 받아 다정하게 맞장구쳐요." },
  { pose: "bye", icon: Mic, title: "그때의 목소리를 남겨요", body: "보호자가 동의하면 아이의 대답을 녹음으로 모아 두어, 자란 뒤에 다시 들을 수 있어요." },
] as const;

const SAMPLE_MESSAGE = "친구와 나누면 기쁨이 두 배가 된다는 걸 알려주고 싶어요. 네 것을 기꺼이 내어줄 줄 아는 마음이 참 예뻐.";

export default function IntroPage() {
  const isSignedIn = useAuth().status === "authenticated";
  const login = useLogin();
  const navigate = useNavigate();
  const ctaTo = isSignedIn ? "/" : "/signup";
  const ctaLabel = isSignedIn
    ? TRIAL_MODE ? "체험판으로 가기" : "내 기록 보러 가기"
    : TRIAL_MODE ? "무료로 먼저 만들어 보기" : "무료로 시작하기";
  const [sampleGender, setSampleGender] = useState<ChildGender>("girl");

  const sampleEntry = useMemo(() => buildExampleEntries()[2], []);
  const sampleBook = useMemo(() => {
    const name = sampleGender === "girl" ? "서아" : "도윤";
    const story = buildStory("sharing", name, sampleGender);
    return {
      title: story.title,
      coverImageUrl: story.coverImageUrl,
      pages: story.pages.map((p, i) => ({ pageNo: i + 1, ...p })),
      questions: story.questions,
      parentMessage: SAMPLE_MESSAGE,
      protagonistName: name,
      periodLabel: "봄날의 일주일",
      lessonTag: "나눔",
    };
  }, [sampleGender]);

  return (
    <div className="min-h-screen bg-canvas">
      {/* 상단 메뉴 */}
      <header className="sticky top-0 z-30 border-b border-hairline/60 bg-canvas">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Brand to="/intro" />
          <nav className="hidden items-center gap-1 md:flex" aria-label="소개 메뉴">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="flex min-h-11 items-center rounded-xl px-3.5 text-[15px] font-medium text-brown/60 transition-colors hover:bg-sand-light hover:text-brown"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {!isSignedIn && (
              <Link
                to="/login"
                className="hidden min-h-11 items-center rounded-xl px-3.5 text-[15px] font-medium text-brown/70 hover:bg-sand-light sm:flex"
              >
                로그인
              </Link>
            )}
            <Link
              to={ctaTo}
              className="flex min-h-11 items-center rounded-xl bg-brown px-4 text-sm font-semibold text-white transition-colors hover:bg-brown/90"
            >
              {isSignedIn ? (TRIAL_MODE ? "체험판으로" : "내 기록으로") : TRIAL_MODE ? "체험하기" : "시작하기"}
            </Link>
          </div>
        </div>
      </header>

      {/* 히어로 */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div className="text-left">
            {TRIAL_MODE ? (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-sand-light px-3 py-1 text-sm font-semibold text-sand-ink">
                <Sparkles size={14} aria-hidden />
                곧 정식 출시 · 지금 무료로 먼저 써 보고 의견을 들려주세요
              </p>
            ) : (
              <p className="inline-flex items-center gap-2 text-sm font-medium text-sand-ink">하루동화 · 우리 아이가 주인공인 그림동화</p>
            )}
            <h1 className="mt-5 font-display text-[32px] leading-[1.3] tracking-tight text-brown sm:text-[40px] lg:text-[48px]">
              아이를 닮은 주인공이<br />
              아이에게 있었던 일로<br />
              동화 속을 걸어요.
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-brown/65 sm:text-lg lg:mx-0">
              아이를 꼭 닮은 캐릭터가 주인공이 되고, 하루하루 남긴 기록이 쌓여 하나뿐인 동화가 돼요. 그때 없었던 깨달음도 동화 속에서 전하고, 금방 지나갈 순간들은 두고두고 꺼내 읽는 추억으로 남겨요.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-start">
              <Link
                to={ctaTo}
                className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-sand px-7 text-base font-semibold text-brown shadow-sm transition-colors hover:bg-sand-strong sm:w-auto"
              >
                {ctaLabel}
                <ArrowRight size={18} aria-hidden />
              </Link>
              {USE_MOCK && !isSignedIn ? (
                <button
                  type="button"
                  onClick={() => login.mutate(DEMO_ACCOUNT, { onSuccess: () => navigate("/") })}
                  disabled={login.isPending}
                  className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-white px-7 text-base font-semibold text-brown ring-1 ring-hairline transition-colors hover:bg-sand-light disabled:opacity-60 sm:w-auto"
                >
                  {login.isPending ? "체험 계정 여는 중…" : "가입 없이 둘러보기"}
                </button>
              ) : (
                <a
                  href="#book"
                  className="flex min-h-14 w-full items-center justify-center rounded-lg bg-white px-7 text-base font-semibold text-brown ring-1 ring-hairline transition-colors hover:bg-sand-light sm:w-auto"
                >
                  그림동화 미리 읽기
                </a>
              )}
            </div>
          </div>
          <figure className="relative mx-auto w-full max-w-[380px] px-8 sm:px-10 lg:ml-auto lg:mr-0">
            {/* 서재·뷰어와 같은 덮인 하드커버 책 */}
            <a href="#book" className="book-closed relative block">
              <span className="relative block aspect-[2/3] overflow-hidden rounded-r-[6px] bg-sand-soft">
                <img
                  src={sampleBook.coverImageUrl}
                  alt={`${sampleBook.title} 그림책 표지. 눌러서 미리 읽기`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span className="absolute inset-0 bg-gradient-to-b from-[#fffdf7]/70 via-transparent to-transparent" />
                <span className="absolute inset-y-0 left-0 w-[5%] bg-gradient-to-r from-brown/30 via-brown/10 to-transparent" />
                <span className="book-cover-hinge absolute inset-y-0 left-[6.5%] w-[1.4%]" aria-hidden />
                <span className="absolute inset-x-[9%] top-[7%] text-center">
                  <span className="block font-book text-[12px] tracking-[0.2em] text-sand-ink">하루동화 그림책</span>
                  <span className="mt-1.5 block font-book text-[28px] font-bold leading-tight text-brown [text-shadow:0_1px_12px_rgba(255,253,247,0.9)]">
                    {sampleBook.title}
                  </span>
                </span>
              </span>
            </a>
            <figcaption className="mt-5 flex justify-between gap-3 text-xs text-brown/60">
              <span>장난감을 나눈 일로 만든 그림책</span><a href="#book" className="underline underline-offset-4">펼쳐 보기 →</a>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 세 가지 동화 */}
      <section id="why" className="scroll-mt-16 border-y border-hairline/70 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-sm font-semibold text-sand-ink">하루동화는</p>
          <h2 className="mt-2 font-book text-3xl font-bold leading-snug text-brown sm:text-4xl">
            세상에 단 한 권,
            <br className="sm:hidden" /> 우리 아이 이야기로 만든 그림동화
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-brown/65">
            남의 이야기 속 주인공이 아니라, <strong className="font-semibold text-brown">아이를 닮은 캐릭터</strong>가{" "}
            <strong className="font-semibold text-brown">아이가 실제로 겪은 하루</strong>를 살아가요. 그래서 아이는 책 속에서 자기를 알아보고, 이야기에 더 깊이 빠져들어요.
          </p>
          <ul className="mt-12 grid gap-5 md:grid-cols-3">
            {BOOK_KINDS.map(({ icon: Icon, tone, title, body }) => (
              <li key={title} className="rounded-2xl border border-hairline bg-canvas p-6">
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone}`}>
                  <Icon size={22} aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-bold text-brown">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-brown/60">{body}</p>
              </li>
            ))}
          </ul>

          <h3 className="mt-16 text-sm font-semibold text-sand-ink">이렇게 만들어져요</h3>
          <ol className="mt-4 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "아이를 닮은 주인공을 만들어요",
                body: "아이 사진 한 장으로 아이를 꼭 닮은 그림책 캐릭터를 그려요. 마음에 드는 그림체를 고르면 모든 동화의 주인공이 돼요.",
              },
              {
                title: "있었던 일과 전하고 싶은 마음을 남겨요",
                body: "있었던 일을 있는 그대로 남기고, '사과', '기다림'처럼 일깨워 주고 싶은 마음 카드를 골라요. 그때엔 없던 깨달음도 주인공이 동화 속에서 얻어요. 하루하루 쌓인 기록이 한 권이 돼요.",
              },
              {
                title: "함께 읽고, 듣고, 오래 간직해요",
                body: "6장면의 그림동화가 완성되면 소리 내어 읽어 주고, 도토의 질문에 아이와 이야기 나눠요. 책은 서재에 차곡차곡 쌓여요.",
              },
            ].map((step, i) => (
              <li key={step.title} className="border-t border-hairline pt-6">
                <div className="py-2 pr-5">
                  <p className="font-book text-3xl text-sand-ink">{String(i + 1).padStart(2, "0")}</p>
                  <h4 className="mt-2 text-lg font-bold text-brown">{step.title}</h4>
                  <p className="mt-2 text-[15px] leading-relaxed text-brown/60">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 닮은 주인공 */}
      <section id="lookalike" className="scroll-mt-16 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-sand-ink">
            닮은 주인공
            {TRIAL_MODE && (
              <span className="inline-flex items-center gap-1 rounded-full bg-forest-light px-2.5 py-0.5 text-xs text-forest">
                <Sparkles size={11} aria-hidden />
                체험판에서 바로 해 볼 수 있어요
              </span>
            )}
          </p>
          <h2 className="mt-2 font-book text-3xl font-bold leading-snug text-brown sm:text-4xl">
            사진 한 장이면, 아이가 책 속으로 들어가요
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-brown/65">
            아이 사진을 올리면 아이를 닮은 캐릭터를 세 가지 그림체로 그려 드려요. 부모님이 고른 캐릭터가 이후 모든 동화의 주인공이 되고, 사진은 캐릭터를 그린 직후 바로 지워요.

          </p>
          <ol className="mx-auto mt-12 grid max-w-4xl items-center gap-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
            {[
              { label: "① 사진 한 장", src: previewArt.photo, fit: "object-cover", alt: "예시 사진" },
              { label: "② 닮은 캐릭터", src: previewArt.character ?? characterArt.girl.full, fit: "object-contain p-3", alt: "사진을 닮게 그린 캐릭터" },
              { label: "③ 주인공이 된 동화", src: previewArt.book ?? sampleBook.coverImageUrl, fit: "object-cover", alt: "닮은 캐릭터가 주인공인 동화" },
            ].map((item, i) => (
              <li key={item.label} className="contents">
                {i > 0 && (
                  <span aria-hidden className="flex justify-center text-2xl text-sand">
                    <span className="hidden sm:inline">→</span>
                    <span className="sm:hidden">↓</span>
                  </span>
                )}
                <figure>
                  {item.src ? (
                    <img src={item.src} alt={item.alt} loading="lazy" className={`aspect-[3/4] w-full rounded-2xl bg-sand-light ${item.fit}`} />
                  ) : (
                    <span className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sand-soft bg-paper text-sm text-brown/45">
                      <Camera size={28} aria-hidden />
                      아이 사진
                    </span>
                  )}
                  <figcaption className="mt-2 text-center text-sm font-semibold text-brown">{item.label}</figcaption>
                </figure>
              </li>
            ))}
          </ol>
          <div className="mx-auto mt-14 max-w-5xl">
            <h3 className="mb-4 text-center text-lg font-bold text-brown">아이 사진은 이렇게 지켜요</h3>
            <PhotoPromise />
          </div>
        </div>
      </section>

      {/* 일기 */}
      <section id="diary" className="scroll-mt-20 py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-sand-ink">
              하루하루 기록
              {TRIAL_MODE && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sand-light px-2.5 py-0.5 text-xs">
                  <Lock size={11} aria-hidden />
                  정식 버전에서 열려요
                </span>
              )}
            </p>
            <h2 className="mt-2 font-book text-3xl font-bold leading-snug text-brown sm:text-4xl">
              사진 한 장부터 시작하는
              <br />
              우리 아이 다이어리
            </h2>
            <p className="mt-4 text-base leading-relaxed text-brown/65">
              사진 한 장에 스티커를 붙이고, 좋아하는 종이와 사진 틀을 골라 보세요. 아이와 함께 고르고 꾸미다 보면 평범한 하루도 꺼내 보고 싶은 추억이 돼요.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                [StickerIcon, "손그림 스티커 18종", "하트, 도장, ‘참 잘했어요’까지"],
                [PenLine, "종이·사진 틀 고르기", "줄노트, 모눈, 크라프트, 폴라로이드"],
                [CloudCheck, "자동 임시 저장", "쓰다 나가도 그대로 이어서"],
                [Camera, "하루 사진 5장", "고르면 바로 안전하게 업로드"],
              ].map(([Icon, title, body]) => {
                const I = Icon as typeof Camera;
                return (
                  <li key={title as string} className="flex gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sand-ink shadow-sm ring-1 ring-hairline">
                      <I size={18} aria-hidden />
                    </span>
                    <div>
                      <p className="font-semibold text-brown">{title as string}</p>
                      <p className="text-sm text-brown/55">{body as string}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="intro-diary-preview mx-auto w-full max-w-lg">
            <DiaryView entry={sampleEntry} />
          </div>
        </div>
      </section>

      {/* 그림동화 */}
      <section id="book" className="scroll-mt-16 bg-paper py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-left">
            <p className="text-sm font-semibold text-sand-ink">그림동화 미리 읽기</p>
            <h2 className="mt-2 font-book text-3xl font-bold leading-snug text-brown sm:text-4xl">
              친구에게 장난감을 빌려준 일이
              <br className="hidden sm:block" /> 이런 그림책이 됐어요
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-brown/65">
              진짜 책처럼 오른쪽 장을 넘겨 보세요. 왼쪽엔 그림, 오른쪽엔 이야기가 있고, 마지막 장에는 부모님의 마음이 편지로 실려요.
            </p>
            <div className="mt-6 inline-flex rounded-lg bg-white p-1 shadow-sm ring-1 ring-hairline" role="radiogroup" aria-label="주인공 고르기">
              {(["girl", "boy"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={sampleGender === g}
                  onClick={() => setSampleGender(g)}
                  className={[
                    "flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors",
                    sampleGender === g ? "bg-brown text-white" : "text-brown/60 hover:text-brown",
                  ].join(" ")}
                >
                  <img src={characterArt[g].portrait} alt="" className="h-7 w-7 rounded-full bg-paper object-cover object-top" />
                  {g === "girl" ? "서아가 주인공" : "도윤이가 주인공"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-10">
            <StoryBook key={sampleGender} book={sampleBook} maxHeight={640} compact />
          </div>
          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-sm text-brown/55">
            <Volume2 size={16} aria-hidden />
            ‘소리 내어 읽어주기’를 누르면 잠자리 동화처럼 읽어 드려요.
          </p>
        </div>
      </section>

      {/* 길잡이 도토 */}
      <section id="doto" className="scroll-mt-16 py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="text-center lg:text-left">
            <img src={dotoImage("hello")} alt="책갈피 다람쥐 도토" className="mx-auto h-48 w-auto drop-shadow-sm lg:mx-0" />
            <p className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-sand-ink lg:justify-start">
              길잡이 도토
              {TRIAL_MODE && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sand-light px-2.5 py-0.5 text-xs">
                  <Lock size={11} aria-hidden />
                  정식 버전에서 열려요
                </span>
              )}
            </p>
            <h2 className="mt-2 font-book text-3xl font-bold leading-snug text-brown sm:text-4xl">
              책장 사이에 사는
              <br />
              다람쥐 친구, 도토
            </h2>
            <p className="mt-4 text-base leading-relaxed text-brown/65">
              도토는 동화를 함께 읽는 길잡이예요. 읽어 주기만 하는 책이 아니라, 아이가 이야기에 대해 말하고 생각하게 도와요. 정답을 고르게 하거나 점수를 매기지 않아요. 아이가 한 말을 그대로 반가워해요.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {DOTO_STEPS.map(({ pose, icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4 rounded-2xl border border-hairline bg-white p-5">
                <img src={dotoImage(pose)} alt="" loading="lazy" className="h-12 w-12 shrink-0 object-contain" />
                <div>
                  <p className="flex items-center gap-1.5 font-semibold text-brown">
                    <Icon size={16} className="text-sand-ink" aria-hidden />
                    {title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-brown/60">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        {TRIAL_MODE && (
          <div className="mx-auto mt-16 max-w-3xl px-4 sm:px-6">
            <div className="rounded-2xl bg-brown px-6 py-8 text-center text-white sm:px-10">
              <p className="text-sm font-semibold text-sand-soft">곧 정식 출시 · 먼저 써 볼 부모님을 찾아요</p>
              <h3 className="mt-2 font-book text-2xl font-bold leading-snug sm:text-3xl">우리 아이를 닮은 주인공으로, 하나뿐인 동화를</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-white/75">
                사진 한 장으로 아이를 닮은 캐릭터를 만들고, 두세 문장만 적으면 1~2분 안에 6장면 그림동화가 완성돼요. {TRIAL_BOOKS_PER_CHILD === 1 ? "아이 한 명당 한 권을 무료로 만들어 드리고," : `아이 한 명당 ${TRIAL_BOOKS_PER_CHILD}권까지 만들 수 있고,`} 좋았던 점도 아쉬운 점도 솔직하게 들려주세요. 보내 주신 의견은 정식 버전에 그대로 반영할게요.
              </p>
              <Link
                to={ctaTo}
                className="mt-6 inline-flex min-h-14 items-center gap-2 rounded-lg bg-sand px-7 font-semibold text-brown hover:bg-sand-strong"
              >
                {ctaLabel}
                <ArrowRight size={18} aria-hidden />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* 안심 */}
      <section id="safe" className="scroll-mt-16 border-y border-hairline/70 bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-left">
            <p className="text-sm font-semibold text-forest">안심 보관</p>
            <h2 className="mt-2 font-book text-3xl font-bold leading-snug text-brown sm:text-4xl">
              기록의 보관과 사진 사용 안내
            </h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              [Lock, "기록과 동화의 공개 범위", "작성한 기록과 동화는 다른 이용자에게 공개되지 않으며, 로그인한 계정에서 확인할 수 있습니다.", "bg-ocean-light text-ocean-deep"],
              [ShieldCheck, "아이 사진의 사용 범위", "기록에 올린 사진은 일상 기록에만 보관됩니다. 주인공 캐릭터는 보호자가 직접 고르고 동의한 사진 한 장으로만 그리며, 그 사진은 캐릭터를 그린 직후 지웁니다.", "bg-forest-light text-forest"],
              [CloudCheck, "작성 중인 기록도 자동 저장", "사진은 선택하면 업로드되고, 작성 중인 글은 자동으로 임시 저장됩니다. 저장된 기록은 언제든 수정하거나 삭제할 수 있습니다.", "bg-sand-light text-sand-ink"],
            ].map(([Icon, title, body, tone]) => {
              const I = Icon as typeof Lock;
              return (
                <div key={title as string} className="border-t border-hairline py-7 pr-6">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-lg ${tone as string}`}>
                    <I size={22} aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-brown">{title as string}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-brown/60">{body as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 자주 묻는 질문 */}
      <section id="faq" className="scroll-mt-16 py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="font-book text-3xl font-bold text-brown sm:text-4xl">자주 묻는 질문</h2>
          <div className="mt-10 divide-y divide-hairline border-y border-hairline">
            {FAQS.map((faq) => (
              <details key={faq.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-brown marker:content-none sm:text-base">
                  {faq.q}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sand-light text-sand-ink transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 pr-10 text-[15px] leading-relaxed text-brown/65">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 마지막 권유 */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="mx-auto grid max-w-6xl items-center gap-6 overflow-hidden rounded-xl bg-sand-light px-6 pt-10 sm:px-12 lg:grid-cols-[1fr_1fr] lg:pt-0">
          <div className="text-center lg:py-14 lg:text-left">
            <h2 className="font-book text-3xl font-bold leading-snug text-brown sm:text-4xl">
              하루하루 쌓여,
              <br />
              아이가 주인공인 하나뿐인 동화로
            </h2>
            <p className="mt-3 text-base text-brown/65">
              {TRIAL_MODE ? "아이에게 있었던 일 하나로, 우리 아이 첫 그림동화를 만들어 보세요." : "잊고 싶지 않은 우리 아이의 순간들을 지금 남겨 보세요."}
            </p>
            <Link
              to={ctaTo}
              className="mt-7 inline-flex min-h-14 items-center gap-2 rounded-lg bg-brown px-7 text-base font-semibold text-white transition-colors hover:bg-brown/90"
            >
              <ArrowRight size={18} aria-hidden />
              {ctaLabel}
            </Link>
          </div>
          <img src={brandArt.momReading} alt="" loading="lazy" className="mx-auto w-full max-w-lg mix-blend-multiply soft-edges" />
        </div>
      </section>
      <div className="mx-auto -mt-8 max-w-md px-4 pb-16 sm:-mt-12 sm:pb-20">
        <InstallAppCard />
      </div>

      <footer className="border-t border-hairline bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-brown/50 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Brand to="/intro" size="sm" />
            <p className="mt-2">하루하루 쌓여, 아이가 주인공인 하나뿐인 동화로.</p>
          </div>
          <div className="text-xs leading-relaxed sm:text-right">
            {(USE_MOCK || TRIAL_MODE) && <p className="font-semibold text-sand-ink">지금 보고 계신 화면은 체험 버전이에요.</p>}
            <p>© {new Date().getFullYear()} 하루동화</p>
            <a href="/licenses/README.txt" target="_blank" rel="noreferrer" className="mt-2 inline-block underline underline-offset-4">폰트·아이콘 라이선스</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

const TRIAL_FAQS = TRIAL_MODE
  ? [
      {
        q: "체험판에서는 무엇을 해 볼 수 있나요?",
        a: `아이 사진 한 장으로 닮은 캐릭터를 세 가지 그림체로 만들어 보고, 아이에게 있었던 일 하나로 그 캐릭터가 주인공인 6장면 그림동화를 만들어 드려요. 사진 없이 기본 캐릭터로 만들 수도 있어요. 길잡이 도토와 소리 내어 읽어 주기는 정식 버전에서 만나요. ${TRIAL_BOOKS_PER_CHILD === 1 ? "아이 한 명당 한 권을 무료로 만들어 드려요." : `아이 한 명당 ${TRIAL_BOOKS_PER_CHILD}권까지 만들 수 있어요.`}`,
      },
      {
        q: "정식 버전은 언제 나오나요?",
        a: "곧 출시해요. 하루하루 쌓는 기록, 여러 날을 엮은 동화, 언제든 다시 꺼내 읽는 서재가 함께 열려요. 설문에서 먼저 써 보기를 신청하시면 정식 출시 때 첫 동화 3권을 무료로 드리고, 가장 먼저 알려 드릴게요.",
      },
    ]
  : [];

const FAQS = [
  ...TRIAL_FAQS,
  {
    q: "매일 길게 써야 하나요?",
    a: "아니요. 두세 문장이면 충분해요. 하루 한 가지 일만으로도 동화 한 권이 되고, 바쁜 날은 건너뛰어도 괜찮아요.",
  },
  {
    q: "그림동화는 어떻게 만들어지나요?",
    a: "아이에게 실제로 있었던 일을 소재로, 고르신 마음 카드(용기, 나눔, 정직 등)를 이야기의 중심에 두고 AI가 6장면의 글과 그림을 지어요. 아이 나이에 맞춰 문장 길이와 낱말을 고르고, 교훈은 가르치듯 말하지 않고 이야기 속에서 스스로 느끼게 해요.",
  },
  {
    q: "아이 사진은 어디로 가나요? 안전한가요?",
    a: "아이 사진은 OpenAI 같은 외부 AI 회사로 보내지 않아요. 하루동화 팀이 그림책 그림체로 직접 학습시킨 캐릭터 AI가 하루동화 전용 서버에서 캐릭터를 그리고, 그리자마자 사진을 지워요. 아이 사진으로 AI를 학습시키지 않으며, 동화 속 장면은 사진이 아닌 완성된 캐릭터 그림으로 그려요.",
  },
  {
    q: "도토는 아이 대답을 어떻게 하나요?",
    a: "아이가 말로 대답하면 글로 받아 적고, 그 말에 맞춰 짧게 맞장구쳐요. 정답이나 칭찬·평가를 하지 않고, 걱정되는 이야기가 나오면 캐묻지 않고 부모님과 함께 이야기해 보자고 건네요. 녹음은 보호자가 동의했을 때만 남겨요.",
  },
  {
    q: "올린 사진과 기록은 안전하게 저장되나요?",
    a: USE_MOCK
      ? "지금은 체험 버전이라 서버 대신 이 브라우저에만 저장돼요. 정식 서비스에서는 계정에 보관되어 어느 기기에서나 볼 수 있어요."
      : "로그인한 계정에 보관되어 어느 기기에서나 볼 수 있어요. 기록과 동화는 언제든 고치거나 지울 수 있어요.",
  },
];
