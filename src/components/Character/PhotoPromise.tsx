import { Cpu, ShieldCheck, Trash2 } from "lucide-react";

// 아이 사진을 어떻게 다루는지 부모에게 쉽게 알리는 세 가지 약속.
// 사실과 맞춰 둔다: 얼굴 캐릭터는 팀이 학습시킨 그림체 모델이 하루동화 전용 GPU 서버(RunPod)에서 그리고,
// 사진은 그린 직후 지우며 학습에 쓰지 않는다. 동화 장면은 사진이 아니라 완성된 캐릭터 그림으로 그린다.
const PHOTO_PROMISES = [
  {
    icon: Cpu,
    title: "외부 AI 회사로 보내지 않아요",
    body: "하루동화 팀이 그림책 그림체로 직접 학습시킨 캐릭터 AI가, 하루동화 전용 서버에서 그려요.",
  },
  {
    icon: Trash2,
    title: "한 번 쓰고 바로 지워요",
    body: "캐릭터를 그리고 나면 사진은 곧바로 삭제돼요. 서버 기록에도 남기지 않아요.",
  },
  {
    icon: ShieldCheck,
    title: "아이 사진으로 AI를 학습시키지 않아요",
    body: "사진은 그림을 그리는 데만 써요. 동화 속 장면은 사진이 아닌 완성된 캐릭터 그림으로 그려요.",
  },
] as const;

export default function PhotoPromise({ compact = false }: { compact?: boolean }) {
  if (compact) {
    // 캐릭터 화면: 버튼 아래 한 상자로 짧게
    return (
      <div className="rounded-2xl bg-forest-light/50 px-4 py-3.5 ring-1 ring-forest/15">
        <p className="text-sm font-bold text-forest">🔒 아이 사진은 이렇게 지켜요</p>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-brown/80">
          <li>✓ 외부 AI 회사로 보내지 않고 <b>자체 AI</b>로만 그려요</li>
          <li>✓ 그리고 나면 <b>바로 지워요</b></li>
          <li>✓ 아이 사진으로 <b>AI를 학습시키지 않아요</b></li>
        </ul>
      </div>
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {PHOTO_PROMISES.map(({ icon: Icon, title, body }) => (
        <li key={title} className="flex gap-3 rounded-2xl border border-forest/15 bg-forest-light/40 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-forest">
            <Icon size={19} aria-hidden />
          </span>
          <div>
            <p className="font-semibold text-brown">{title}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-brown/65">{body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
