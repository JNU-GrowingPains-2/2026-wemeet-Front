import { useState, type FormEvent, type ReactNode } from "react";
import { Check, Heart, MessageCircleHeart, PenLine } from "lucide-react";
import { errorMessage } from "../../api";
import { brandArt } from "../../assets/art";
import { PLAN_PRICES, SURVEY_FEATURES } from "../../constants/trial";
import { useSaveSurvey, useSurvey } from "../../hooks/useStorybooks";
import type { SurveyAnswers, SurveyFeature } from "../../types";
import { dotoImage } from "../StorybookViewer/doto";
import Button from "../common/Button";

const EMPTY: SurveyAnswers = {
  satisfaction: null,
  characterRating: null,
  storyFit: null,
  childReaction: null,
  wantedFeatures: [],
  booksPerMonth: null,
  preferredPlan: null,
  comment: null,
  notifyLaunch: false,
};

const SATISFACTION = [
  { value: 1, label: "아쉬워요" },
  { value: 2, label: "조금 아쉬워요" },
  { value: 3, label: "보통이에요" },
  { value: 4, label: "좋아요" },
  { value: 5, label: "정말 좋아요" },
];

const CHARACTER = [
  { value: "love", label: "정말 마음에 들어요" },
  { value: "like", label: "마음에 들어요" },
  { value: "okay", label: "보통이에요" },
  { value: "meh", label: "아쉬워요" },
  { value: "default", label: "기본 캐릭터로 했어요" },
] as const;

const STORY_FIT = [
  { value: "good", label: "잘 담겼어요" },
  { value: "bit_off", label: "조금 달라요" },
  { value: "very_off", label: "많이 달라요" },
] as const;

const REACTIONS = [
  { value: "loved", label: "또 읽어 달래요" },
  { value: "liked", label: "재밌어했어요" },
  { value: "meh", label: "시큰둥했어요" },
  { value: "not_read", label: "아직 같이 안 읽었어요" },
] as const;

const BOOKS = [
  { value: "one", label: "1권" },
  { value: "two_four", label: "2~4권" },
  { value: "weekly", label: "주 1권 넘게" },
  { value: "unsure", label: "잘 모르겠어요" },
] as const;

const PLANS = [
  { value: "free", title: "무료로만", body: "한 달에 한 권", price: "0원" },
  { value: "per_book", title: "한 권씩 사기", body: "필요할 때만", price: PLAN_PRICES.perBook },
  {
    value: "subscription",
    title: "월 구독",
    body: `매달 ${PLAN_PRICES.subscriptionBooks}권, 기록·도토·서재 모두`,
    price: PLAN_PRICES.subscription,
  },
  { value: "print", title: "실물 그림책", body: "만든 동화를 진짜 책으로", price: PLAN_PRICES.print ?? "가격 미정" },
] as const;

// 체험판에서 볼 수 없는 정식 버전 기능. 설명을 보고 나서 기대 기능을 고르게 한다.
const TOUR = [
  {
    image: brandArt.emptyDiary,
    contain: false,
    title: "하루하루 기록이 한 권으로",
    body: "사진·기분과 함께 짧게 기록해 두면, 3일·일주일·한 달처럼 기간을 골라 그동안 있었던 일이 한 권의 동화가 돼요.",
  },
  {
    image: dotoImage("hello"),
    contain: true,
    title: "다람쥐 도토와 함께 읽기",
    body: "도토가 목소리로 아이 이름을 부르며 질문하고, 아이가 말로 대답하면 맞장구쳐요.",
  },
  {
    image: brandArt.hero,
    contain: false,
    title: "읽어 주기와 서재",
    body: "잠자리에서 소리 내어 읽어 주고, 만든 동화는 서재에 모여 언제든 다시 펼쳐요.",
  },
];

