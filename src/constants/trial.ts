// 체험판: 하루 이야기 하나로 기본 캐릭터(서아·도윤) 동화를 만들어 보고 설문을 남긴다.
// 서버도 TRIAL_MODE 로 같은 규칙을 지킨다(닮은 캐릭터 잠금, 하루짜리 동화만, 아이당 권수 한도).
import type { SurveyFeature } from "../types";

export const TRIAL_MODE = import.meta.env.VITE_TRIAL_MODE === "true";
export const TRIAL_BOOKS_PER_CHILD = Number(import.meta.env.VITE_TRIAL_BOOKS_PER_CHILD ?? 2) || 2;

export const TRIAL_TEXT_MIN = 10;
export const TRIAL_TEXT_MAX = 500;

// 정식 버전에서 열리는 기능. 체험판 화면에서는 잠가 두고 미리 보여 준다.
export const LOCKED_FEATURES = {
  lookalike: {
    title: "우리 아이를 닮은 주인공",
    body: "아이 사진 한 장이면 아이를 꼭 닮은 캐릭터가 그려지고, 그 캐릭터가 모든 동화의 주인공이 돼요.",
  },
  diary: {
    title: "하루하루 쌓이는 기록",
    body: "사진, 날씨, 기분과 함께 그날을 남겨 두면 일주일, 한 달의 이야기가 한 권으로 엮여요.",
  },
  library: {
    title: "언제든 다시 꺼내 읽는 서재",
    body: "만든 동화가 책장에 모여요. 몇 년 뒤에도 그날의 목소리와 함께 다시 펼쳐 볼 수 있어요.",
  },
  more: {
    title: "여러 날을 엮은 긴 동화",
    body: "3일, 7일, 한 달처럼 기간을 골라 아이의 한 주가 하나의 이야기가 되게 만들어요.",
  },
} as const;

export type LockedFeature = keyof typeof LOCKED_FEATURES;

export const SURVEY_FEATURES: { value: SurveyFeature; label: string }[] = [
  { value: "lookalike_character", label: "아이를 닮은 주인공" },
  { value: "real_episode", label: "실제 있었던 일로 만든 이야기" },
  { value: "lesson", label: "교훈·메시지를 담은 동화" },
  { value: "doto", label: "도토와 묻고 답하며 읽기" },
  { value: "narration", label: "소리 내어 읽어 주기" },
  { value: "keepsake", label: "추억으로 오래 남겨 두기" },
];
