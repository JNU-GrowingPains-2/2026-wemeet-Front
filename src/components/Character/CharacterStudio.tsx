import type { ReactNode } from "react";
import type { StyleCharacters } from "../../hooks/useStyleCharacters";
import type { Child } from "../../types";
import { nameForms } from "../../utils/korean";
import StyleCharacterMaker from "./StyleCharacterMaker";

interface Props {
  child: Child;
  styles: StyleCharacters;
  onPicked: (characterId: string) => void;
  pickLabel: string;
  bottomNav?: boolean;
  // 사진 고르기 단계에서만 아래에 보여 줄 것(사진 없이 시작하기 등)
  photoFooter?: ReactNode;
}

// 캐릭터 만들기 전용 넓은 화면. 단계마다 제목이 바뀌고, 고르기에서는 큰 캐릭터 세 명이 나란히 나온다.
export default function CharacterStudio({ child, styles, onPicked, pickLabel, bottomNav = false, photoFooter }: Props) {
  const forms = nameForms(child.name);
  const header = {
    photo: {
      eyebrow: "캐릭터 만들기",
      title: `${forms.를} 닮은 주인공을 만들어요`,
      description: "아이 사진 한 장으로 세 가지 캐릭터를 그려 드려요. 마음에 드는 하나를 고르면 동화의 주인공이 돼요.",
    },
    making: {
      eyebrow: "그리는 중",
      title: `${forms.의} 캐릭터를 그리고 있어요`,
      description: "세 가지 캐릭터를 차례로 그리고 있어요. 다 그려지면 크게 나란히 보여 드릴게요.",
    },
    pick: {
      eyebrow: "고르기",
      title: "마음에 드는 캐릭터를 선택해 주세요",
      description: "고른 캐릭터가 앞으로 만드는 모든 동화의 주인공이 돼요.",
    },
  }[styles.phase];

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-6 sm:px-8 sm:py-10">
      <header className="mx-auto mb-7 max-w-2xl text-center sm:mb-10">
        <p className="text-sm font-semibold text-sand-ink">{header.eyebrow}</p>
        <h1 className="mt-1.5 font-display text-[28px] leading-snug text-brown sm:text-[36px]">{header.title}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-brown/60">{header.description}</p>
      </header>
      <StyleCharacterMaker child={child} styles={styles} onPicked={onPicked} pickLabel={pickLabel} bottomNav={bottomNav} />
      {styles.phase === "photo" && photoFooter}
    </div>
  );
}
