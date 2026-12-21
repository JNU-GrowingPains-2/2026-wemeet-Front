// 개인정보 처리방침에 들어가는 운영 정보. 정식 운영 전에 실제 값으로 채운다.
export const PRIVACY_POLICY = {
  serviceName: "하루동화",
  operator: "[운영 주체 이름]",
  officerName: "[개인정보 보호책임자 이름]",
  contactEmail: "[문의 이메일]",
  effectiveDate: "[시행일]",
} as const;

// 동화 생성을 위해 개인정보가 국외로 이전되는 곳. 생성기 구성이 바뀌면 함께 고친다.
export const OVERSEAS_TRANSFERS = [
  {
    company: "OpenAI, L.L.C.",
    country: "미국",
    contact: "privacy@openai.com",
    purpose: "주인공 캐릭터, 동화 글과 삽화 생성, 읽어 주기 음성, 아이의 대답 받아쓰기와 길잡이 도토의 대답",
    items: "아이 이름, 주인공 성별, 나이, 생김새, 아이 소개, 주인공 캐릭터 그림, 부모님이 쓴 메시지와 교훈 태그, 고른 기간의 기록 글·날씨·기분, 얼굴 사진(얼굴 사진 캐릭터를 고르고 동의한 경우에만), 동화 본문과 질문, 아이의 대답(글), 마이크로 녹음한 아이의 대답 음성(받아쓰기를 누를 때만 보내며, 받아쓴 뒤 운영자 서버에는 저장하지 않음)",
  },
  {
    company: "Anthropic, PBC",
    country: "미국",
    contact: "privacy@anthropic.com",
    purpose: "동화 글 생성 (해당 서비스를 쓰는 경우)",
    items: "아이 이름, 주인공 성별, 나이, 아이 소개, 부모님이 쓴 메시지와 교훈 태그, 고른 기간의 기록 글·날씨·기분",
  },
] as const;