// 체험판에서 동화를 다 읽은 뒤 남기는 설문. 모두 고르지 않아도 보낼 수 있다.
export default function TrialSurvey({ storybookId }: { storybookId: string }) {
  const saved = useSurvey(storybookId, true);
  const save = useSaveSurvey(storybookId);
  const [draft, setDraft] = useState<SurveyAnswers | null>(null);
  const [editing, setEditing] = useState(false);

  if (saved.isPending) return null;
  const answers: SurveyAnswers = { ...EMPTY, ...(draft ?? saved.data ?? {}) };
  const done = !!saved.data && !editing;
  const set = <K extends keyof SurveyAnswers>(key: K, value: SurveyAnswers[K]) => setDraft({ ...answers, [key]: value });
  const toggleFeature = (feature: SurveyFeature) =>
    set(
      "wantedFeatures",
      answers.wantedFeatures.includes(feature)
        ? answers.wantedFeatures.filter((f) => f !== feature)
        : [...answers.wantedFeatures, feature],
    );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(answers, { onSuccess: () => setEditing(false) });
  };

  if (done) {
    return (
      <section className="rounded-2xl border border-forest/20 bg-forest-light/60 p-6 text-center" aria-live="polite">
        <Heart className="mx-auto mb-3 text-forest" size={28} aria-hidden />
        <h2 className="text-lg font-bold text-brown">소중한 의견 고마워요!</h2>
        <p className="mt-1 text-sm text-brown/70">보내 주신 이야기로 하루동화를 더 따뜻하게 다듬을게요.</p>
        <Button variant="ghost" size="sm" className="mt-3" onClick={() => setEditing(true)}>
          답 고치기
        </Button>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-hairline bg-white p-5 shadow-sm sm:p-7">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand-light text-sand-ink">
          <MessageCircleHeart size={22} aria-hidden />
        </span>
        <div>
          <h2 className="text-lg font-bold text-brown">1분만 이야기를 들려주세요</h2>
          <p className="mt-0.5 text-sm text-brown/65">체험해 보신 느낌이 정식 버전을 만드는 데 가장 큰 힘이 돼요. 답하고 싶은 것만 골라도 괜찮아요.</p>
        </div>
      </div>

      <Part n="①" title="오늘 만든 동화" />
      <Question title="이 동화, 어떠셨어요?">
        <Chips options={SATISFACTION} value={answers.satisfaction} onChange={(v) => set("satisfaction", v)} />
      </Question>
      <Question title="캐릭터는 마음에 드셨나요?">
        <Chips options={CHARACTER} value={answers.characterRating} onChange={(v) => set("characterRating", v)} />
      </Question>
      <Question title="적어 주신 일이 동화에 잘 담겼나요?">
        <Chips options={STORY_FIT} value={answers.storyFit} onChange={(v) => set("storyFit", v)} />
      </Question>
      <Question title="아이의 반응은 어땠나요?">
        <Chips options={REACTIONS} value={answers.childReaction} onChange={(v) => set("childReaction", v)} />
      </Question>

      <Part n="②" title="정식 버전에서는 이렇게 돼요" />
      <p className="-mt-2 mb-3 text-sm text-brown/60">체험판에는 없지만, 정식 버전에서 함께 열려요.</p>
      <ul className="mb-6 space-y-2.5">
        {TOUR.map((item) => (
          <li key={item.title} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
            <img
              src={item.image}
              alt=""
              className={`h-16 w-16 shrink-0 rounded-xl bg-white ${item.contain ? "object-contain p-1" : "object-cover"}`}
            />
            <div>
              <p className="text-[15px] font-bold text-brown">{item.title}</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-brown/70">{item.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <Question title="이 중에 가장 써 보고 싶은 건요? (모두 골라 주세요)">
        <div className="flex flex-wrap gap-2">
          {SURVEY_FEATURES.map(({ value, label }) => (
            <Chip key={value} active={answers.wantedFeatures.includes(value)} onClick={() => toggleFeature(value)}>
              {label}
            </Chip>
          ))}
        </div>
      </Question>

      <Part n="③" title="정식 버전이 나온다면" />
      <Question title="한 달에 동화를 몇 권쯤 만들고 싶으세요?">
        <Chips options={BOOKS} value={answers.booksPerMonth} onChange={(v) => set("booksPerMonth", v)} />
      </Question>
      <Question title="이 중에 가장 끌리는 방식은요?" hint="하나만 골라 주세요. 가격은 예시예요.">
        <div className="space-y-2" role="radiogroup">
          {PLANS.map((plan) => {
            const active = answers.preferredPlan === plan.value;
            return (
              <button
                key={plan.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => set("preferredPlan", active ? null : plan.value)}
                className={[
                  "flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors",
                  active ? "bg-sand-light ring-2 ring-sand" : "bg-white ring-1 ring-hairline hover:bg-sand-light/40",
                ].join(" ")}
              >
                <span>
                  <span className="flex items-center gap-1.5 text-[15px] font-bold text-brown">
                    {active && <Check size={15} aria-hidden />}
                    {plan.title}
                  </span>
                  <span className="text-xs text-brown/60">{plan.body}</span>
                </span>
                <span className="shrink-0 text-sm font-bold text-sand-ink">{plan.price}</span>
              </button>
            );
          })}
        </div>
      </Question>

      {/* 가장 듣고 싶은 이야기라 크게, 따로 묶는다 */}
      <section className="mb-6 rounded-2xl bg-sand-light/70 p-4 ring-1 ring-sand-soft sm:p-5">
        <p className="flex items-center gap-2 text-[17px] font-bold text-brown">
          <PenLine size={18} className="text-sand-ink" aria-hidden />
          하고 싶은 말을 자유롭게 들려주세요
        </p>
        <p className="mt-1 text-sm text-brown/65">가장 귀 기울여 듣는 부분이에요. 짧아도, 길어도 좋아요.</p>
        <textarea
          value={answers.comment ?? ""}
          onChange={(e) => set("comment", e.target.value)}
          maxLength={2000}
          rows={6}
          placeholder={"좋았던 점, 아쉬웠던 점, 이런 기능이 있으면 좋겠다는 것까지 모두 환영해요.\n예) 아이가 자기 얼굴이라고 신기해했어요. 할머니께도 보여 드리고 싶어요."}
          className="mt-3 w-full rounded-xl border border-hairline bg-white px-4 py-3 text-base leading-relaxed text-brown placeholder:text-brown/35 focus:border-sand focus:outline-none"
        />
      </section>

      <label className="mb-6 flex min-h-11 cursor-pointer items-start gap-3 rounded-xl bg-blush/40 px-4 py-3.5 text-sm text-brown">
        <input
          type="checkbox"
          checked={answers.notifyLaunch}
          onChange={(e) => set("notifyLaunch", e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-sand-ink"
        />
        <span>
          <span className="font-bold">정식 출시 때 첫 동화 3권을 무료로 먼저 써 볼게요</span>
          <span className="mt-0.5 block text-xs text-brown/60">가입한 이메일로 가장 먼저 알려 드려요</span>
        </span>
      </label>
      {save.isError && (
        <p className="mb-3 text-sm text-error" role="alert">
          {errorMessage(save.error)}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>
        의견 보내기
      </Button>
    </form>
  );
}

function Part({ n, title }: { n: string; title: string }) {
  return (
    <p className="mb-4 mt-7 flex items-center gap-2 text-sm font-bold tracking-wide text-sand-ink after:h-px after:flex-1 after:bg-hairline">
      {n} {title}
    </p>
  );
}

function Question({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="mb-6">
      <legend className="mb-2.5 text-[15px] font-semibold text-brown">
        {title}
        {hint && <span className="mt-0.5 block text-xs font-normal text-brown/55">{hint}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

function Chips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Chip
          key={String(option.value)}
          active={value === option.value}
          onClick={() => onChange(value === option.value ? null : option.value)}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        "inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
        active ? "bg-brown text-white" : "bg-sand-light text-brown/75 hover:bg-sand-soft",
      ].join(" ")}
    >
      {active && <Check size={14} aria-hidden />}
      {children}
    </button>
  );
}
