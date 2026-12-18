import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CloudCheck, Info, KeyRound, Lock, LogOut, Paintbrush, ShieldCheck } from "lucide-react";
import { USE_MOCK, errorMessage } from "../api";
import { useAuth, useCurrentChild } from "../auth/authContext";
import PageHeader from "../components/layout/PageHeader";
import Button from "../components/common/Button";
import CharacterVersions from "../components/Character/CharacterVersions";
import StyleCharacterMaker from "../components/Character/StyleCharacterMaker";
import { isCharacterDrawing } from "../components/Character/characterModes";
import CharacterAvatar from "../components/common/CharacterAvatar";
import CharacterPicker from "../components/common/CharacterPicker";
import TextField from "../components/common/TextField";
import AppearanceFields from "../components/Onboarding/AppearanceFields";
import ChildProfileFields from "../components/Onboarding/ChildProfileFields";
import {
  isAppearanceEmpty,
  isProfileEmpty,
  sameAppearance,
  sameProfile,
  toAppearanceForm,
  toProfileForm,
} from "../utils/childProfile";
import { useToast } from "../components/common/toastContext";
import { useChangePassword, useCreateCharacter, useUpdateChild } from "../hooks/useAccount";
import { useStyleCharacters } from "../hooks/useStyleCharacters";
import type { ChildAppearance, ChildGender, ChildProfile } from "../types";
import { todayString } from "../utils/date";

