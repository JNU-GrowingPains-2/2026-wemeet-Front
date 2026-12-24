import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, Camera, Lock, Sparkles } from "lucide-react";
import { characterArt } from "../assets/art";
import { previewArt } from "../assets/preview";
import { LOCKED_FEATURES, type LockedFeature } from "../constants/trial";
import { buildStory } from "../mock/stories";

// 닮은 캐릭터 예시 그림이 아직 없을 때 대신 보여 줄 견본 동화 표지
const SAMPLE_COVER = buildStory("sharing", "서아", "girl").coverImageUrl;

// 체험판에서 잠근 기능을 미리 보여 주는 화면. 잠긴 메뉴로 들어오면 그 기능을 맨 위에 둔다.
export default function PreviewPage({ focus }: { focus?: LockedFeature }) {
  const focused = focus ? LOCKED_FEATURES[focus] : null;
  return (
    <main className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-10">
      {focused && (
        <section className="mb-8 rounded-2xl border border-sand-soft bg-sand-light/70 p-5">
          <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-sand-ink">
            <Lock size={14} aria-hidden />
            정식 버전에서 열려요
          </p>
          <h1 className="text-xl font-bold text-brown">{focused.title}</h1>
          <p className="mt-1 text-[15px] leading-relaxed text-brown/70">{focused.body}</p>
        </section>
      )}

      <section className="mb-10">
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-sand-light px-3 py-1 text-xs font-semibold text-sand-ink">
          <Sparkles size={13} aria-hidden />
          정식 버전 미리보기
        </span>
        <h2 className="text-2xl font-bold leading-snug text-brown sm:text-3xl">
          사진 한 장이면,
          <br />
          우리 아이가 동화의 주인공이 돼요
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-brown/70">
          체험판은 기본 캐릭터로 그려요. 정식 버전에서는 아이 사진을 올리면 아이를 꼭 닮은 캐릭터를 세 가지 그림체로 그려 드리고, 부모님이 고른 캐릭터가 모든 동화의 주인공이 돼요. 사진은 캐릭터를 그리는 데 한 번만 쓰고 바로 지워요.
        </p>
      </section>

      <ol className="mb-12 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <Step label="① 사진 한 장" icon={<Camera size={16} aria-hidden />}>
          {previewArt.photo ? (
            <img src={previewArt.photo} alt="예시로 올린 사진" className="aspect-[3/4] w-full rounded-2xl object-cover" />
          ) : (
            <div className="flex aspect-[3/4] w-full items-center justify-center rounded-2xl border-2 border-dashed border-sand-soft bg-paper text-sm text-brown/45">
              예시 사진
            </div>
          )}
        </Step>
        <Arrow />
        <Step label="② 닮은 캐릭터" icon={<Sparkles size={16} aria-hidden />}>
          <img
            src={previewArt.character ?? characterArt.girl.full}
            alt="사진을 닮게 그린 캐릭터"
            className="aspect-[3/4] w-full rounded-2xl bg-sand-light object-contain p-2"
          />
        </Step>
        <Arrow />
        <Step label="③ 주인공이 된 동화" icon={<ArrowRight size={16} aria-hidden />}>
          <img
            src={previewArt.book ?? SAMPLE_COVER}
            alt="닮은 캐릭터가 주인공인 동화 한 장면"
            className="aspect-[3/4] w-full rounded-2xl bg-sand-light object-cover"
          />
        </Step>
      </ol>

      <section className="mb-10">
        <h2 className="mb-4 text-lg font-bold text-brown">정식 버전에서 함께 열리는 것들</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {Object.entries(LOCKED_FEATURES).map(([key, feature]) => (
            <li
              key={key}
              className={[
                "rounded-2xl border p-4",
                key === focus ? "border-sand bg-sand-light/60" : "border-hairline bg-white",
              ].join(" ")}
            >
              <p className="mb-1 flex items-center gap-1.5 font-semibold text-brown">
                <Lock size={14} className="text-sand-ink" aria-hidden />
                {feature.title}
              </p>
              <p className="text-sm leading-relaxed text-brown/65">{feature.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <Link
        to="/"
        className="mb-6 flex min-h-14 items-center justify-center gap-2 rounded-lg bg-sand px-6 font-semibold text-brown shadow-sm hover:bg-sand-strong"
      >
        지금은 체험판으로 동화 만들어 보기
        <ArrowRight size={18} aria-hidden />
      </Link>
    </main>
  );
}

function Step({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="list-none">
      {children}
      <p className="mt-2 flex items-center justify-center gap-1.5 text-sm font-semibold text-brown">
        {icon}
        {label}
      </p>
    </li>
  );
}

function Arrow() {
  return (
    <li aria-hidden className="flex list-none justify-center text-sand">
      <ArrowRight className="hidden sm:block" size={24} />
      <ArrowDown className="sm:hidden" size={24} />
    </li>
  );
}
