import { Mic, Trash2 } from "lucide-react";
import { USE_MOCK, errorMessage } from "../../api";
import { useDeleteVoice, useVoiceConsent, useVoices } from "../../hooks/useAccount";
import type { Child } from "../../types";
import { possessive } from "../../utils/korean";

// 아이의 말 대답 녹음 보관. 다른 동의와 따로 받고, 거두면 남긴 녹음을 모두 지운다.
export default function VoiceKeeping({ child }: { child: Child }) {
  const consent = useVoiceConsent(child.id);
  const agreed = Boolean(child.voiceConsent);
  const voices = useVoices(child.id, agreed && !USE_MOCK);
  const remove = useDeleteVoice(child.id);

  const toggle = () => {
    if (consent.isPending) return;
    if (agreed && !window.confirm("동의를 거두면 지금까지 남긴 목소리가 모두 지워지고 되돌릴 수 없어요. 거둘까요?")) return;
    consent.mutate(!agreed);
  };

  return (
    <section id="voice" className="mt-5 scroll-mt-20 rounded-xl bg-white p-5 ring-1 ring-hairline sm:p-7">
      <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
        <Mic size={19} className="text-ocean-deep" aria-hidden />
        {possessive(child.name)} 목소리 모음
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-brown/60">
        동화를 읽다가 마이크로 대답하면, 그 목소리를 남겨 두고 나중에 다시 들을 수 있어요.
      </p>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg bg-canvas p-4 ring-1 ring-hairline/70">
        <input
          type="checkbox"
          checked={agreed}
          disabled={consent.isPending}
          onChange={toggle}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brown)]"
        />
        <span className="text-sm leading-relaxed">
          <span className="block font-semibold text-brown">[선택] 아이의 대답 녹음을 보관하는 데 동의해요</span>
          <span className="mt-1 block text-brown/60">
            보관 목적은 보호자가 다시 듣는 것과 더 정확하게 다시 받아쓰는 것이에요. 녹음은 1년 동안 보관한 뒤 지우고, 대답으로
            저장하지 않은 녹음은 하루 뒤 지워요. 목소리 복제나 AI 학습에는 쓰지 않아요. 동의하지 않아도 말로 대답하기는 그대로
            쓸 수 있고, 그때 녹음은 받아쓴 뒤 바로 버려요. 언제든 동의를 거둘 수 있고, 거두면 남긴 녹음을 모두 지워요.
          </span>
        </span>
      </label>
      {consent.isError && (
        <p role="alert" className="mt-2 text-sm text-error">
          {errorMessage(consent.error)}
        </p>
      )}

      {agreed && !USE_MOCK && (
        <div className="mt-4">
          {voices.data?.length === 0 && <p className="text-sm text-brown/50">아직 남긴 목소리가 없어요.</p>}
          <ul className="space-y-2">
            {voices.data?.map((voice) => (
              <li key={voice.id} className="flex items-center gap-3 rounded-lg p-3 ring-1 ring-hairline/70">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-handwriting text-[16px] text-brown">“{voice.transcript}”</p>
                  <p className="text-xs text-brown/45">
                    {new Date(voice.createdAt).toLocaleDateString("ko-KR")} · {voice.pageNo}쪽
                  </p>
                  <audio controls preload="none" src={voice.audioUrl} className="mt-1 h-8 w-full" />
                </div>
                <button
                  type="button"
                  aria-label="이 목소리 지우기"
                  onClick={() => remove.mutate(voice.id)}
                  className="rounded-md p-2 text-brown/50 hover:bg-sand-light hover:text-error"
                >
                  <Trash2 size={17} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
