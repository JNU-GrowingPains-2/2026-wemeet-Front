import { Navigate, Outlet, RouterProvider, createBrowserRouter } from "react-router-dom";
import { AuthProvider } from "./auth/AuthProvider";
import { GuestOnly, RequireAuth, RequireChild, RequireNoChild } from "./auth/guards";
import { ToastProvider } from "./components/common/ToastProvider";
import AppHome from "./pages/AppHome";
import DiaryEntryPage from "./pages/DiaryEntryPage";
import StorybookNewPage from "./pages/StorybookNewPage";
import StorybookLibraryPage from "./pages/StorybookLibraryPage";
import StorybookDetailPage from "./pages/StorybookDetailPage";
import IntroPage from "./pages/IntroPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import OnboardingPage from "./pages/OnboardingPage";
import SettingsPage from "./pages/SettingsPage";
import PrivacyPage from "./pages/PrivacyPage";
import TermsPage from "./pages/TermsPage";
import CharacterCreatePage from "./pages/CharacterCreatePage";
import CharacterPage from "./pages/CharacterPage";
import AppShell from "./components/layout/AppShell";
import TrialHomePage from "./pages/TrialHomePage";
import PreviewPage from "./pages/PreviewPage";
import { TRIAL_MODE } from "./constants/trial";

function RootLayout() {
  return (
    <div className="min-h-screen bg-canvas">
      <Outlet />
    </div>
  );
}

// 정식 버전 화면
const FULL_ROUTES = [
  { path: "/character", element: <CharacterPage /> },
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <AppHome /> },
      { path: "/diary/:date", element: <DiaryEntryPage /> },
      { path: "/storybooks", element: <StorybookLibraryPage /> },
      { path: "/storybooks/new", element: <StorybookNewPage /> },
      { path: "/storybooks/:id", element: <StorybookDetailPage /> },
      { path: "/settings", element: <SettingsPage /> },
      { path: "/characters/new", element: <CharacterCreatePage /> },
    ],
  },
];

// 체험판: 하루 이야기로 동화 만들기와 읽기만 열고, 나머지 메뉴는 정식 버전 미리보기로 보여 준다.
const TRIAL_ROUTES = [
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <TrialHomePage /> },
      { path: "/preview", element: <PreviewPage /> },
      { path: "/storybooks/:id", element: <StorybookDetailPage /> },
      { path: "/settings", element: <SettingsPage /> },
      { path: "/character", element: <PreviewPage focus="lookalike" /> },
      { path: "/characters/new", element: <PreviewPage focus="lookalike" /> },
      { path: "/diary/:date", element: <PreviewPage focus="diary" /> },
      { path: "/storybooks", element: <PreviewPage focus="library" /> },
      { path: "/storybooks/new", element: <PreviewPage focus="more" /> },
    ],
  },
];

// useBlocker(이탈 경고)를 쓰려고 data router(createBrowserRouter)를 쓴다.
const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: "/intro", element: <IntroPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/terms", element: <TermsPage /> },
      {
        element: <GuestOnly />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/signup", element: <SignupPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <RequireNoChild />,
            children: [{ path: "/onboarding", element: <OnboardingPage /> }],
          },
          {
            element: <RequireChild />,
            children: [
              ...(TRIAL_MODE ? TRIAL_ROUTES : FULL_ROUTES),
            ],
          },
        ],
      },
      { path: "/storybook", element: <Navigate to="/storybooks/new" replace /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
