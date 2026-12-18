// API 함수의 입력 타입 (camelCase). 실제 구현과 목업 구현이 함께 쓴다.
import type { CharacterMode, Child, ChildAppearance, ChildGender, ChildProfile, DiaryDecoration, StoryMode, StoryReaction, User, Weather } from "../types";

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface SignupInput extends Credentials {
  // 개인정보 수집·이용과 국외 이전(AI 동화 생성) 필수 동의를 모두 했는지
  agreeToTerms: boolean;
}

export interface AuthResult {
  accessToken: string;
  // 15분짜리 액세스 토큰을 이어 가는 토큰. 쓸 때마다 서버가 새로 바꾼다.
  refreshToken?: string | null;
  expiresIn?: number;
  user: User;
}

export interface MeResult {
  user: User;
  children: Child[];
}

export interface ChildInput {
  name: string;
  birthDate?: string | null;
  gender?: ChildGender | null;
  profile?: ChildProfile | null;
  appearance?: ChildAppearance | null;
}

export interface CharacterInput {
  mode: CharacterMode;
  // appearance 가 아닌 방식: uploadPhoto 로 올린 얼굴 사진(한 번 쓰면 서버가 지운다)과 AI 전송 동의
  facePhotoId?: string;
  faceConsent?: boolean;
}

export interface SaveDiaryInput {
  text: string;
  weather?: Weather | null;
  moodTag?: string | null;
  photoIds: string[];
  decoration?: DiaryDecoration | null;
}

export interface UploadedPhoto {
  photoId: string;
}

export interface CreateStorybookInput {
  periodStart: string;
  periodEnd: string;
  parentMessage: string;
  lessonTag?: string | null;
  // 아래는 모두 선택 항목이다. 보내지 않으면 서버가 정한다.
  themeTag?: string | null;
  storyMode?: StoryMode | null;
  extraDetails?: string | null;
  // 기록 사진을 AI로 보내 장소와 사물을 읽어도 된다는 부모 동의
  usePhotos?: boolean;
}

// 읽은 뒤 남기는 것. 보낸 항목만 바뀐다.
export interface StorybookFeedbackInput {
  reaction?: StoryReaction | null;
  answers?: string[];
}
