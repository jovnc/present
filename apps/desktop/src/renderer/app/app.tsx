import { AppInfoPanel } from "@/features/app-info/app-info-panel";

export function App() {
  return (
    <main className="flex h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold">Present</h1>
      <AppInfoPanel />
    </main>
  );
}
