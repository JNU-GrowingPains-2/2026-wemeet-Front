import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getRefreshToken, getToken, setSession, type AuthResult } from "../api";
import { queryKeys } from "../hooks/queryKeys";
import { setUnauthorizedHandler } from "../hooks/queryClient";
import { AuthContext, type AuthContextValue, type AuthStatus } from "./authContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState(() => !!getToken());

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: api.getMe,
    enabled: hasToken,
    staleTime: Infinity,
  });

  const signOut = useCallback(() => {
    // 서버의 리프레시 토큰도 폐기한다. 실패해도 이 기기에서는 로그아웃한다.
    const refreshToken = getRefreshToken();
    if (refreshToken) void api.logout(refreshToken).catch(() => undefined);
    setSession(null);
    setHasToken(false);
    queryClient.clear();
  }, [queryClient]);

  const signIn = useCallback(
    async (result: AuthResult) => {
      queryClient.clear();
      setSession({ accessToken: result.accessToken, refreshToken: result.refreshToken });
      try {
        await queryClient.fetchQuery({ queryKey: queryKeys.me, queryFn: api.getMe });
      } catch (error) {
        setSession(null);
        throw error;
      }
      setHasToken(true);
    },
    [queryClient],
  );

  // 어떤 요청이든 401을 받으면 로그아웃한다. 가드가 /login으로 보낸다.
  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const value = useMemo<AuthContextValue>(() => {
    let status: AuthStatus;
    if (!hasToken) status = "anonymous";
    else if (meQuery.data) status = "authenticated";
    else if (meQuery.isError) status = "error";
    else status = "loading";

    return {
      status,
      user: meQuery.data?.user ?? null,
      child: meQuery.data?.children[0] ?? null,
      signIn,
      signOut,
      retry: () => void meQuery.refetch(),
    };
  }, [hasToken, meQuery, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
