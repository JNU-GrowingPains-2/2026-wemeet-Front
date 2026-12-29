export type Weather = "sunny" | "cloudy" | "rainy" | "snowy";

export interface User {
  id: string;
  email: string;
  // 가입 시각(ISO). 홈의 "함께한 지 N일"은 이 날부터 센다.
  createdAt?: string | null;
}

// 동화 속 주인공 캐릭터. girl = 서아 캐릭터, boy = 도윤 캐릭터
export type ChildGender = "girl" | "boy";

// 온보딩에서 받는 아이 소개. 모두 선택 항목이고, 동화 글의 작은 디테일로 쓰인다.
export interface ChildProfile {
  personality: string[];
  likes: string[];
  family: string[];
  daycare: string | null;
  note: string | null;
}

// 주인공 캐릭터를 그릴 외모 특징
export interface ChildAppearance {
  hair: string | null;
  features: string[];
  note: string | null;
}

// none: 아직 없음, queued·processing: 그리는 중, ready: 완성, failed: 마지막 시도 실패
export type CharacterStatus = "none" | "queued" | "processing" | "ready" | "failed";

// appearance: 생김새로 그린 캐릭터, photo: 아이 얼굴 사진과 캐릭터 몸을 합친 캐릭터(예전 방식)
// vlm·facestyle·flux: 얼굴 사진 한 장으로 팀 모델이 그리는 세 방법 (방법 ①②③)
export type CharacterMode = "appearance" | "photo" | "vlm" | "facestyle" | "flux";
export type StyleCharacterMode = "vlm" | "facestyle" | "flux";

export interface CharacterVersion {
  id: string;
  mode: CharacterMode;
  imageUrl: string;
  createdAt: string;
}

// 방법마다 가장 최근 캐릭터 요청. 세 방법을 함께 그릴 때 방법별 진행·실패를 본다(서버 character_jobs).
export interface CharacterJob {
  // 완성되면 같은 id 의 캐릭터가 characters 에 생긴다
  id: string;
  mode: CharacterMode;
  status: Exclude<CharacterStatus, "none">;
  // failed 일 때 서버가 남긴 안내(얼굴 없음·흐림 등)
  errorMessage: string | null;
  createdAt: string;
}

export interface Child {
  id: string;
  name: string;
  birthDate: string | null; // YYYY-MM-DD
  gender: ChildGender | null;
  profile: ChildProfile | null;
  appearance: ChildAppearance | null;
  // 하나라도 그리는 중이면 queued·processing, 아니면 가장 최근 요청의 상태
  characterStatus: CharacterStatus;
  // 그리는 것이 없고 마지막 요청이 failed 일 때 서버가 남긴 안내(얼굴 없음·흐림 등)
  characterErrorMessage?: string | null;
  // 지금 쓰는 주인공 캐릭터 그림. 없으면 성별 기본 캐릭터를 쓴다.
  characterImageUrl: string | null;
  // 고를 수 있는 캐릭터(방식별 최신 1개씩)와 지금 쓰는 캐릭터
  characters: CharacterVersion[];
  selectedCharacterId: string | null;
  // 방법마다 가장 최근 요청, 최근 것부터. 예전 서버는 내려 주지 않는다.
  characterJobs?: CharacterJob[];
  // 아이의 말 대답 녹음을 남기는 데 보호자가 동의했는지
  voiceConsent?: boolean;
}

// 아이 목소리 모음의 녹음 하나. 대답으로 저장한 것만 남는다.
export interface VoiceRecording {
  id: string;
  storybookId: string;
  pageNo: number;
  transcript: string;
  audioUrl: string;
  createdAt: string;
}

export interface DiaryPhoto {
  id: string;
  url: string; // 표시용 URL (CloudFront 또는 목업 objectURL/dataURL)
}

export type PaperTheme = "lined" | "grid" | "dot" | "blossom" | "kraft";
export type PhotoFrame = "polaroid" | "tape" | "round";

// 일기 위에 붙이는 스티커. x는 종이 너비의 %, y는 종이 위쪽에서부터의 거리를 종이 너비의 %로 나타낸다.
export interface DiarySticker {
  id: string;
  kind: string;
  x: number;
  y: number;
  rotate: number;
  scale: number;
}

export interface DiaryDecoration {
  paper: PaperTheme;
  frame: PhotoFrame;
  stickers: DiarySticker[];
}

