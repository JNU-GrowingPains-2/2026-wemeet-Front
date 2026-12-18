import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, LoaderCircle, Trash2, TriangleAlert } from "lucide-react";
import { api, errorMessage } from "../../api";
import { characterArt } from "../../assets/art";
import { queryKeys } from "../../hooks/queryKeys";
import { useDeleteCharacter, useSelectCharacter } from "../../hooks/useAccount";
import type { CharacterVersion, Child } from "../../types";
import { CHARACTER_MODE_LABEL, isCharacterDrawing } from "./characterModes";

const madeOn = (version: CharacterVersion) => {
  const date = new Date(version.createdAt);
  // 목업의 기본 캐릭터는 만든 날짜가 없다(1970-01-01).
  return date.getTime() > 0 ? `${date.getMonth() + 1}월 ${date.getDate()}일에 만들었어요` : "처음 캐릭터";
};

// 지금까지 그린 캐릭터 보관함. 눌러서 주인공을 고르고, deletable 이면 필요 없는 캐릭터를 지운다.
// 서버는 완성한 캐릭터를 모두 남기고 최근 것부터 내려 준다. 그리는 동안에는 3초마다 상태를 다시 본다.
export default function CharacterVersions({
  child,
  columns = 2,
  deletable = false,
}: {
  child: Child;
  columns?: 2 | 3;
  deletable?: boolean;
}) {
  const selectCharacter = useSelectCharacter(child.id);
  const deleteCharacter = useDeleteCharacter(child.id);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const drawing = isCharacterDrawing(child);
  const busy = selectCharacter.isPending || deleteCharacter.isPending;

  useQuery({
    queryKey: queryKeys.me,
    queryFn: api.getMe,
    refetchInterval: drawing ? 3_000 : false,
  });

  const fallback = child.gender ? characterArt[child.gender].full : null;
  const versions = child.characters;
  // 하나만 남았을 때는 지우지 못하게 한다(주인공이 없어지지 않게).
  const canDelete = deletable && versions.length > 1;

  return (
    <div>
      <div className={`grid gap-3 ${columns === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"}`}>
        {versions.length === 0 && (
          <div className="col-span-2 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-paper ring-1 ring-hairline">
            {fallback && <img src={fallback} alt="" className="h-full object-contain opacity-40" />}
          </div>
        )}
        {versions.map((version) => {
          const selected = version.id === child.selectedCharacterId;
          const confirming = confirmId === version.id;
          const label = CHARACTER_MODE_LABEL[version.mode].title;
          return (
            <div
              key={version.id}
              className={[
                "relative flex flex-col overflow-hidden rounded-2xl bg-paper transition-all",
                selected ? "ring-[3px] ring-brown" : "ring-1 ring-hairline hover:ring-sand",
              ].join(" ")}
            >
              <button
                type="button"
                aria-pressed={selected}
                disabled={busy}
                onClick={() => !selected && selectCharacter.mutate(version.id)}
                className="flex flex-col text-left"
              >
                <img src={version.imageUrl} alt="" className="aspect-[2/3] w-full object-contain" />
                <span className="px-3 pb-3 pt-1">
                  <span className="block text-sm font-bold text-brown">{label}</span>
                  <span className="block text-xs text-brown/55">{madeOn(version)}</span>
                </span>
              </button>
              {selected ? (
                <span className="pointer-events-none absolute right-2 top-2 flex items-center gap-1 rounded-full bg-brown px-2.5 py-1 text-xs font-semibold text-white">
                  <Check size={13} aria-hidden />
                  사용 중
                </span>
              ) : (
                <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-brown/70 ring-1 ring-hairline">
                  이걸로 고르기
                </span>
              )}
              {canDelete && !confirming && (
                <button
                  type="button"
                  aria-label={`${label} 지우기`}
                  disabled={busy}
                  onClick={() => setConfirmId(version.id)}
                  className="absolute left-2 top-2 rounded-full bg-white/90 p-1.5 text-brown/60 ring-1 ring-hairline hover:text-error"
                >
                  <Trash2 size={14} aria-hidden />
                </button>
              )}
              {confirming && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/95 p-3 text-center">
                  <p className="text-sm font-semibold text-brown">이 캐릭터를 지울까요?</p>
                  <p className="text-xs text-brown/55">지우면 다시 볼 수 없어요. 이미 만든 동화는 그대로예요.</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => deleteCharacter.mutate(version.id, { onSettled: () => setConfirmId(null) })}
                      className="rounded-full bg-error px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      지우기
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brown ring-1 ring-hairline"
                    >
                      취소
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {drawing && (
        <p role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-sand-light px-4 py-3 text-sm text-brown">
          <LoaderCircle size={18} className="animate-spin" aria-hidden />
          새 캐릭터를 그리고 있어요. 그동안은 지금 캐릭터를 써요.
        </p>
      )}
      {child.characterStatus === "failed" && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-error-light px-4 py-3 text-sm text-brown">
          <TriangleAlert size={18} className="shrink-0 text-error" aria-hidden />
          {child.characterErrorMessage ?? "마지막 캐릭터를 그리지 못했어요. 다시 만들어 주세요."}
        </p>
      )}
      {(selectCharacter.isError || deleteCharacter.isError) && (
        <p role="alert" className="mt-4 rounded-xl bg-error-light px-4 py-3 text-sm text-brown">
          {errorMessage(selectCharacter.error ?? deleteCharacter.error)}
        </p>
      )}
    </div>
  );
}
