import type { StoryReadiness, Storybook, StorybookOptions, StorybookSummary, Survey, SurveyAnswers } from "../types";
import { request } from "./client";
import type { CreateStorybookInput, StorybookFeedbackInput } from "./types";

export const storybooksApi = {
  createStorybook: (childId: string, input: CreateStorybookInput) =>
    request<StorybookSummary>("POST", `/children/${childId}/storybooks`, { body: input }),
  listStorybooks: (childId: string) =>
    request<StorybookSummary[]>("GET", `/children/${childId}/storybooks`),
  getStorybook: (id: string) => request<Storybook>("GET", `/storybooks/${id}`),
  retryStorybook: (id: string) => request<StorybookSummary>("POST", `/storybooks/${id}/retry`),
  deleteStorybook: (id: string) => request<void>("DELETE", `/storybooks/${id}`),
  getStorybookOptions: () => request<StorybookOptions>("GET", "/storybook-options"),
  getStoryReadiness: (childId: string, periodStart: string, periodEnd: string) =>
    request<StoryReadiness>("GET", `/children/${childId}/storybooks/readiness`, {
      query: { period_start: periodStart, period_end: periodEnd },
    }),
  // 말로 한 대답이면 받아쓰기에서 받은 recordingId 를 함께 보내 녹음을 그 쪽에 붙인다.
  savePageAnswer: (id: string, pageNo: number, answer: string, recordingId?: string | null) =>
    request<Storybook>("PUT", `/storybooks/${id}/pages/${pageNo}/answer`, { body: { answer, recordingId: recordingId ?? null } }),
  // 아이가 말로 한 대답을 글로 받아쓴다. 글은 저장하지 않고, 보호자가 동의했으면 녹음만 남긴다(recordingId).
  transcribeAnswer: (id: string, pageNo: number, audio: Blob) =>
    request<{ text: string; recordingId: string | null }>("POST", `/storybooks/${id}/pages/${pageNo}/answer/transcribe`, { raw: audio }),
  // 저장된 대답에 도토가 건네는 한마디와 음성을 만든다.
  makeDotoReply: (id: string, pageNo: number) =>
    request<Storybook>("POST", `/storybooks/${id}/pages/${pageNo}/doto-reply`),
  // 도토의 인사·맞장구·마무리와 쪽마다 질문을 도토 목소리로 만든다. 이미 만든 것은 다시 만들지 않는다.
  makeDotoVoice: (id: string) => request<Storybook>("POST", `/storybooks/${id}/doto-voice`),
  makeNarration: (id: string, voice: string) =>
    request<Storybook>("POST", `/storybooks/${id}/narration`, { body: { voice } }),
  saveStorybookFeedback: (id: string, input: StorybookFeedbackInput) =>
    request<Storybook>("PUT", `/storybooks/${id}/feedback`, { body: input }),
  markStorybookRead: (id: string) =>
    request<{ readCount: number }>("POST", `/storybooks/${id}/read`),
  // 체험판 설문. 아직 답하지 않았으면 null(204).
  getSurvey: async (id: string): Promise<Survey | null> =>
    (await request<Survey | undefined>("GET", `/storybooks/${id}/survey`)) ?? null,
  saveSurvey: (id: string, answers: SurveyAnswers) =>
    request<Survey>("PUT", `/storybooks/${id}/survey`, { body: answers }),
};

export type StorybooksApi = typeof storybooksApi;
