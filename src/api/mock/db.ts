// 목업 API가 쓰는 localStorage 저장소. 새로고침해도 데이터가 유지된다.
import { ApiError } from "../client";
import type { CharacterJob, CharacterMode, StyleCharacterMode, ChildAppearance, ChildGender, ChildProfile, DiaryDecoration, Weather, StoryMode, StoryReaction, Survey } from "../../types";

const DB_KEY = "harudonghwa.mock.db.v2";

export interface MockUser {
  id: string;
  email: string;
  password: string;
  createdAt?: string;
}

export interface MockChild {
  id: string;
  voiceConsent?: boolean;
  userId: string;
  name: string;
  birthDate: string | null;
  gender: ChildGender | null;
  profile?: ChildProfile | null;
  appearance?: ChildAppearance | null;
  // 목업 얼굴 사진 캐릭터를 만든 시각과 지금 고른 캐릭터 방식
  photoCharacterAt?: string | null;
  selectedMode?: CharacterMode;
  // 예전 목업 데이터: 얼굴 사진 세 방법으로 완성한 캐릭터, 방법마다 최신 1개. 지금은 characterHistory 를 쓴다.
  styleCharacters?: Partial<Record<StyleCharacterMode, MockStyleCharacter>>;
  // 서버처럼 완성한 캐릭터를 모두 남긴다(오래된 것부터). 지운 것은 빠진다.
  characterHistory?: MockHistoryCharacter[];
  // 지금 주인공으로 고른 캐릭터 id. 없으면 가장 최근 캐릭터
  selectedCharacterId?: string | null;
  // 부모가 지운 기본 캐릭터(생김새·얼굴 사진) id
  hiddenCharacterIds?: string[];
  // 그리고 있는 캐릭터. 서버처럼 사진 세 방법은 함께 그리고, 같은 방법은 하나씩만 그린다.
  characterJobs?: MockCharacterJob[];
  // 방법마다 가장 최근 요청의 결과(서버 character_jobs). 그리는 중인 것은 characterJobs 에 있다.
  characterJobLog?: CharacterJob[];
  // 예전 목업 데이터: 그리던 캐릭터 하나와 마지막 실패 안내. 읽을 때 characterJobs 로 옮긴다.
  characterJob?: MockCharacterJob | null;
  characterFailure?: string | null;
}

export interface MockStyleCharacter {
  id: string;
  imageUrl: string;
  createdAt: string;
}

export interface MockHistoryCharacter extends MockStyleCharacter {
  mode: StyleCharacterMode;
}

export interface MockCharacterJob {
  id: string;
  mode: StyleCharacterMode;
  createdAt: string;
  // 이 시각까지는 queued, readyAt 까지는 processing 으로 보인다(ms)
  startAt: number;
  readyAt: number;
  imageUrl: string | null;
  rejectMessage: string | null;
}

export interface MockDiary {
  id: string;
  childId: string;
  date: string;
  text: string;
  weather: Weather | null;
  moodTag: string | null;
  photoIds: string[];
  decoration: DiaryDecoration | null;
  createdAt: string;
  updatedAt: string;
}

// url은 dataURL이거나, 번들 예시 사진을 가리키는 "art:<key>" 형식이다.
export interface MockPhoto {
  id: string;
  userId: string;
  url: string;
  // 올린 파일 이름. 목업 캐릭터가 이름으로 거절 사례(noface 등)를 흉내 낸다.
  name?: string;
}

export interface MockStorybook {
  id: string;
  childId: string;
  periodStart: string;
  periodEnd: string;
  parentMessage: string;
  lessonTag: string | null;
  createdAt: string;
  // 생성 작업이 시작된 시각과 시도 횟수. 재시도하면 갱신된다.
  startedAt: string;
  attempt: number;
  themeTag?: string | null;
  storyMode?: StoryMode | null;
  extraDetails?: string | null;
  // 쪽 번호별 아이 대답과, 다 읽은 뒤 질문의 대답
  pageAnswers?: Record<number, string>;
  dotoReplies?: Record<number, string>;
  childAnswers?: string[];
  reaction?: StoryReaction | null;
  readCount?: number;
  narrationVoice?: string | null;
}

export interface MockDb {
  users: MockUser[];
  children: MockChild[];
  diaries: MockDiary[];
  photos: MockPhoto[];
  storybooks: MockStorybook[];
  surveys?: Survey[];
}

function emptyDb(): MockDb {
  return { users: [], children: [], diaries: [], photos: [], storybooks: [] };
}

let cache: MockDb | null = null;

export function loadDb(): MockDb {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(DB_KEY);
    cache = raw ? { ...emptyDb(), ...(JSON.parse(raw) as Partial<MockDb>) } : emptyDb();
  } catch {
    cache = emptyDb();
  }
  return cache;
}

export function saveDb(db: MockDb) {
  cache = db;
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    throw new ApiError(507, "STORAGE_FULL", "브라우저 저장 공간이 부족해요. 사진 수를 줄여 주세요.");
  }
}

export function resetMockDb() {
  cache = emptyDb();
  try {
    localStorage.removeItem(DB_KEY);
  } catch {
    // 무시
  }
}

export function newId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}_${random}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
