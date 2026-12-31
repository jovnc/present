import { lazy, Suspense } from "react";

const PresentingScreen = lazy(() =>
  import("@/features/presenting/presenting-screen").then((module) => ({
    default: module.PresentingScreen,
  })),
);

const AuthoringScreen = lazy(() =>
  import("@/features/authoring/authoring-screen").then((module) => ({
    default: module.AuthoringScreen,
  })),
);

export function App() {
  return <Suspense>{screenAt(location.hash)}</Suspense>;
}

function screenAt(hash: string) {
  if (hash === "#/presenting") return <PresentingScreen />;
  if (hash === "#/authoring") return <AuthoringScreen />;
  return null;
}
