import { useState, type FormEvent } from "react";
import { Check, Heart, MessageCircleHeart } from "lucide-react";
import { errorMessage } from "../../api";
import { SURVEY_FEATURES } from "../../constants/trial";
import { useSaveSurvey, useSurvey } from "../../hooks/useStorybooks";
import type { SurveyAnswers, SurveyFeature, SurveyPrice } from "../../types";
import Button from "../common/Button";

const EMPTY: SurveyAnswers = {
  satisfaction: null,
  childReaction: null,
  wouldUse: null,
  wantedFeatures: [],
  price: null,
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

const REACTIONS = [
  { value: "loved", label: "또 읽어 달래요" },
  { value: "liked", label: "재밌어했어요" },
  { value: "meh", label: "시큰둥했어요" },
  { value: "not_read", label: "아직 같이 안 읽었어요" },
] as const;

const WOULD_USE = [
  { value: "yes", label: "꼭 쓸래요" },
  { value: "maybe", label: "써 볼 것 같아요" },
  { value: "no", label: "잘 모르겠어요" },
] as const;

const PRICES: { value: SurveyPrice; label: string }[] = [
  { value: "free_only", label: "무료일 때만" },
  { value: "under_1000", label: "1천 원 미만" },
  { value: "1000_3000", label: "1천~3천 원" },
  { value: "3000_5000", label: "3천~5천 원" },
  { value: "over_5000", label: "5천 원 이상" },
];

// 체험판에서 동화를 다 읽은 뒤 남기는 짧은 설문. 모두 고르지 않아도 보낼 수 있다.
export default function TrialSurvey({ storybookId }: { storybookId: string }) {
  const saved = useSurvey(storybookId, true);
  const save = useSaveSurvey(storybookId);
  const [draft, setDraft] = useState<SurveyAnswers | null>(null);
  const [editing, setEditing] = useState(false);

  if (saved.isPending) return null;
  const answers = draft ?? saved.data ?? EMPTY;
  const done = !!saved.data && !editing;
  const set = <K extends keyof SurveyAnswers>(key: K, value: SurveyAnswers[K]) =>
    setDraft({ ...answers, [key]: value });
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
      <div className="mb-6 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand-light text-sand-ink">
          <MessageCircleHeart size={22} aria-hidden />
        </span>
        <div>
          <h2 className="text-lg font-bold text-brown">1분만 이야기를 들려주세요</h2>
          <p className="mt-0.5 text-sm text-brown/65">체험해 보신 느낌이 정식 버전을 만드는 데 가장 큰 힘이 돼요. 답하고 싶은 것만 골라도 괜찮아요.</p>
        </div>
      </div>

      <Question title="이 동화, 어떠셨어요?">
        <Chips options={SATISFACTION} value={answers.satisfaction} onChange={(v) => set("satisfaction", v)} />
      </Question>
      <Question title="아이의 반응은 어땠나요?">
        <Chips options={REACTIONS} value={answers.childReaction} onChange={(v) => set("childReaction", v)} />
      </Question>
      <Question title="정식 버전이 나오면 써 보실 건가요?">
        <Chips options={WOULD_USE} value={answers.wouldUse} onChange={(v) => set("wouldUse", v)} />
      </Question>
      <Question title="가장 기대되는 것을 모두 골라 주세요">
        <div className="flex flex-wrap gap-2">
          {SURVEY_FEATURES.map(({ value, label }) => (
            <Chip key={value} active={answers.wantedFeatures.includes(value)} onClick={() => toggleFeature(value)}>
              {label}
            </Chip>
          ))}
        </div>
      </Question>
      <Question title="동화 한 권에 얼마면 괜찮을까요?">
        <Chips options={PRICES} value={answers.price} onChange={(v) => set("price", v)} />
      </Question>
      <Question title="더 하고 싶은 말이 있다면 자유롭게 적어 주세요">
        <textarea
          value={answers.comment ?? ""}
          onChange={(e) => set("comment", e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="좋았던 점, 아쉬웠던 점, 이런 기능이 있으면 좋겠다는 것까지 모두 환영해요."
          className="w-full rounded-xl border border-hairline bg-canvas px-4 py-3 text-[15px] text-brown placeholder:text-brown/35 focus:border-sand focus:outline-none"
        />
      </Question>
      <label className="mb-6 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-sand-light/70 px-4 py-3 text-sm text-brown">
        <input
          type="checkbox"
          checked={answers.notifyLaunch}
          onChange={(e) => set("notifyLaunch", e.target.checked)}
          className="h-5 w-5 accent-sand-ink"
        />
        정식 버전이 나오면 가입한 이메일로 소식 받을게요
      </label>
      {save.isError && <p className="mb-3 text-sm text-error" role="alert">{errorMessage(save.error)}</p>}
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>
        의견 보내기
      </Button>
    </form>
  );
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-6">
      <legend className="mb-2.5 text-[15px] font-semibold text-brown">{title}</legend>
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

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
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
