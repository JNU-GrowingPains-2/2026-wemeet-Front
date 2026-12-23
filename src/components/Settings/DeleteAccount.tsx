import { useState } from "react";
import { errorMessage } from "../../api";
import { useDeleteAccount } from "../../hooks/useAccount";
import Button from "../common/Button";
import TextField from "../common/TextField";

// 회원 탈퇴. 비밀번호를 한 번 더 받고, 계정과 모든 기록·동화·사진·녹음을 바로 지운다.
export default function DeleteAccount() {
  const remove = useDeleteAccount();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-6 text-sm text-brown/45 underline underline-offset-4 hover:text-error">
        회원 탈퇴
      </button>
    );
  }
  return (
    <div className="mt-6 rounded-lg bg-error/5 p-4 ring-1 ring-error/20">
      <p className="text-sm font-semibold text-error">탈퇴하면 되돌릴 수 없어요</p>
      <p className="mt-1 text-sm leading-relaxed text-brown/65">
        계정과 아이 정보, 모든 기록과 사진, 동화, 캐릭터, 목소리 녹음을 바로 지워요. 남기고 싶은 동화가 있다면 먼저 확인해 주세요.
      </p>
      <div className="mt-3">
        <TextField label="비밀번호 확인" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {remove.isError && (
        <p role="alert" className="mt-2 text-sm text-error">
          {errorMessage(remove.error)}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Button variant="ghost" className="flex-1" onClick={() => { setOpen(false); setPassword(""); remove.reset(); }}>
          그만두기
        </Button>
        <Button variant="danger" className="flex-1" loading={remove.isPending} disabled={!password} onClick={() => remove.mutate(password)}>
          모두 지우고 탈퇴
        </Button>
      </div>
    </div>
  );
}
