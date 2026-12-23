import Link from "next/link";

export const metadata = {
  title: "Method — PitchIQ",
  description: "How PitchIQ estimates pass completion, expected threat, and tactical value from StatsBomb 360 data.",
};

function Section({ id, index, title, children }: { id: string; index: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="border-t border-[#111] py-8 md:py-10 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8">
      <div className="md:col-span-4">
        <p className="font-mono text-[12px] text-[#6f6f68] mb-3">{index}</p>
        <h2 className="display text-[34px] md:text-[46px] text-[#111] leading-[0.95]">{title}</h2>
      </div>
      <div className="md:col-span-8 space-y-4 text-[15px] leading-8 text-[#3f3f3a] max-w-[760px]">
        {children}
      </div>
    </section>
  );
}

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-[#ece9e0] border border-[#d6d2c8] px-4 py-4 font-mono text-[12px] md:text-[13px] text-[#1a1a18] overflow-x-auto leading-7">
      {children}
    </div>
  );
}

export default function ModelPage() {
  return (
    <main className="mx-auto max-w-[1680px] px-5 md:px-8 py-10 md:py-14">
      <div className="border-b border-[#111] pb-10 md:pb-14">
        <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#e54b2e] mb-4 flex items-center gap-3">
          <span className="inline-block w-8 h-[2px] bg-[#e54b2e]"></span>
          Transparency / Method
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <h1 className="display text-[clamp(48px,8vw,120px)] text-[#111] leading-[0.88]">
              <span className="block">How the</span>
              <span className="block text-[#e54b2e]">model reads</span>
              <span className="block">a pass.</span>
            </h1>
          </div>
          <div className="lg:col-span-4 lg:pb-3">
            <p className="text-[16px] md:text-[18px] leading-8 text-[#3f3f3a] max-w-[420px] border-l-2 border-[#111] pl-5">
              PitchIQ is built to support analyst judgment, not replace it. This page shows what is real, what is estimated, and where the model can be wrong.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[#111]">
        <div className="py-6 md:py-8 md:pr-8 md:border-r border-[#d6d2c8] border-b md:border-b-0">
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#1f6a45] mb-3">Recorded / ground truth</p>
          <p className="text-[15px] leading-7 text-[#3f3f3a]">Event locations, pass endpoints, recipients, outcomes, timestamps, players, and 360 freeze-frame positions come directly from StatsBomb Open Data.</p>
        </div>
        <div className="py-6 md:py-8 md:px-8 md:border-r border-[#d6d2c8] border-b md:border-b-0">
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#c45a12] mb-3">Estimated / model</p>
          <p className="text-[15px] leading-7 text-[#3f3f3a]">Completion probability, expected threat gain, tactical value, and &ldquo;missed opportunity&rdquo; flags are computed by PitchIQ from the freeze frame.</p>
        </div>
        <div className="py-6 md:py-8 md:pl-8">
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#4e5f6d] mb-3">Hypothetical</p>
          <p className="text-[15px] leading-7 text-[#3f3f3a]">Alternative passes were not attempted in the match. They represent plausible options based on visible teammate positions at the moment of the pass.</p>
        </div>
      </div>

      <Section id="data" index="01" title="Data sources">
        <p>
          PitchIQ uses the public <a className="text-[#111] underline decoration-[#b8b4aa] underline-offset-4 hover:decoration-[#e54b2e]" href="https://github.com/statsbomb/open-data" target="_blank" rel="noopener noreferrer">StatsBomb Open Data</a> repository.
          Two data types are combined for each match:
        </p>
        <ul className="space-y-3 pl-0 list-none">
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Event data</strong> — every recorded on-ball action (passes, shots, carries, pressures, etc.), including timestamp, player, location, pass end location, recipient, and outcome.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">360 freeze frames</strong> — a snapshot of visible player positions around the event, including teammate/opponent labels, keeper flag, actor flag, and visible-area polygon.</li>
        </ul>
        <p className="text-[#5f5f58]">
          StatsBomb 360 frames do not always include every player on the pitch; they include players visible in the broadcast tracking frame. The analysis only uses positions present in the freeze frame.
        </p>
      </Section>

      <Section id="completion" index="02" title="Completion probability">
        <p>
          Completion probability is estimated with a transparent logistic model. The model is intentionally simple and explainable:
          it uses spatial features that a coach can reason about.
        </p>
        <Formula>
          P(complete) = σ( 2.2 − 0.045·distance − 1.4·lane_pressure − 0.9·receiver_pressure − 0.25·forward_component − 0.003·progressive_distance − 0.35·under_pressure + adjustments )
        </Formula>
        <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#111] pt-2">Features</p>
        <ul className="space-y-3 pl-0 list-none">
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Distance</strong> — Euclidean distance from passer to target in StatsBomb pitch units (120×80).</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Lane pressure</strong> — how much the pass line is obstructed by opponents. Computed by projecting opponents onto the pass segment and measuring the nearest distance within a corridor.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Receiver pressure</strong> — distance of the nearest opponent to the target location (tighter marking reduces probability).</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Direction / progression</strong> — forward and progressive passes are penalized slightly because they are generally harder than lateral/backward passes.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Passer pressure</strong> — if the event is marked as under pressure in StatsBomb data, a penalty is applied.</li>
        </ul>
        <p className="text-[#5f5f58]">
          Output is clamped to [3%, 99%] to avoid false certainty. The model is a heuristic estimator, not a trained gradient-boosted classifier.
        </p>
      </Section>

      <Section id="xt" index="03" title="Expected Threat (xT)">
        <p>
          Tactical value is based on a possession-value surface inspired by open Expected Threat (xT) models. The pitch is divided into a 12×8 grid.
          Each cell has a value representing how likely possession in that zone leads to a goal in the next few actions.
        </p>
        <Formula>
          xT_gain = xT(target_location) − xT(origin_location)
        </Formula>
        <p>
          Central and advanced zones near the opponent penalty area have higher xT. Backward or wide-safe locations have lower xT.
          This makes the model sensitive to progression into dangerous space, not just pass completion.
        </p>
        <div className="border border-[#111] p-4 md:p-5 bg-[#f5f2ea]">
          <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#111] mb-3">Simplified xT surface / attacking left → right</p>
          <div className="grid grid-cols-12 gap-px bg-[#d6d2c8] border border-[#d6d2c8] text-[9px] font-mono">
            {[
              [0.006,0.007,0.008,0.009,0.011,0.012,0.015,0.020,0.027,0.038,0.058,0.090],
              [0.007,0.008,0.009,0.011,0.013,0.015,0.019,0.026,0.037,0.055,0.085,0.130],
              [0.008,0.009,0.011,0.013,0.015,0.018,0.024,0.034,0.050,0.075,0.120,0.190],
              [0.009,0.010,0.012,0.014,0.017,0.021,0.028,0.040,0.060,0.095,0.160,0.260],
              [0.009,0.010,0.012,0.014,0.017,0.021,0.028,0.040,0.060,0.095,0.160,0.260],
              [0.008,0.009,0.011,0.013,0.015,0.018,0.024,0.034,0.050,0.075,0.120,0.190],
              [0.007,0.008,0.009,0.011,0.013,0.015,0.019,0.026,0.037,0.055,0.085,0.130],
              [0.006,0.007,0.008,0.009,0.011,0.012,0.015,0.020,0.027,0.038,0.058,0.090],
            ].flat().map((v, i) => {
              const intensity = Math.min(1, (v - 0.006) / 0.26);
              return (
                <div key={i} className="py-2 text-center" style={{ background: `rgba(229, 75, 46, ${0.04 + intensity * 0.72})`, color: intensity > 0.45 ? '#fff7f5' : '#6f6a63' }}>
                  {v.toFixed(3)}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#6f6f68] mt-3">Values represent relative goal probability from possession in that zone. Not a shot xG model.</p>
        </div>
      </Section>

      <Section id="tactical-value" index="04" title="Tactical value score">
        <p>
          The tactical value combines risk and reward. A pass can be dangerous but unlikely, or safe but unprogressive. We score options as:
        </p>
        <Formula>
          tactical_value = P(complete) × xT_gain × 100 + P(complete) × xT(target) × 8
        </Formula>
        <p>
          The first term rewards expected progression. The second gives credit for reliably reaching a valuable zone.
          This avoids over-valuing low-probability &ldquo;hero balls&rdquo; while still rewarding meaningful attacking passes.
        </p>
        <p>
          A pass is flagged as a <strong className="text-[#111]">missed opportunity</strong> when the best visible alternative has a meaningfully higher tactical value,
          a higher xT gain, and a reasonable completion probability (&gt;35%). The threshold is conservative to reduce noisy flags.
        </p>
      </Section>

      <Section id="alternatives" index="05" title="How alternatives are generated">
        <p>
          Alternatives are derived from visible teammates in the 360 freeze frame (excluding the passer). For each teammate location, PitchIQ:
        </p>
        <ul className="space-y-3 pl-0 list-none">
          <li className="pl-5 border-l border-[#d6d2c8]">skips teammates too close to the passer or too close to the actual pass target (to avoid duplicates),</li>
          <li className="pl-5 border-l border-[#d6d2c8]">computes completion probability and xT gain for a hypothetical pass to that location,</li>
          <li className="pl-5 border-l border-[#d6d2c8]">ranks options by tactical value and shows the top alternatives.</li>
        </ul>
        <p className="text-[#5f5f58]">
          This is a practical approximation. In reality, a pass target may be a space rather than a teammate&rsquo;s exact location, and player movement after the freeze frame matters.
        </p>
      </Section>

      <Section id="evaluation" index="06" title="Evaluation & validation">
        <p>
          Because this project runs on open data without hidden labels for &ldquo;missed opportunity,&rdquo; evaluation is framed honestly:
        </p>
        <ul className="space-y-3 pl-0 list-none">
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Ground-truth outcomes are real.</strong> Pass completion/incompletion comes from StatsBomb event outcomes and can be compared against model confidence qualitatively.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Feature sanity checks.</strong> The model behaves as expected: longer passes score lower, obstructed lanes score lower, and passes into marked receivers score lower.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">xT consistency.</strong> The xT surface is monotonic toward goal in central channels and aligns with common open xT models used in football analytics.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Manual tactical review.</strong> The most important validation is analyst review: does the suggested option make football sense given the freeze frame? The UI is built to make this inspection easy.</li>
        </ul>
        <div className="border border-[#d6d2c8] bg-[#ece9e0] p-4 mt-2">
          <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#111] mb-2">Recommended production evaluation / next step</p>
          <p className="text-sm text-[#4f4f49] leading-7">
            Train a calibrated pass-completion model (e.g. logistic regression / XGBoost) on historical StatsBomb events, evaluate with Brier score and log loss,
            and validate xT with possession-outcome backtests. The current heuristic is a transparent baseline suitable for an interactive demo.
          </p>
        </div>
      </Section>

      <Section id="limitations" index="07" title="Limitations">
        <ul className="space-y-3 pl-0 list-none">
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Freeze frames are partial.</strong> Not all 22 players may be visible. Off-screen options are invisible to the model.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">No velocity/body orientation.</strong> The model sees positions, not momentum, facing direction, or first-touch quality.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Alternatives are hypothetical.</strong> A teammate&rsquo;s position does not guarantee they were actually available or expecting the ball.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Heuristic completion model.</strong> Probabilities are plausible estimates, not calibrated predictions from a trained classifier.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">Context is limited.</strong> Game state, fatigue, tactical instructions, and skill profiles are not modeled.</li>
          <li className="pl-5 border-l border-[#d6d2c8]"><strong className="text-[#111]">xT is not xG.</strong> xT measures possession value, not shot quality. A high-xT pass is valuable but not the same as a shot.</li>
        </ul>
      </Section>

      <div className="border-t border-[#111] pt-8 mt-2 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#6f6f68] mb-2">Next</p>
          <h2 className="display text-[36px] md:text-[52px] text-[#111] leading-[0.95]">See it on a real match.</h2>
          <p className="text-[15px] text-[#4f4f49] mt-3 max-w-md leading-7">Open the 2022 World Cup Final and inspect passes with 360 context.</p>
        </div>
        <Link href="/match/?id=3869685&c=43&s=106" className="btn btn-primary">Open Argentina / France</Link>
      </div>
    </main>
  );
}
