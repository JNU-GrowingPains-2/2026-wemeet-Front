import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { errorMessage } from "../api";
import AuthLayout from "../components/Auth/AuthLayout";
import Button from "../components/common/Button";
import GenderChoice from "../components/common/GenderChoice";
import TextField from "../components/common/TextField";
import ChildProfileFields from "../components/Onboarding/ChildProfileFields";
import { useCreateChild } from "../hooks/useAccount";
import { brandArt } from "../assets/art";
import { MAX_CHILD_AGE } from "../constants/childAppearance";
import type { ChildGender, ChildProfile } from "../types";
import { EMPTY_PROFILE, isProfileEmpty } from "../utils/childProfile";
import { formatDate, todayString } from "../utils/date";
import { TRIAL_MODE } from "../constants/trial";
import { nameForms } from "../utils/korean";

const STEPS = ["주인공", "어떤 아이"] as const;

// 만 12세 이하만 고를 수 있게 하는 생일 하한
function earliestBirthDate(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - (MAX_CHILD_AGE + 1));
  d.setDate(d.getDate() + 1);
  return formatDate(d);
}

// 1단계: 이름·생일, 2단계: 어떤 아이인지.
// 아이를 만든 뒤 캐릭터 화면에서 사진 한 장으로 주인공 캐릭터를 그린다.
export default function OnboardingPage() {
  const navigate = useNavigate();
  const createChild = useCreateChild();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<ChildGender | null>(null);
  const [profile, setProfile] = useState<ChildProfile>(EMPTY_PROFILE);
  const [submitted, setSubmitted] = useState(false);

  const minBirthDate = earliestBirthDate();
  const trimmed = name.trim();
  const forms = nameForms(trimmed || "아이");
  const nameError =
    trimmed.length === 0 ? "아이 이름을 알려 주세요." : trimmed.length > 20 ? "이름은 20자까지 쓸 수 있어요." : undefined;
  const birthError = !birthDate
    ? "생일을 알려 주세요. 나이에 맞는 모습으로 그려요."
    : birthDate < minBirthDate || birthDate > todayString()
      ? `만 ${MAX_CHILD_AGE}세 이하 아이의 생일을 골라 주세요.`
      : undefined;

  // 체험판은 기본 캐릭터(서아·도윤)로 그리므로 주인공 모습을 꼭 골라야 한다.
  const genderError = TRIAL_MODE && !gender ? "동화 속 주인공 모습을 골라 주세요." : undefined;

  const go = (next: 1 | 2) => {
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const goNext = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (nameError || birthError || genderError) return;
    // 체험판은 성격·좋아하는 것 단계를 건너뛰고 바로 사진 캐릭터로 간다.
    if (TRIAL_MODE) {
      finish(false);
      return;
    }
    go(2);
  };

  const finish = (withProfile: boolean) => {
    if (createChild.isPending) return;
    createChild.mutate(
      {
        name: trimmed,
        birthDate,
        gender,
        profile: withProfile && !isProfileEmpty(profile) ? profile : null,
      },
      { onSuccess: () => navigate("/character", { replace: true }) },
    );
  };

  const stepper = (
    <ol className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-brown/45" aria-label="아이 소개 단계">
      {STEPS.map((label, index) => {
        const current = step === index + 1;
        return (
          <li
            key={label}
            aria-current={current ? "step" : undefined}
            className={`rounded-full px-3 py-1 ${current ? "bg-brown text-white" : "bg-white ring-1 ring-hairline"}`}
          >
            {index + 1} {label}
          </li>
        );
      })}
    </ol>
  );

  const backButton = (to: 1) => (
    <Button variant="ghost" className="flex-1" disabled={createChild.isPending} onClick={() => go(to)}>
      <ArrowLeft size={16} aria-hidden />
      이전
    </Button>
  );

  if (step === 2) {
    return (
      <AuthLayout
        title={`${forms.는} 어떤 아이인가요?`}
        description="고른 만큼만 동화에 녹여 드려요. 모두 선택이라 나중에 설정에서 채워도 괜찮아요."
        illustration={brandArt.welcome}
      >
        {stepper}
        <ChildProfileFields childName={trimmed} value={profile} onChange={setProfile} />
        {createChild.isError && (
          <p role="alert" className="mt-5 rounded-xl bg-error-light px-4 py-3 text-sm text-brown">
            {errorMessage(createChild.error)}
          </p>
        )}
        <div className="mt-7 flex flex-col gap-2">
          <Button size="lg" loading={createChild.isPending} className="w-full" onClick={() => finish(true)}>
            다음: 사진으로 캐릭터 만들기
          </Button>
          <div className="flex gap-2">
            {backButton(1)}
            <Button variant="ghost" className="flex-1" disabled={createChild.isPending} onClick={() => finish(false)}>
              건너뛰기
            </Button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="동화의 주인공을 소개해 주세요"
      description="이름과 생일을 먼저 알려 주세요. 나중에 설정에서 언제든 바꿀 수 있어요."
      illustration={brandArt.welcome}
    >
      {!TRIAL_MODE && stepper}
      <form onSubmit={goNext} noValidate className="flex flex-col gap-5">
        <TextField
          label="아이 이름"
          placeholder="예: 서아"
          autoComplete="off"
          maxLength={20}
          value={name}
          onChange={(e) => setName(e.target.value)}
          hint="동화 속에서 이 이름으로 불려요."
          error={submitted ? nameError : undefined}
        />
        <GenderChoice value={gender} onChange={setGender} />
        {submitted && genderError && (
          <p className="-mt-2 text-sm text-error" role="alert">
            {genderError}
          </p>
        )}
        <TextField
          label="생일"
          type="date"
          min={minBirthDate}
          max={todayString()}
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          hint="나이에 맞는 모습과 문장으로 동화를 만들어요."
          error={submitted ? birthError : undefined}
        />
        {TRIAL_MODE && createChild.isError && (
          <p role="alert" className="rounded-xl bg-error-light px-4 py-3 text-sm text-brown">
            {errorMessage(createChild.error)}
          </p>
        )}
        <Button type="submit" size="lg" className="mt-1 w-full" loading={TRIAL_MODE && createChild.isPending}>
          {TRIAL_MODE ? "다음: 사진으로 캐릭터 만들기" : "다음"}
        </Button>
      </form>
    </AuthLayout>
  );
}
