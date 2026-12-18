import type { CharacterMode, Child, StyleCharacterMode } from "../../types";

// 얼굴 사진 한 장으로 함께 만드는 세 방법(vlm·facestyle·flux). 화면에는 기술 이름 없이 "캐릭터 1·2·3"으로만 보여 준다.
export const STYLE_MODES: StyleCharacterMode[] = ["vlm", "facestyle", "flux"];

export const STYLE_MODE_NAME: Record<StyleCharacterMode, string> = {
  vlm: "캐릭터 1",
  facestyle: "캐릭터 2",
  flux: "캐릭터 3",
};

export const CHARACTER_MODE_LABEL: Record<CharacterMode, { title: string; hint: string }> = {
  appearance: { title: "생김새로 그린 캐릭터", hint: "알려 주신 나이와 생김새로 그렸어요" },
  photo: { title: "얼굴 사진 캐릭터", hint: "아이 얼굴에 그림책 몸을 입혔어요" },
  vlm: { title: "사진 캐릭터 1", hint: "아이 사진으로 그렸어요" },
  facestyle: { title: "사진 캐릭터 2", hint: "아이 사진으로 그렸어요" },
  flux: { title: "사진 캐릭터 3", hint: "아이 사진으로 그렸어요" },
};

export const isCharacterDrawing = (child: Child) =>
  child.characterStatus === "queued" || child.characterStatus === "processing";
