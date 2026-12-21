import { useNavigate } from "react-router-dom";
import { useCurrentChild } from "../auth/authContext";
import CharacterStudio from "../components/Character/CharacterStudio";
import Brand from "../components/layout/Brand";
import { useStyleCharacters } from "../hooks/useStyleCharacters";
import { nameForms } from "../utils/korean";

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
        pickLabel={`이 캐릭터로 ${forms.의} 하루 시작하기`}
      />
    </div>
  );
}
