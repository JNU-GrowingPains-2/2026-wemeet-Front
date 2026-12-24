import type { ChildrenApi } from "../children";
import type { CharacterJob, CharacterStatus, CharacterVersion, Child, ChildAppearance, ChildGender, ChildProfile, StyleCharacterMode } from "../../types";
import { characterArt } from "../../assets/art";
import { loadDb, newId, saveDb, type MockCharacterJob, type MockChild } from "./db";
import { fail, requireChild, requireUser, simulateNetwork } from "./util";
import { TRIAL_MODE } from "../../constants/trial";

const STYLE_MODES: StyleCharacterMode[] = ["vlm", "facestyle", "flux"];
const isStyleMode = (mode: string): mode is StyleCharacterMode => (STYLE_MODES as string[]).includes(mode);

// 목업에서는 캐릭터를 새로 그리지 않고, 고른 성별의 기본 캐릭터를 완성된 캐릭터로 보여 준다.
// 얼굴 사진 캐릭터는 실제로 그리지 않고 기본 캐릭터의 얼굴 그림으로 대신한다.
// 세 방법(vlm·facestyle·flux)은 기본 캐릭터에 방법마다 다른 배경·색감을 입힌 그림으로 대신하고, 서버처럼 함께 그려
// 몇 초 걸려 완성된다.
export const toChild = (child: MockChild): Child => {
  const { id, name, birthDate, gender, profile, appearance, photoCharacterAt } = child;
  const hidden = new Set(child.hiddenCharacterIds ?? []);
  const base: CharacterVersion[] = gender
    ? [{ id: `mock-${gender}`, mode: "appearance", imageUrl: characterArt[gender].full, createdAt: new Date(0).toISOString() }]
    : [];
  if (gender && photoCharacterAt) {
    base.push({ id: `mock-${gender}-photo`, mode: "photo", imageUrl: characterArt[gender].portrait, createdAt: photoCharacterAt });
  }
  // 서버처럼 완성한 캐릭터 전부를 최근 것부터 내려 준다. 예전 목업 데이터(방법마다 1개)도 함께 보여 준다.
  const history = [...(child.characterHistory ?? [])];
  for (const mode of STYLE_MODES) {
    const legacy = child.styleCharacters?.[mode];
    if (legacy && !history.some((c) => c.id === legacy.id)) history.push({ ...legacy, mode });
  }
  const characters: CharacterVersion[] = [
    ...base,
    ...history.map((c) => ({ id: c.id, mode: c.mode, imageUrl: c.imageUrl, createdAt: c.createdAt })),
  ]
    .filter((c) => !hidden.has(c.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const chosen = child.selectedCharacterId ?? legacySelectedId(child, characters);
  const selected = characters.find((c) => c.id === chosen) ?? characters[0] ?? null;
  const characterJobs = jobList(child);
  const status = characterStatus(child, characterJobs);
  return {
    id,
    name,
    birthDate,
    gender: gender ?? null,
    profile: profile ?? null,
    appearance: appearance ?? null,
    characterStatus: status,
    characterErrorMessage: status === "failed" ? (characterJobs[0]?.errorMessage ?? child.characterFailure ?? null) : null,
    // 기본 캐릭터는 프로필 사진(portrait)이 따로 있어서, 생김새 캐릭터일 때는 아이별 그림 자리를 비워 둔다.
    characterImageUrl: selected && selected.mode !== "appearance" ? selected.imageUrl : null,
    characters,
    selectedCharacterId: selected?.id ?? null,
    characterJobs,
    voiceConsent: Boolean(child.voiceConsent),
  };
};

// 그리는 중인 작업. 예전 목업 데이터(한 번에 하나)도 함께 읽는다.
const activeJobs = (child: MockChild): MockCharacterJob[] => [
  ...(child.characterJobs ?? []),
  ...(child.characterJob ? [child.characterJob] : []),
];

// 서버 character_jobs 처럼 방법마다 가장 최근 요청, 최근 것부터.
function jobList(child: MockChild): CharacterJob[] {
  const now = Date.now();
  const active = activeJobs(child);
  const drawing: CharacterJob[] = active.map((job) => ({
    id: job.id,
    mode: job.mode,
    status: now < job.startAt ? "queued" : "processing",
    errorMessage: null,
    createdAt: job.createdAt,
  }));
  const finished = (child.characterJobLog ?? []).filter((log) => !active.some((job) => job.mode === log.mode));
  return [...drawing, ...finished].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function recordJob(child: MockChild, entry: CharacterJob) {
  child.characterJobLog = [...(child.characterJobLog ?? []).filter((log) => log.mode !== entry.mode), entry];
}

// 예전 목업 데이터는 고른 캐릭터를 방식(mode)으로 기억했다.
function legacySelectedId(child: MockChild, characters: CharacterVersion[]): string | null {
  if (!child.selectedMode) return null;
  return characters.find((c) => c.mode === child.selectedMode)?.id ?? null;
}

// 서버처럼 하나라도 그리는 중이면 그리는 중, 아니면 가장 최근 요청의 상태.
function characterStatus(child: MockChild, jobs: CharacterJob[]): CharacterStatus {
  const drawing = jobs.filter((job) => job.status === "queued" || job.status === "processing");
  if (drawing.length) return drawing.some((job) => job.status === "processing") ? "processing" : "queued";
  if (jobs.length) return jobs[0].status;
  if (child.characterFailure) return "failed";
  const made = (child.characterHistory ?? []).length + Object.keys(child.styleCharacters ?? {}).length;
  return child.gender || made ? "ready" : "none";
}

// 다 그릴 시간이 지난 캐릭터를 완성(또는 거절)으로 바꾼다. 바뀌었으면 true.
export function settleCharacterJobs(child: MockChild): boolean {
  const now = Date.now();
  const jobs = activeJobs(child);
  const finished = jobs.filter((job) => now >= job.readyAt).sort((a, b) => a.readyAt - b.readyAt);
  if (!finished.length && !child.characterJob) return false;
  child.characterJob = null;
  child.characterJobs = jobs.filter((job) => now < job.readyAt);
  for (const job of finished) {
    const entry = { id: job.id, mode: job.mode, createdAt: job.createdAt };
    if (job.rejectMessage || !job.imageUrl) {
      const message = job.rejectMessage ?? "캐릭터를 그리지 못했어요. 다시 만들어 주세요.";
      recordJob(child, { ...entry, status: "failed", errorMessage: message });
      continue;
    }
    // 세 방법은 부모가 고를 후보라서, 서버처럼 이미 주인공이 있으면 바꾸지 않는다.
    const shown = toChild(child).selectedCharacterId;
    child.characterHistory = [...(child.characterHistory ?? []), { ...entry, imageUrl: job.imageUrl }];
    recordJob(child, { ...entry, status: "ready", errorMessage: null });
    child.selectedCharacterId = shown ?? job.id;
  }
  child.characterFailure = null;
  return true;
}

// 파일 이름으로 서버의 사진 거절을 흉내 낸다. partial 이 들어 있으면 방법 ③만 실패한다.
function mockRejection(fileName: string, mode: StyleCharacterMode): string | null {
  const name = fileName.toLowerCase();
  if (/noface|얼굴없음/.test(name)) return "사진에서 얼굴을 찾지 못했어요. 아이 얼굴이 잘 보이는 사진으로 다시 올려 주세요.";
  if (/blur|흐림/.test(name)) return "사진이 흐려서 얼굴을 알아보기 어려워요. 더 선명한 사진으로 다시 올려 주세요.";
  if (/group|여러명/.test(name)) return "사진에 여러 사람이 있어요. 아이 한 명만 나온 사진으로 다시 올려 주세요.";
  if (/partial/.test(name) && mode === "flux") return "캐릭터를 그리지 못했어요. 다시 만들어 주세요.";
  return null;
}

const STYLE_LOOK: Record<StyleCharacterMode, { background: string; filter: string; delayMs: number }> = {
  vlm: { background: "#e3f0f7", filter: "saturate(1.05)", delayMs: 4500 },
  facestyle: { background: "#f6e2d6", filter: "saturate(1.35) contrast(1.05)", delayMs: 3500 },
  flux: { background: "#e6efd9", filter: "sepia(0.25) saturate(1.2) hue-rotate(-8deg)", delayMs: 5500 },
};

// 기본 캐릭터 그림에 방법마다 다른 배경과 색감을 입힌 JPEG를 만든다.
async function drawMockCharacter(gender: ChildGender, mode: StyleCharacterMode): Promise<string> {
  const look = STYLE_LOOK[mode];
  try {
    const image = new Image();
    image.src = characterArt[gender].full;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.fillStyle = look.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min((canvas.width * 0.9) / image.width, (canvas.height * 0.9) / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    // 흰 배경이 방법별 배경색에 묻히도록 곱하기로 겹친다.
    ctx.globalCompositeOperation = "multiply";
    ctx.filter = look.filter;
    ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    return canvas.toDataURL("image/jpeg", 0.8);
  } catch {
    return characterArt[gender].full;
  }
}

function cleanAppearance(appearance: ChildAppearance | null | undefined): ChildAppearance | null {
  if (!appearance) return null;
  const cleaned: ChildAppearance = {
    hair: appearance.hair?.trim() || null,
    features: [...new Set((appearance.features ?? []).map((v) => v.trim()).filter(Boolean))],
    note: appearance.note?.trim() || null,
  };
  return cleaned.hair || cleaned.features.length || cleaned.note ? cleaned : null;
}

// 서버와 같이 공백·중복을 정리하고, 아무것도 없으면 null 로 둔다.
function cleanProfile(profile: ChildProfile | null | undefined): ChildProfile | null {
  if (!profile) return null;
  const items = (values: string[]) => [...new Set(values.map((v) => v.trim()).filter(Boolean))];
  const cleaned: ChildProfile = {
    personality: items(profile.personality ?? []),
    likes: items(profile.likes ?? []),
    family: items(profile.family ?? []),
    daycare: profile.daycare?.trim() || null,
    note: profile.note?.trim() || null,
  };
  const empty =
    !cleaned.personality.length && !cleaned.likes.length && !cleaned.family.length && !cleaned.daycare && !cleaned.note;
  return empty ? null : cleaned;
}

function validateName(name: string) {
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 20) {
    fail(400, "INVALID_CHILD_NAME", "아이 이름은 1~20자로 입력해 주세요.");
  }
  return trimmed;
}

export const mockChildrenApi: ChildrenApi = {
  async createChild(input) {
    await simulateNetwork();
    const db = loadDb();
    const user = requireUser(db);
    if (db.children.some((c) => c.userId === user.id)) {
      fail(409, "CHILD_ALREADY_EXISTS", "지금은 아이 한 명만 등록할 수 있어요.");
    }
    const child: MockChild = {
      id: newId("child"),
      userId: user.id,
      name: validateName(input.name),
      birthDate: input.birthDate || null,
      gender: input.gender ?? null,
      profile: cleanProfile(input.profile),
      appearance: cleanAppearance(input.appearance),
    };
    db.children.push(child);
    saveDb(db);
    return toChild(child);
  },

  async updateChild(childId, input) {
    await simulateNetwork();
    const db = loadDb();
    const child = requireChild(childId, db);
    if (input.name !== undefined) child.name = validateName(input.name);
    if (input.birthDate !== undefined) child.birthDate = input.birthDate || null;
    if (input.gender !== undefined) child.gender = input.gender ?? null;
    if (input.profile !== undefined) child.profile = cleanProfile(input.profile);
    if (input.appearance !== undefined) child.appearance = cleanAppearance(input.appearance);
    saveDb(db);
    return toChild(child);
  },

  async selectCharacter(childId, characterId) {
    await simulateNetwork();
    const db = loadDb();
    const child = requireChild(childId, db);
    settleCharacterJobs(child);
    const version = toChild(child).characters.find((c) => c.id === characterId);
    if (!version) fail(404, "CHARACTER_NOT_FOUND", "고른 캐릭터를 찾지 못했어요.");
    child.selectedCharacterId = version.id;
    saveDb(db);
    return toChild(child);
  },

  // 서버처럼 목록에서 빼고, 주인공이던 것을 지우면 남은 것 중 가장 최근 것이 주인공이 된다.
  // 체험 버전은 녹음을 남기지 않는다. 동의 여부만 기억한다.
  async setVoiceConsent(childId, agree) {
    await simulateNetwork();
    const db = loadDb();
    const child = requireChild(childId, db);
    child.voiceConsent = agree;
    saveDb(db);
    return toChild(child);
  },

  async listVoices(childId) {
    await simulateNetwork();
    requireChild(childId, loadDb());
    return [];
  },

  async deleteVoice(childId) {
    await simulateNetwork();
    requireChild(childId, loadDb());
  },

  async deleteCharacter(childId, characterId) {
    await simulateNetwork();
    const db = loadDb();
    const child = requireChild(childId, db);
    settleCharacterJobs(child);
    const current = toChild(child);
    if (!current.characters.some((c) => c.id === characterId)) {
      fail(404, "CHARACTER_NOT_FOUND", "그 캐릭터를 찾을 수 없어요.");
    }
    if (current.selectedCharacterId === characterId) child.selectedCharacterId = null;
    child.selectedMode = undefined;
    child.characterHistory = (child.characterHistory ?? []).filter((c) => c.id !== characterId);
    child.hiddenCharacterIds = [...(child.hiddenCharacterIds ?? []), characterId];
    saveDb(db);
    return toChild(child);
  },

  async createCharacter(childId, input) {
    await simulateNetwork();
    const mode = input?.mode ?? "appearance";
    if (TRIAL_MODE) {
      // 서버와 같은 규칙: 사진 방법만, 방법마다 한 번(거절·실패는 세지 않음)
      if (!isStyleMode(mode)) fail(403, "TRIAL_LOCKED", "체험판에서는 사진으로만 캐릭터를 만들 수 있어요.");
      if (jobList(requireChild(childId)).some((job) => job.mode === mode && job.status !== "failed")) {
        fail(429, "TRIAL_CHARACTER_LIMIT", "체험판에서는 사진 한 장으로 캐릭터를 만들어 볼 수 있어요. 정식 버전에서 더 만나요!");
      }
    }
    // 그림은 먼저 만들어 둔다. 세 요청이 함께 와도, 아래의 읽기→고치기→저장이 기다림 없이 이어져 서로 덮어쓰지 않는다.
    const gender = requireChild(childId).gender;
    const drawn = isStyleMode(mode) ? await drawMockCharacter(gender ?? "girl", mode) : null;

    const db = loadDb();
    const child = requireChild(childId, db);
    settleCharacterJobs(child);
    // 생김새·예전 얼굴 사진 방식만 성별 기본 몸이 필요하다. 사진 세 가지 방식은 사진만 있으면 된다.
    if (!isStyleMode(mode) && !child.gender) fail(400, "GENDER_REQUIRED", "주인공 모습(여자아이·남자아이)을 먼저 골라 주세요.");
    if (mode !== "appearance" && !input?.faceConsent) {
      fail(400, "FACE_CONSENT_REQUIRED", "얼굴 사진을 AI로 보내는 데 동의해 주셔야 만들 수 있어요.");
    }
    // 서버처럼 사진 세 방법끼리만 함께 그린다. 같은 방법을 겹치거나 다른 방식과 섞으면 받지 않는다.
    const busy = activeJobs(child).map((job) => job.mode);
    if (busy.length && (!isStyleMode(mode) || busy.includes(mode))) {
      fail(409, "CHARACTER_IN_PROGRESS", "캐릭터를 그리고 있어요. 조금만 기다려 주세요.");
    }

    if (isStyleMode(mode)) {
      // 얼굴 사진은 한 번만 쓸 수 있다(서버는 쓰고 나면 지운다).
      const user = requireUser(db);
      const photoIndex = db.photos.findIndex((p) => p.id === input?.facePhotoId && p.userId === user.id);
      if (photoIndex < 0) fail(400, "PHOTO_NOT_FOUND", "얼굴 사진을 다시 올려 주세요.");
      const [photo] = db.photos.splice(photoIndex, 1);
      const rejectMessage = mockRejection(photo.name ?? "", mode);
      const now = Date.now();
      child.characterFailure = null;
      child.characterJobs = [
        ...activeJobs(child),
        {
          id: newId(`character-${mode}`),
          mode,
          createdAt: new Date(now).toISOString(),
          startAt: now + 1200,
          readyAt: now + 1200 + STYLE_LOOK[mode].delayMs,
          imageUrl: rejectMessage ? null : (drawn ?? characterArt[child.gender ?? "girl"].full),
          rejectMessage,
        },
      ];
      child.characterJob = null;
      saveDb(db);
      return toChild(child);
    }

    // 생김새·예전 얼굴 사진 방식은 바로 완성되고, 서버처럼 새로 만든 캐릭터를 바로 주인공으로 고른다.
    if (mode === "photo") child.photoCharacterAt = new Date().toISOString();
    child.characterFailure = null;
    const madeId = `mock-${child.gender}${mode === "photo" ? "-photo" : ""}`;
    recordJob(child, { id: madeId, mode, status: "ready", errorMessage: null, createdAt: new Date().toISOString() });
    child.hiddenCharacterIds = (child.hiddenCharacterIds ?? []).filter((id) => id !== madeId);
    child.selectedCharacterId = madeId;
    saveDb(db);
    return toChild(child);
  },
};
