import { request } from "./client";
import type { AuthResult, Credentials, MeResult, PasswordChangeInput, SignupInput } from "./types";

export const authApi = {
  signup: (input: SignupInput) =>
    request<AuthResult>("POST", "/auth/signup", { body: input, auth: false }),
  login: (input: Credentials) =>
    request<AuthResult>("POST", "/auth/login", { body: input, auth: false }),
  // 이 기기의 로그인을 서버에서도 끝낸다(리프레시 토큰 폐기).
  logout: (refreshToken: string) =>
    request<void>("POST", "/auth/logout", { body: { refreshToken }, auth: false }),
  changePassword: (input: PasswordChangeInput) => request<void>("POST", "/auth/password", { body: input }),
  getMe: () => request<MeResult>("GET", "/me"),
  // 회원 탈퇴. 계정과 모든 기록·동화·사진·녹음을 지운다.
  deleteAccount: (password: string) => request<void>("DELETE", "/me", { body: { password } }),
};

export type AuthApi = typeof authApi;