export interface DiaryEntry {
  id: string;
  childId: string;
  date: string; // YYYY-MM-DD, 아이별로 날짜당 1개
  text: string;
  weather: Weather | null;
  moodTag: string | null;
  photos: DiaryPhoto[];
  decoration: DiaryDecoration | null;
  createdAt: string;
  updatedAt: string;
}

export type StorybookStatus = "queued" | "processing" | "completed" | "failed";

export type QuestionKind = "가리키기" | "기분" | "예측" | "상상" | "떠올리기" | "내 이야기";

export interface StorybookPage {
  pageNo: number;
  text: string;
  imageUrl: string;
  // 이 쪽을 읽고 아이에게 묻는 질문. 예전에 만든 동화에는 없다.
  question?: string | null;
  questionKind?: QuestionKind | null;
  // 아이 대답을 받아 넓혀 줄 부모의 한마디 예시
  questionTip?: string | null;
  childAnswer?: string | null;
  // 아이의 대답에 도토가 건넨 한마디와 그 음성. 대답을 저장한 뒤 따로 만든다.
  dotoReply?: string | null;
  dotoReplyAudioUrl?: string | null;
  // 읽어 주기 음성(mp3). 만들기 전에는 없다.
  audioUrl?: string | null;
  // 도토가 이 쪽의 질문을 읽어 주는 음성. 책을 펼칠 때 makeDotoVoice 로 만든다.
  questionAudioUrl?: string | null;
  // 아이가 말로 한 대답의 녹음. 보호자가 녹음 보관에 동의했을 때만 있다.
  childAnswerAudioUrl?: string | null;
}

// 도토가 목소리로 건네는 정해진 말. hello: 표지, listen: 대답을 듣는 중, bye: 마지막 쪽
export interface DotoVoiceLine {
  id: "hello" | "listen" | "bye" | string;
  text: string;
  audioUrl: string | null;
}

export type StoryMode = "daily" | "fantasy";
export type StoryReaction = "loved" | "liked" | "meh";

// 체험판 설문. 모두 고르지 않아도 된다.
export type SurveyFeature =
  | "lookalike_character"
  | "real_episode"
  | "lesson"
  | "doto"
  | "narration"
  | "keepsake"
  | "period_book"
  | "library"
  | "print_book";
export interface SurveyAnswers {
  satisfaction: number | null;
  characterRating: "love" | "like" | "okay" | "meh" | "default" | null;
  storyFit: "good" | "bit_off" | "very_off" | null;
  childReaction: "loved" | "liked" | "meh" | "not_read" | null;
  wantedFeatures: SurveyFeature[];
  booksPerMonth: "one" | "two_four" | "weekly" | "unsure" | null;
  preferredPlan: "free" | "per_book" | "subscription" | "print" | null;
  comment: string | null;
  // 정식 출시 때 먼저 써 보기(첫 동화 3권 무료) 신청
  notifyLaunch: boolean;
}
export interface Survey extends SurveyAnswers {
  storybookId: string;
  updatedAt: string;
}

export interface StorybookSummary {
  id: string;
  childId: string;
  title: string | null; // 완성 전에는 null
  status: StorybookStatus;
  periodStart: string;
  periodEnd: string;
  parentMessage: string;
  lessonTag: string | null;
  themeTag?: string | null;
  storyMode?: StoryMode | null;
  coverImageUrl: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface Storybook extends StorybookSummary {
  pages: StorybookPage[]; // completed일 때만 채워짐
  // 다 읽고 아이와 나눌 질문. completed일 때만 채워지고, 없으면 빈 배열
  questions: string[];
  errorMessage: string | null;
  // 마지막 쪽에 싣는 부모의 편지. 예전 동화에는 없어서 부모 메시지를 대신 보여 준다.
  letter?: string | null;
  // questions 와 같은 순서. 적지 않은 대답은 빈 문자열
  childAnswers?: string[];
  reaction?: StoryReaction | null;
  readCount?: number;
  narrationVoice?: string | null;
  // 도토 목소리를 만들기 전에는 비어 있다. 그때는 화면의 문구를 그대로 쓴다.
  dotoLines?: DotoVoiceLine[];
}

export interface StorybookOptions {
  lessonTags: string[];
  themeTags: string[];
  storyModes: StoryMode[];
  voices: { id: string; label: string }[];
}

// 고른 기간의 기록이 동화 재료로 넉넉한지. 만들기 전에 보여 준다.
export interface StoryReadiness {
  diaryCount: number;
  textLength: number;
  photoCount: number;
  level: "empty" | "thin" | "ok" | "rich";
  hints: string[];
  questions: string[];
}
