import { Suspense } from "react";
import MatchLoader from "@/components/MatchLoader";

export default function MatchPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={
        <div className="mx-auto max-w-[1680px] px-5 md:px-8 py-10">
          <div className="border border-[#111] p-8 md:p-10">
            <div className="flex items-center gap-5">
              <div className="w-10 h-10 border border-[#111] border-t-[#e54b2e] animate-spin" />
              <div>
                <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#6f6f68] mb-1">Loading</p>
                <p className="text-[#111] font-medium text-lg">Preparing the match replay</p>
                <p className="text-sm text-[#5f5f58] mt-1">Fetching event stream and 360 freeze frames.</p>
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
