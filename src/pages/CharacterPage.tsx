import { Link, useNavigate } from "react-router-dom";
import { Paintbrush } from "lucide-react";
import { errorMessage } from "../api";
import { useCurrentChild } from "../auth/authContext";
import CharacterStudio from "../components/Character/CharacterStudio";
import CharacterVersions from "../components/Character/CharacterVersions";
import { isCharacterDrawing } from "../components/Character/characterModes";
import Button from "../components/common/Button";
import Brand from "../components/layout/Brand";
import { useCreateCharacter } from "../hooks/useAccount";
import { useStyleCharacters } from "../hooks/useStyleCharacters";
import { nameForms } from "../utils/korean";

// 가입 직후 주인공 캐릭터를 만드는 화면.
// 사진 1장 → 세 가지 캐릭터 그리기 → 크게 세 명 중 하나 골라 주인공으로 정하기. 사진을 원치 않으면 생김새 캐릭터로 시작한다.
export default function CharacterPage() {
  const navigate = useNavigate();
  const child = useCurrentChild();
  const styles = useStyleCharacters(child);
  const createCharacter = useCreateCharacter(child.id);
  const forms = nameForms(child.name);
  const drawing = isCharacterDrawing(child);
  const hasCharacter = child.characters.length > 0;
  const goHome = () => navigate("/", { replace: true });

  // 사진을 원치 않는 부모를 위한 대안: 온보딩에서 알려 준 생김새로 그린 캐릭터
  const withoutPhoto = (
    <section className="mx-auto mt-12 max-w-xl border-t border-hairline pt-7">
      <h2 className="text-base font-bold text-brown">사진 없이 시작하기</h2>
      <p className="mt-1 text-sm leading-relaxed text-brown/55">
        사진을 보내고 싶지 않다면, 알려 주신 생김새로 그린 캐릭터로 시작할 수 있어요. 사진 캐릭터는 나중에 언제든 만들 수 있어요.
      </p>
      <div className="mt-4">
        <CharacterVersions child={child} />
      </div>
      {createCharacter.isError && (
        <p role="alert" className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-brown">
          {errorMessage(createCharacter.error)}
        </p>
      )}
      <Button variant="secondary" size="lg" className="mt-5 w-full" disabled={!hasCharacter} onClick={goHome}>
        {hasCharacter ? "고른 캐릭터로 시작하기" : "생김새 캐릭터가 다 그려지면 시작할 수 있어요"}
      </Button>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <Button
          variant="ghost"
          className="flex-1"
          loading={createCharacter.isPending}
          disabled={drawing || child.characterStatus === "none"}
          onClick={() => createCharacter.mutate({ mode: "appearance" })}
        >
          <Paintbrush size={16} aria-hidden />
          생김새로 다시 그리기
        </Button>
        <Link
          to="/settings#character"
          className="flex min-h-12 flex-1 items-center justify-center rounded-lg text-[15px] font-semibold text-brown/70 hover:bg-sand-light"
        >
          생김새 고치기
        </Link>
      </div>
      <p className="mt-3 text-center text-xs text-brown/45">캐릭터는 하루에 15장(사진 세 가지 묶음 다섯 번)까지 새로 만들 수 있어요.</p>
    </section>
  );

  return (
    <div className="min-h-screen bg-canvas pb-safe">
      <div className="mx-auto max-w-5xl px-5 pt-5 sm:px-8">
        <Brand to="/intro" />
      </div>
      <CharacterStudio
        child={child}
        styles={styles}
        onPicked={goHome}
        pickLabel={`이 캐릭터로 ${forms.의} 하루 시작하기`}
        photoFooter={withoutPhoto}
      />
    </div>
  );
}
