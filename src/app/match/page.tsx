import { Suspense } from "react";
import MatchLoader from "@/components/MatchLoader";

export default function MatchPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={
        <div className="mx-auto max-w-[1600px] px-5 py-10">
          <div className="panel p-8">
            <div className="flex items-center gap-4">
              <div className="w-9 h-9 rounded-full border-2 border-[#d8d7d1] border-t-[#1f5c3f] animate-spin" />
              <div>
                <p className="text-[#1f2421] font-medium">Loading match…</p>
                <p className="text-sm text-[#6a726d] mt-1">Preparing the replay.</p>
              </div>
            </div>
          </div>
        </div>
      }>
        <MatchLoader />
      </Suspense>
    </main>
  );
}
