// 개인정보 처리방침에 들어가는 운영 정보. 정식 운영 전에 실제 값으로 채운다.
export const PRIVACY_POLICY = {
  serviceName: "하루동화",
  operator: "성장통",
  officerName: "성장통 개인정보 담당자",
  contactEmail: "whdgml9404@gmail.com",
  effectiveDate: "2026년 12월 24일",
} as const;

// 동화 생성을 위해 개인정보가 국외로 이전되는 곳. 생성기 구성이 바뀌면 함께 고친다.
export const OVERSEAS_TRANSFERS = [
  {
    company: "OpenAI, L.L.C.",
    country: "미국",
    contact: "privacy@openai.com",
    purpose: "주인공 캐릭터, 동화 글과 삽화 생성, 읽어 주기 음성, 아이의 대답 받아쓰기와 길잡이 도토의 대답",
    items: "아이 이름, 주인공 성별, 나이, 생김새, 아이 소개, 주인공 캐릭터 그림, 부모님이 쓴 메시지와 교훈 태그, 고른 기간의 기록 글·날씨·기분, 사진에서 읽은 아이의 외형 설명 글(사진 캐릭터의 한 방식에서만, 사진 자체는 보내지 않음), 동화 본문과 질문, 아이의 대답(글), 마이크로 녹음한 아이의 대답 음성(받아쓰기를 누를 때만 보내며, 운영자 서버에는 보호자가 녹음 보관에 동의한 경우에만 최대 1년 보관)",
  },
  {
    company: "RunPod, Inc.",
    country: "미국",
    contact: "https://www.runpod.io",
    purpose: "하루동화 캐릭터 AI 모델을 돌리는 GPU 서버 운영(처리위탁)",
    items: "캐릭터를 그릴 아이 사진(학습에 쓰지 않으며 캐릭터를 그린 직후 삭제)",
  },
  {
    company: "Anthropic, PBC",
    country: "미국",
    contact: "privacy@anthropic.com",
    purpose: "동화 글 생성 (해당 서비스를 쓰는 경우)",
    items: "아이 이름, 주인공 성별, 나이, 아이 소개, 부모님이 쓴 메시지와 교훈 태그, 고른 기간의 기록 글·날씨·기분",
  },
] as const;
