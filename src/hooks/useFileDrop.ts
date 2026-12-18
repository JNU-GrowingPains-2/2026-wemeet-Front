import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";

// 파일을 끌어다 놓는 영역. 자식 요소 위를 지날 때 깜빡이지 않도록 들어오고 나간 횟수를 센다.
// paste 를 켜면 이 화면에서 Ctrl/⌘+V 로 붙여 넣은 사진도 받는다.
export function useFileDrop(onFiles: (files: File[]) => void, { disabled = false, paste = false } = {}) {
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);
  const handler = useRef(onFiles);
  useEffect(() => {
    handler.current = onFiles;
  }, [onFiles]);

  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes("Files");

  const onDragEnter = useCallback(
    (e: DragEvent) => {
      if (disabled || !hasFiles(e)) return;
      e.preventDefault();
      depth.current += 1;
      setDragging(true);
    },
    [disabled],
  );

  const onDragOver = useCallback(
    (e: DragEvent) => {
      if (disabled || !hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    },
    [disabled],
  );

  const onDragLeave = useCallback((e: DragEvent) => {
    if (!hasFiles(e)) return;
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  }, []);

  const onDrop = useCallback(
    (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setDragging(false);
      if (disabled) return;
      const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/") || /\.heic$/i.test(f.name));
      if (files.length) handler.current(files);
    },
    [disabled],
  );

  useEffect(() => {
    if (!paste || disabled) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (files.length) {
        e.preventDefault();
        handler.current(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [paste, disabled]);

  return { dragging, dropProps: { onDragEnter, onDragOver, onDragLeave, onDrop } };
}

// 손가락으로 쓰는 기기(휴대폰·태블릿)인지. 카메라 바로 찍기 버튼을 보여 줄 때 쓴다.
export function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() =>
    typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(pointer: coarse)").matches : false,
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia("(pointer: coarse)");
    const update = () => setCoarse(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return coarse;
}
