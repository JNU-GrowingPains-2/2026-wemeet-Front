import { useNavigate } from "react-router-dom";
import { useCurrentChild } from "../auth/authContext";
import CharacterStudio from "../components/Character/CharacterStudio";
import Brand from "../components/layout/Brand";
import { useStyleCharacters } from "../hooks/useStyleCharacters";
import { nameForms } from "../utils/korean";
import PhotoPromise from "../components/Character/PhotoPromise";
import { CHARACTER_NAMES } from "../assets/art";
import { TRIAL_MODE } from "../constants/trial";

// 가입 직후 주인공 캐릭터를 만드는 화면.
// 사진 1장 → 세 가지 캐릭터 그리기 → 크게 세 명 중 하나 골라 주인공으로 정하기.
export default function CharacterPage() {
  const navigate = useNavigate();
  const child = useCurrentChild();
  const styles = useStyleCharacters(child);
  const forms = nameForms(child.name);
  const goHome = () => navigate("/", { replace: true });

  return (
    <div className="min-h-screen bg-canvas pb-safe">
      <div className="mx-auto max-w-5xl px-5 pt-5 sm:px-8">
        <Brand to="/intro" />
      </div>
      <CharacterStudio
        child={child}
        styles={styles}
        onPicked={goHome}
        pickLabel={TRIAL_MODE ? `이 캐릭터로 ${forms.의} 동화 만들러 가기` : `이 캐릭터로 ${forms.의} 기록 시작하기`}
      />
      {TRIAL_MODE && (
        <div className="mx-auto max-w-3xl px-5 pb-16 sm:px-8">
          <h2 className="mb-3 text-sm font-semibold text-forest">아이 사진은 이렇게 지켜요</h2>
          <PhotoPromise />
          <p className="mt-8 text-center text-sm text-brown/60">
            사진이 지금 없나요?{" "}
            <button type="button" onClick={goHome} className="min-h-11 font-semibold text-sand-ink underline underline-offset-4">
              기본 캐릭터({CHARACTER_NAMES[child.gender ?? "girl"]})로 먼저 동화 만들기
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
