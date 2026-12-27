import { Suspense } from "react";
import { GamePage } from "./game-page";

export default function Page() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <GamePage />
    </Suspense>
  );
}
