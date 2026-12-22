import { Suspense } from "react";
import MatchLoader from "@/components/MatchLoader";

export default function MatchPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={
        <div className="mx-auto max-w-[1700px] px-5 py-10">
          <div className="panel p-8">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full border-2 border-[#2a6b4a] border-t-[#5ee6a0] animate-spin" />
              <div>
                <p className="text-[#eef4f8] font-medium">Loading match…</p>
                <p className="text-sm text-[#7f93a6] mt-1">Preparing tactical replay.</p>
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
