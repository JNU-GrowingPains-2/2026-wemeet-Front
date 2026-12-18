import type { CharacterMode, Child, StyleCharacterMode } from "../../types";

// 얼굴 사진 한 장으로 함께 만드는 세 방법. 이름과 설명은 발표자료(AI 이미지 ① 맞춤형 캐릭터)의 표현을 따른다.
export const STYLE_MODES: StyleCharacterMode[] = ["vlm", "facestyle", "flux"];

export const STYLE_MODE_INFO: Record<StyleCharacterMode, { badge: string; how: string }> = {
  vlm: { badge: "방법 ①", how: "사진을 글로 옮겨 그리는 방식" },
  facestyle: { badge: "방법 ②", how: "얼굴과 그림체를 따로 배워 합치는 방식" },
  flux: { badge: "방법 ③", how: "사진을 그림으로 바꾸는 법을 배운 방식" },
};

export const CHARACTER_MODE_LABEL: Record<CharacterMode, { title: string; hint: string }> = {
  appearance: { title: "생김새로 그린 캐릭터", hint: "알려 주신 나이와 생김새로 그렸어요" },
  photo: { title: "얼굴 사진 캐릭터", hint: "아이 얼굴에 그림책 몸을 입혔어요" },
  vlm: { title: "VLM 외형 분석 기반 생성", hint: "눈에 띄는 외형을 놓치지 않는 캐릭터" },
  facestyle: { title: "얼굴 특징 조건부 생성", hint: "닮음과 그림체의 균형을 맞춘 캐릭터" },
  flux: { title: "맞춤 화풍 학습 기반 생성", hint: "닮음을 살린 자체 화풍의 캐릭터" },
};

export const isCharacterDrawing = (child: Child) =>
  child.characterStatus === "queued" || child.characterStatus === "processing";
