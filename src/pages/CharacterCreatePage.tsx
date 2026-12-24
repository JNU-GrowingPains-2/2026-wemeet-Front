import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useCurrentChild } from "../auth/authContext";
import CharacterStudio from "../components/Character/CharacterStudio";
import { useToast } from "../components/common/toastContext";
import { useStyleCharacters } from "../hooks/useStyleCharacters";
import PhotoPromise from "../components/Character/PhotoPromise";
import { TRIAL_MODE } from "../constants/trial";

// 언제든 다른 사진으로 새 캐릭터를 만드는 전용 화면(/characters/new).
// 만든 캐릭터는 모두 보관함(설정)에 남고, 여기서 고른 것이 주인공이 된다.
export default function CharacterCreatePage() {
  const navigate = useNavigate();
  const child = useCurrentChild();
  const styles = useStyleCharacters(child);
  const toast = useToast();

  return (
    <div>
      <div className="mx-auto max-w-5xl px-5 pt-4 sm:px-8">
        <Link
          to="/settings#character"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg pr-3 text-sm font-semibold text-brown/60 hover:text-brown"
        >
          <ChevronLeft size={18} aria-hidden />
          캐릭터 보관함
        </Link>
      </div>
      <CharacterStudio
        child={child}
        styles={styles}
        bottomNav
        pickLabel="이 캐릭터를 주인공으로"
        onPicked={() => {
          toast.show("주인공 캐릭터를 바꿨어요. 세 캐릭터 모두 보관함에 남아 있어요.");
          navigate(TRIAL_MODE ? "/" : "/settings#character");
        }}
      />
      {TRIAL_MODE && (
        <div className="mx-auto max-w-3xl px-5 pb-16 sm:px-8">
          <h2 className="mb-3 text-sm font-semibold text-forest">아이 사진은 이렇게 지켜요</h2>
          <PhotoPromise />
        </div>
      )}
    </div>
  );
}
