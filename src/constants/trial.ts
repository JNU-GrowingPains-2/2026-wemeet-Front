// 체험판: 아이에게 있었던 일 하나로 기본 캐릭터(서아·도윤) 동화를 만들어 보고 설문을 남긴다.
// 서버도 TRIAL_MODE 로 같은 규칙을 지킨다(닮은 캐릭터 잠금, 하루짜리 동화만, 아이당 권수 한도).
import type { SurveyFeature } from "../types";

export const TRIAL_MODE = import.meta.env.VITE_TRIAL_MODE === "true";
export const TRIAL_BOOKS_PER_CHILD = Number(import.meta.env.VITE_TRIAL_BOOKS_PER_CHILD ?? 1) || 1;

export const TRIAL_TEXT_MIN = 10;
export const TRIAL_TEXT_MAX = 500;

// 정식 버전에서 열리는 기능. 체험판 화면에서는 잠가 두고 미리 보여 준다.
export const LOCKED_FEATURES = {
  diary: {
    title: "하루하루 쌓이는 기록",
    body: "사진, 날씨, 기분과 함께 그날을 남겨 두면 일주일, 한 달의 이야기가 한 권으로 엮여요.",
  },
  library: {
    title: "언제든 다시 꺼내 읽는 서재",
    body: "만든 동화가 책장에 모여요. 몇 년 뒤에도 그날의 목소리와 함께 다시 펼쳐 볼 수 있어요.",
  },
  doto: {
    title: "다람쥐 도토와 함께 읽기",
    body: "도토가 목소리로 아이 이름을 부르며 질문하고, 아이가 말로 대답하면 맞장구쳐요. 읽어 주기 목소리도 함께 열려요.",
  },
  more: {
    title: "여러 날을 엮은 긴 동화",
    body: "3일, 7일, 한 달처럼 기간을 골라 아이의 한 주가 하나의 이야기가 되게 만들어요.",
  },
} as const;

export type LockedFeature = keyof typeof LOCKED_FEATURES;

// 설문에서 고르는 정식 버전 기능
export const SURVEY_FEATURES: { value: SurveyFeature; label: string }[] = [
  { value: "period_book", label: "기간 동화" },
  { value: "doto", label: "도토와 읽기" },
  { value: "narration", label: "읽어 주기" },
  { value: "library", label: "서재" },
  { value: "print_book", label: "실물 그림책" },
];

// 설문의 '끌리는 방식' 가격. 아직 정하지 않은 것은 null 로 두고 "가격 미정"으로 보인다.
export const PLAN_PRICES = {
  perBook: "권당 1,900원",
  subscription: "월 5,900원",
  subscriptionBooks: 4,
  print: null as string | null,
};
