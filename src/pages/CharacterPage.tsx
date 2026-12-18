import { Link, useNavigate } from "react-router-dom";
import { Paintbrush } from "lucide-react";
import { errorMessage } from "../api";
import { useCurrentChild } from "../auth/authContext";
import AuthLayout from "../components/Auth/AuthLayout";
import CharacterVersions from "../components/Character/CharacterVersions";
import StyleCharacterMaker from "../components/Character/StyleCharacterMaker";
import { isCharacterDrawing } from "../components/Character/characterModes";
import Button from "../components/common/Button";
import { useCreateCharacter } from "../hooks/useAccount";
import { useStyleCharacters } from "../hooks/useStyleCharacters";
import { brandArt } from "../assets/art";
import { nameForms } from "../utils/korean";

// 가입 직후 주인공 캐릭터를 만드는 화면.
// 사진 1장 → 세 방법(①②③)으로 그리기 → 하나 골라 주인공으로 정하기. 사진을 원치 않으면 생김새 캐릭터로 시작한다.
export default function CharacterPage() {
  const navigate = useNavigate();
  const child = useCurrentChild();
  const styles = useStyleCharacters(child);
  const createCharacter = useCreateCharacter(child.id);
  const forms = nameForms(child.name);
  const drawing = isCharacterDrawing(child);
  const hasCharacter = child.characters.length > 0;
  const goHome = () => navigate("/", { replace: true });

  const header = {
    photo: {
      title: `${forms.를} 닮은 주인공을 만들어요`,
      description: "아이 사진 한 장으로 세 가지 방법의 캐릭터를 함께 그려요. 마음에 드는 하나를 고르면 동화의 주인공이 돼요.",
    },
    making: {
      title: `${forms.의} 캐릭터를 그리고 있어요`,
      description: "세 가지 방법으로 차례로 그리고 있어요. 다 그려지면 나란히 보여 드릴게요.",
    },
    pick: {
      title: "마음에 드는 캐릭터를 골라 주세요",
      description: "고른 캐릭터가 앞으로 만드는 모든 동화의 주인공이 돼요.",
    },
  }[styles.phase];

  return (
    <AuthLayout title={header.title} description={header.description} illustration={brandArt.welcome}>
      <StyleCharacterMaker child={child} styles={styles} onPicked={goHome} pickLabel={`이 캐릭터로 ${forms.의} 하루 시작하기`} />

      {/* 사진을 원치 않는 부모를 위한 대안: 온보딩에서 알려 준 생김새로 그린 캐릭터 */}
      {styles.phase === "photo" && (
        <section className="mt-10 border-t border-hairline pt-6">
          <h2 className="text-sm font-bold text-brown">사진 없이 시작하기</h2>
          <p className="mt-1 text-xs leading-relaxed text-brown/55">
            사진을 보내고 싶지 않다면, 알려 주신 생김새로 그린 캐릭터로 시작할 수 있어요. 사진 캐릭터는 나중에 설정에서도 만들 수 있어요.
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
          <p className="mt-3 text-center text-xs text-brown/45">캐릭터는 하루에 5번까지 새로 만들 수 있어요.</p>
        </section>
      )}
    </AuthLayout>
  );
}
