import { lazy, Suspense } from "react";

const PresentingScreen = lazy(() =>
  import("@/features/presenting/presenting-screen").then((module) => ({
    default: module.PresentingScreen,
  })),
);

export function App() {
  if (location.hash !== "#/presenting") return null;
  return (
    <Suspense>
      <PresentingScreen />
    </Suspense>
  );
}