// 로그인한 상태에서 지금 비밀번호를 확인하고 새 비밀번호로 바꾼다.
function PasswordForm() {
  const toast = useToast();
  const change = useChangePassword();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const nextError =
    next.length < 8 ? "새 비밀번호는 8자 이상으로 정해 주세요." : next.length > 128 ? "비밀번호는 128자까지 쓸 수 있어요." : undefined;
  const confirmError = confirm !== next ? "새 비밀번호가 서로 달라요." : undefined;
  const currentError = current ? undefined : "지금 비밀번호를 입력해 주세요.";

  const reset = () => {
    setOpen(false);
    setCurrent("");
    setNext("");
    setConfirm("");
    setSubmitted(false);
    change.reset();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (currentError || nextError || confirmError || change.isPending) return;
    change.mutate(
      { currentPassword: current, newPassword: next },
      {
        onSuccess: () => {
          reset();
          toast.show("비밀번호를 바꿨어요. 다음 로그인부터 새 비밀번호를 써 주세요.");
        },
      },
    );
  };

  if (!open) {
    return (
      <Button variant="ghost" className="mt-4 w-full sm:w-auto" onClick={() => setOpen(true)}>
        <KeyRound size={17} aria-hidden />
        비밀번호 바꾸기
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-4 rounded-xl bg-paper p-4 ring-1 ring-hairline sm:p-5">
      <TextField
        label="지금 비밀번호"
        type="password"
        autoComplete="current-password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        error={submitted ? currentError : undefined}
      />
      <TextField
        label="새 비밀번호"
        type="password"
        autoComplete="new-password"
        hint="8자 이상"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        error={submitted ? nextError : undefined}
      />
      <TextField
        label="새 비밀번호 확인"
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={submitted ? confirmError : undefined}
      />
      {change.isError && (
        <p role="alert" className="text-sm text-error">
          {errorMessage(change.error)}
        </p>
      )}
      <div className="flex gap-2">
        <Button variant="ghost" className="flex-1" disabled={change.isPending} onClick={reset}>
          취소
        </Button>
        <Button type="submit" className="flex-1" loading={change.isPending}>
          비밀번호 바꾸기
        </Button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const child = useCurrentChild();
  const updateChild = useUpdateChild(child.id);
  const toast = useToast();
  const [name, setName] = useState(child.name);
  const [birthDate, setBirthDate] = useState(child.birthDate ?? "");
  const [gender, setGender] = useState<ChildGender | null>(child.gender);
  const [profile, setProfile] = useState<ChildProfile>(toProfileForm(child.profile));
  const updateProfile = useUpdateChild(child.id);
  const profileDirty = !sameProfile(profile, child.profile);

  const [appearance, setAppearance] = useState<ChildAppearance>(toAppearanceForm(child.appearance));
  const updateAppearance = useUpdateChild(child.id);
  const createCharacter = useCreateCharacter(child.id);
  const appearanceDirty = !sameAppearance(appearance, child.appearance);
  const styles = useStyleCharacters(child);
  const drawing = isCharacterDrawing(child) || styles.phase === "making";
  const redrawPending = updateAppearance.isPending || createCharacter.isPending;

  // 바뀐 생김새를 저장한 뒤 그 모습으로 새로 그린다. 결과는 위 캐릭터 목록에 나타난다.
  const redraw = async () => {
    if (redrawPending) return;
    try {
      if (appearanceDirty) {
        await updateAppearance.mutateAsync({ appearance: isAppearanceEmpty(appearance) ? null : appearance });
      }
      await createCharacter.mutateAsync({ mode: "appearance" });
    } catch {
      // 오류는 아래에 표시한다.
    }
  };

  const saveProfile = () => {
    if (!profileDirty || updateProfile.isPending) return;
    updateProfile.mutate(
      { profile: isProfileEmpty(profile) ? null : profile },
      { onSuccess: () => toast.show("아이 소개를 저장했어요.") },
    );
  };

  const trimmed = name.trim();
  const nameError = trimmed.length === 0 ? "아이 이름을 알려 주세요." : undefined;
  const dirty = trimmed !== child.name || (birthDate || null) !== child.birthDate || gender !== child.gender;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (nameError || !dirty) return;
    updateChild.mutate(
      { name: trimmed, birthDate: birthDate || null, gender },
      { onSuccess: () => toast.show("아이 프로필을 저장했어요.") },
    );
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-10">
      <PageHeader eyebrow="설정" title="우리 아이와 계정" />

      <section className="rounded-xl bg-white p-5 ring-1 ring-hairline sm:p-7">
        <div className="flex items-center gap-4">
          <CharacterAvatar gender={child.gender} imageUrl={child.characterImageUrl} className="h-16 w-16" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-brown">{child.name}</h2>
            <p className="text-sm text-brown/55">동화 속 주인공 프로필</p>
          </div>
          <a
            href="#character"
            className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-ocean-deep ring-1 ring-hairline hover:bg-ocean-light"
          >
            캐릭터 바꾸기
          </a>
        </div>
        <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
          <TextField
            label="아이 이름"
            maxLength={20}
            value={name}
            onChange={(e) => setName(e.target.value)}
            hint="동화 속에서 불리는 이름이에요."
            error={nameError}
          />
          <CharacterPicker value={gender} onChange={setGender} />
          <TextField
            label="생일"
            type="date"
            max={todayString()}
            hint="나이에 맞는 모습으로 그리려면 캐릭터를 새로 그려 주세요."
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
          {updateChild.isError && dirty && (
            <p role="alert" className="text-sm text-error">
              {errorMessage(updateChild.error)}
            </p>
          )}
          <Button type="submit" size="lg" loading={updateChild.isPending} disabled={!dirty || !!nameError}>
            변경 내용 저장
          </Button>
          <p className="-mt-2 text-xs text-brown/45">이미 완성된 동화는 그대로 두고, 새로 만드는 동화부터 반영돼요.</p>
        </form>
      </section>

      <section id="character" className="mt-5 scroll-mt-20 rounded-xl bg-white p-5 ring-1 ring-hairline sm:p-7">
        <h2 className="text-lg font-bold text-brown">주인공 캐릭터</h2>
        <p className="mt-1 text-sm text-brown/55">
          지금까지 만든 캐릭터가 모두 여기 남아요. 눌러서 고른 캐릭터가 앞으로 만드는 동화의 주인공이 되고, 이미 만든 동화는 그대로예요.
        </p>
        <div className="mt-5">
          <CharacterVersions child={child} columns={3} deletable />
        </div>

        <div className="mt-8 border-t border-hairline pt-6">
          <h3 className="text-base font-bold text-brown">다른 사진으로 새 캐릭터 만들기</h3>
          <p className="mb-4 mt-1 text-sm text-brown/55">
            사진 한 장으로 세 가지 캐릭터를 함께 그린 뒤 마음에 드는 하나를 고르면 주인공이 바뀌어요. 세 가지 모두 위 보관함에 남아요.
            올린 사진은 캐릭터를 그린 뒤 바로 지워요.
          </p>
          <StyleCharacterMaker
            child={child}
            styles={styles}
            pickLabel="이 캐릭터를 주인공으로"
            onPicked={() => {
              toast.show("주인공 캐릭터를 바꿨어요.");
              styles.reset();
            }}
          />
        </div>

        <div className="mt-8 border-t border-hairline pt-6">
          <h3 className="text-base font-bold text-brown">사진 없이 생김새로 그리기</h3>
          <p className="mt-1 text-sm text-brown/55">생김새를 고치고 새로 그리면 고를 수 있는 캐릭터에 추가돼요.</p>
          <div className="mt-5">
            <AppearanceFields value={appearance} onChange={setAppearance} />
          </div>
          {(updateAppearance.isError || createCharacter.isError) && (
            <p role="alert" className="mt-4 text-sm text-error">
              {errorMessage(updateAppearance.error ?? createCharacter.error)}
            </p>
          )}
          <Button
            size="lg"
            className="mt-6 w-full"
            loading={redrawPending}
            disabled={drawing || !child.gender}
            onClick={() => void redraw()}
          >
            <Paintbrush size={17} aria-hidden />
            {drawing ? "그리는 중이에요" : "이 모습으로 새로 그리기"}
          </Button>
        </div>

        <p className="mt-3 text-center text-xs text-brown/45">캐릭터는 하루에 15장(사진 세 가지 묶음 다섯 번)까지 새로 만들 수 있어요.</p>
      </section>

      <section className="mt-5 rounded-xl bg-white p-5 ring-1 ring-hairline sm:p-7">
        <h2 className="text-lg font-bold text-brown">어떤 아이인가요</h2>
        <p className="mt-1 text-sm text-brown/55">고른 만큼만 새로 만드는 동화에 작은 디테일로 녹여 드려요.</p>
        <div className="mt-6">
          <ChildProfileFields childName={child.name} value={profile} onChange={setProfile} />
        </div>
        {updateProfile.isError && profileDirty && (
          <p role="alert" className="mt-4 text-sm text-error">
            {errorMessage(updateProfile.error)}
          </p>
        )}
        <Button
          size="lg"
          className="mt-6 w-full"
          loading={updateProfile.isPending}
          disabled={!profileDirty}
          onClick={saveProfile}
        >
          아이 소개 저장
        </Button>
      </section>

      <section className="mt-5 rounded-xl bg-white p-5 ring-1 ring-hairline sm:p-7">
        <h2 className="text-lg font-bold text-brown">기록 보관과 개인정보</h2>
        <ul className="mt-4 space-y-4 text-sm leading-relaxed">
          <li className="flex gap-3">
            <CloudCheck size={20} className="shrink-0 text-forest" aria-hidden />
            <div>
              <p className="font-semibold text-brown">기록은 계정에 저장돼요</p>
              <p className="text-brown/55">
                {USE_MOCK
                  ? "체험 버전에서는 이 브라우저에만 저장돼요. 브라우저 데이터를 지우면 함께 지워져요."
                  : "저장한 사진과 글은 서버에 보관돼 다른 기기에서도 그대로 볼 수 있어요."}
              </p>
            </div>
          </li>
          <li className="flex gap-3">
            <Lock size={20} className="shrink-0 text-ocean-deep" aria-hidden />
            <div>
              <p className="font-semibold text-brown">우리 가족만 볼 수 있어요</p>
              <p className="text-brown/55">기록과 동화는 공개되지 않고, 로그인한 계정에서만 열려요.</p>
            </div>
          </li>
          <li className="flex gap-3">
            <ShieldCheck size={20} className="shrink-0 text-sand-ink" aria-hidden />
            <div>
              <p className="font-semibold text-brown">아이 사진은 고른 경우에만 써요</p>
              <p className="text-brown/55">기록 사진은 기록을 보여줄 때만 쓰여요. 얼굴 사진 캐릭터를 만들 때 고른 사진은 캐릭터를 그린 직후 지워요.</p>
            </div>
          </li>
          {!USE_MOCK && (
            <li className="flex gap-3">
              <Info size={20} className="shrink-0 text-brown/60" aria-hidden />
              <div>
                <p className="font-semibold text-brown">동화는 AI로 만들어요</p>
                <p className="text-brown/55">
                  아이 이름, 아이 소개, 고른 기간의 기록 글을 AI가 읽고 글과 삽화를 지어요. 이 정보는 미국의 AI 서비스로 전송돼요.
                </p>
              </div>
            </li>
          )}
        </ul>
      </section>

      <section className="mt-5 rounded-xl bg-white p-5 ring-1 ring-hairline sm:p-7">
        <h2 className="text-lg font-bold text-brown">계정</h2>
        <p className="mt-1 text-sm text-brown/55">{user?.email}</p>
        <PasswordForm />
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Link
            to="/intro"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-white text-[15px] font-semibold text-brown ring-1 ring-hairline hover:bg-sand-light"
          >
            <Info size={17} aria-hidden />
            서비스 소개 보기
          </Link>
          <Link
            to="/privacy"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-white text-[15px] font-semibold text-brown ring-1 ring-hairline hover:bg-sand-light"
          >
            <ShieldCheck size={17} aria-hidden />
            개인정보 처리방침
          </Link>
          <Button variant="danger" className="flex-1" onClick={signOut}>
            <LogOut size={17} aria-hidden />
            로그아웃
          </Button>
        </div>
      </section>
    </div>
  );
}
