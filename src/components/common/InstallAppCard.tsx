import { useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { iosBrowser, isIos, isStandalone, useInstallPrompt } from "../../pwa";

const DISMISS_KEY = "harudonghwa:install-dismissed";

function wasDismissed() {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

// 홈 화면에 하루동화를 앱처럼 추가하게 안내한다. 이미 앱으로 열었으면 보이지 않는다.
export default function InstallAppCard({ dismissible = false }: { dismissible?: boolean }) {
  const { canPrompt, install } = useInstallPrompt();
  const [hidden, setHidden] = useState(() => dismissible && wasDismissed());
  const ios = isIos();

  if (hidden || isStandalone() || (!canPrompt && !ios)) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // 저장이 막혀 있어도 이번에는 닫는다.
    }
    setHidden(true);
  };

  return (
    <div className="relative flex items-start gap-3 rounded-xl bg-white p-4 ring-1 ring-hairline">
      <img src="/icons/icon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-xl ring-1 ring-hairline/70" />
      <div className="min-w-0 flex-1 text-sm leading-relaxed">
        <p className="font-semibold text-brown">하루동화를 앱처럼 쓰기</p>
        {canPrompt ? (
          <>
            <p className="text-brown/60">홈 화면에 추가하면 주소를 치지 않고 바로 열 수 있어요.</p>
            <button
              type="button"
              onClick={() => void install()}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-brown px-3 py-2 text-sm font-semibold text-white"
            >
              <Download size={16} aria-hidden />
              홈 화면에 추가
            </button>
          </>
        ) : (
          <p className="text-brown/60">
            {iosBrowser() === "safari" ? "사파리 아래쪽" : "주소창 오른쪽"}{" "}
            <Share size={14} className="inline align-[-2px]" aria-label="공유" /> 공유 버튼을 누르고{" "}
            <SquarePlus size={14} className="inline align-[-2px]" aria-hidden /> <strong>홈 화면에 추가</strong>를 골라 주세요.
          </p>
        )}
      </div>
      {dismissible && (
        <button type="button" onClick={dismiss} aria-label="안내 닫기" className="rounded-md p-1 text-brown/40 hover:bg-sand-light">
          <X size={16} aria-hidden />
        </button>
      )}
    </div>
  );
}
