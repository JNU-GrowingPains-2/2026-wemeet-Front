// 앱처럼 설치하기(PWA). 서비스 워커를 등록하고, 브라우저의 설치 신호를 일찍 잡아 둔다.
// 설치 신호(beforeinstallprompt)는 화면이 뜨기 전에 올 수 있어서 여기서 먼저 받아 둔다.
import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function setupPwa() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
  // 개발 서버에서는 등록하지 않는다. 캐시가 HMR 을 가로막는다.
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    });
  }
}

export function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

// 아이폰·아이패드 사파리는 설치 신호가 없어서 "공유 → 홈 화면에 추가"를 안내한다.
export function isIos() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

// 아이폰의 크롬·엣지·파이어폭스(iOS 16.4+)도 홈 화면에 추가할 수 있다. 공유 버튼이 주소창 쪽에 있다.
export function iosBrowser(): "safari" | "other" {
  return /CriOS|EdgiOS|FxiOS/.test(navigator.userAgent) ? "other" : "safari";
}

export function useInstallPrompt() {
  const [, rerender] = useState(0);
  useEffect(() => {
    const listener = () => rerender((n) => n + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return {
    canPrompt: deferred !== null,
    install: async () => {
      if (!deferred) return false;
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null;
      notify();
      return outcome === "accepted";
    },
  };
}
