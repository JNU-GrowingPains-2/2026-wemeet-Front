import type { ChildGender } from "../../types";

const OPTIONS: { value: ChildGender; label: string }[] = [
  { value: "boy", label: "남" },
  { value: "girl", label: "여" },
];

// 아이의 성별을 남·여 중에서 고른다. 그림 없이 글자 단추만 둔다.
export default function GenderChoice({
  value,
  onChange,
}: {
  value: ChildGender | null;
  onChange: (value: ChildGender) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-brown">성별</legend>
      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map((option) => {
          const active = value === option.value;
          return (
            <label
              key={option.value}
              className={[
                "flex min-h-12 cursor-pointer items-center justify-center rounded-lg border-2 text-[15px] font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ocean",
                active ? "border-sand bg-sand-light text-brown" : "border-hairline bg-white text-brown/70 hover:border-sand/60",
              ].join(" ")}
            >
              <input
                type="radio"
                name="child-gender"
                value={option.value}
                checked={active}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
