import { lazy, Suspense } from "react";

const PresentScreen = lazy(() =>
  import("@/features/presenting/present-screen").then((module) => ({
    default: module.PresentScreen,
  })),
);

export function App() {
  if (location.hash !== "#/present") return null;
  return (
    <Suspense>
      <PresentScreen />
    </Suspense>
  );
}
