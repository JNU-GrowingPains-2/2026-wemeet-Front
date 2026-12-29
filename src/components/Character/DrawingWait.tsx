import { useEffect, useState } from "react";
import { brandArt } from "../../assets/art";
import { nameForms } from "../../utils/korean";

// 캐릭터를 그리는 1~3분 동안 보여 주는 화면. 서아·도윤이 그림을 그리고, 하는 말과 아이에게 건넬 질문이 바뀐다.
// 진행 막대는 걸린 시간을 보통 걸리는 시간에 견준 어림이라 끝나기 전에는 95%를 넘기지 않는다.

const MESSAGE_MS = 3500;
const QUESTION_MS = 9000;

function messages(name: string) {
  const forms = nameForms(name);
  return [
    "서아랑 도윤이가 붓을 고르고 있어요",
    `${forms.의} 머리카락을 한 올씩 그리는 중이에요`,
    "웃는 눈을 콕, 콕 찍고 있어요",
    "볼에 발그레한 색을 칠하고 있어요",
    "세 가지 그림체로 나란히 그려요",
    `${forms.가} 입을 옷을 고르고 있어요`,
    "물감이 마르길 호호 불며 기다려요",
    "거의 다 됐어요! 마지막으로 반짝이를 뿌려요",
  ];
}

const QUESTIONS = [
  "동화 속 주인공이 되면 어디에 가 보고 싶어?",
  "너를 그림으로 그린다면 무슨 옷을 입고 싶어?",
  "요즘 제일 신났던 일은 뭐였어?",
  "동화 속에서 누구랑 같이 놀고 싶어?",
  "주인공이 된 너는 어떤 표정을 하고 있을까?",
];

export default function DrawingWait({
  childName,
  startedAt,
  now,
  done,
  total,
  expectedSeconds = 90,
}: {
  childName: string;
  startedAt: number | null;
  now: number;
  done: number;
  total: number;
  expectedSeconds?: number;
}) {
  const lines = messages(childName);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), MESSAGE_MS);
    return () => window.clearInterval(id);
  }, []);
  const message = done >= total ? "다 그렸어요! 마음에 드는 캐릭터를 골라 주세요" : lines[tick % lines.length];
  const question = QUESTIONS[Math.floor((tick * MESSAGE_MS) / QUESTION_MS) % QUESTIONS.length];
  const elapsed = startedAt ? Math.max(0, (now - startedAt) / 1000) : 0;
  const byTime = Math.min(95, (elapsed / expectedSeconds) * 100);
  const percent = Math.round(Math.max(byTime, (done / total) * 100));

  return (
    <section className="mx-auto mb-6 max-w-2xl overflow-hidden rounded-3xl bg-paper ring-1 ring-hairline" aria-live="polite">
      <div className="relative flex justify-center bg-gradient-to-b from-sand-light to-paper px-6 pt-6">
        <img src={brandArt.makingBook} alt="서아와 도윤이 그림을 그리는 모습" className="drawing-bob soft-edges h-52 w-auto mix-blend-multiply sm:h-60" />
        <span className="sparkle" style={{ left: "16%", top: "18%", animationDelay: "0s" }} aria-hidden>
          ✦
        </span>
        <span className="sparkle" style={{ right: "18%", top: "12%", animationDelay: "0.8s" }} aria-hidden>
          ✦
        </span>
        <span className="sparkle small" style={{ right: "28%", top: "46%", animationDelay: "1.5s" }} aria-hidden>
          ✦
        </span>
        <span className="sparkle small" style={{ left: "26%", top: "52%", animationDelay: "2.2s" }} aria-hidden>
          ✦
        </span>
      </div>
      <div className="px-6 pb-6 pt-4 text-center">
        <p key={message} className="animate-fade-up text-lg font-bold text-brown">
          {message}
        </p>
        <div className="mx-auto mt-4 h-2.5 max-w-sm overflow-hidden rounded-full bg-sand-light" aria-hidden>
          <div className="h-full rounded-full bg-sand transition-[width] duration-1000 ease-out" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-xs font-semibold text-brown/50">
          {done}/{total} 완성 · 처음에는 1~3분 걸릴 수 있어요. 이 화면을 닫지 말아 주세요
        </p>
        <div className="mx-auto mt-5 max-w-md rounded-2xl bg-white px-5 py-4 text-left ring-1 ring-hairline">
          <p className="text-xs font-bold text-sand-ink">기다리는 동안 아이에게 물어보세요</p>
          <p key={question} className="animate-fade-up mt-1 text-[15px] font-medium text-brown">
            “{question}”
          </p>
        </div>
      </div>
    </section>
  );
}
