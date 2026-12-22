import Link from "next/link";

export const metadata = {
  title: "Model & Methodology — PitchIQ",
  description: "How PitchIQ estimates pass completion, expected threat, and tactical value from StatsBomb 360 data.",
};

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="panel p-6 md:p-7">
      <h2 className="text-xl font-semibold text-[#f1f6fa] mb-3">{title}</h2>
      <div className="space-y-3 text-[15px] leading-7 text-[#9fb0c0]">{children}</div>
    </section>
  );
}

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-[#0c141d] border border-[#1f2f3f] rounded-lg px-4 py-3 font-mono text-[13px] text-[#cfe6d8] overflow-x-auto">
      {children}
    </div>
  );
}

export default function ModelPage() {
  return (
    <main className="mx-auto max-w-[1100px] px-5 py-8 space-y-5">
      <div className="mb-2">
        <p className="label mb-3">Transparency</p>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-[#f1f6fa]">Model & methodology</h1>
        <p className="mt-4 text-lg leading-8 text-[#93a5b6] max-w-3xl">
          PitchIQ is designed to support analyst judgment, not replace it. This page explains what data is real,
          what is estimated, how the model works, and where it can be wrong.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="panel p-5">
          <div className="text-[#8fe7b8] text-sm font-semibold mb-1">Recorded (ground truth)</div>
          <p className="text-sm text-[#93a5b6] leading-6">Event locations, pass endpoints, recipients, outcomes, timestamps, players, and 360 freeze-frame positions come directly from StatsBomb Open Data.</p>
        </div>
        <div className="panel p-5">
          <div className="text-[#f5d58a] text-sm font-semibold mb-1">Estimated (model)</div>
          <p className="text-sm text-[#93a5b6] leading-6">Completion probability, expected threat gain, tactical value, and &ldquo;missed opportunity&rdquo; flags are computed by PitchIQ from the freeze frame.</p>
        </div>
        <div className="panel p-5">
          <div className="text-[#8fc2ff] text-sm font-semibold mb-1">Hypothetical</div>
          <p className="text-sm text-[#93a5b6] leading-6">Alternative passes were not attempted in the match. They represent plausible options based on visible teammate positions at the moment of the pass.</p>
        </div>
      </div>

      <Section id="data" title="Data sources">
        <p>
          PitchIQ uses the public <a className="text-[#8fe7b8] hover:underline" href="https://github.com/statsbomb/open-data" target="_blank" rel="noopener noreferrer">StatsBomb Open Data</a> repository.
          Two data types are combined for each match:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-[#dce8f2]">Event data</strong> — every recorded on-ball action (passes, shots, carries, pressures, etc.), including timestamp, player, location, pass end location, recipient, and outcome.</li>
          <li><strong className="text-[#dce8f2]">360 freeze frames</strong> — a snapshot of visible player positions around the event, including teammate/opponent labels, keeper flag, actor flag, and visible-area polygon.</li>
        </ul>
        <p>
          StatsBomb 360 frames do not always include every player on the pitch; they include players visible in the broadcast tracking frame. The analysis only uses positions present in the freeze frame.
        </p>
      </Section>

      <Section id="completion" title="Pass completion probability model">
        <p>
          Completion probability is estimated with a transparent logistic model. The model is intentionally simple and explainable:
          it uses spatial features that a coach can reason about.
        </p>
        <Formula>
          P(complete) = σ( 2.2 − 0.045·distance − 1.4·lane_pressure − 0.9·receiver_pressure − 0.25·forward_component − 0.003·progressive_distance − 0.35·under_pressure + adjustments )
        </Formula>
        <p className="font-medium text-[#dce8f2]">Features</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-[#dce8f2]">Distance</strong> — Euclidean distance from passer to target in StatsBomb pitch units (120×80).</li>
          <li><strong className="text-[#dce8f2]">Lane pressure</strong> — how much the pass line is obstructed by opponents. Computed by projecting opponents onto the pass segment and measuring the nearest distance within a corridor.</li>
          <li><strong className="text-[#dce8f2]">Receiver pressure</strong> — distance of the nearest opponent to the target location (tighter marking reduces probability).</li>
          <li><strong className="text-[#dce8f2]">Direction / progression</strong> — forward and progressive passes are penalized slightly because they are generally harder than lateral/backward passes.</li>
          <li><strong className="text-[#dce8f2]">Passer pressure</strong> — if the event is marked as under pressure in StatsBomb data, a penalty is applied.</li>
        </ul>
        <p>
          Output is clamped to [3%, 99%] to avoid false certainty. The model is a heuristic estimator, not a trained gradient-boosted classifier.
        </p>
      </Section>

      <Section id="xt" title="Expected Threat (xT)">
        <p>
          Tactical value is based on a possession-value surface inspired by open Expected Threat (xT) models. The pitch is divided into a 12×8 grid.
          Each cell has a value representing how likely possession in that zone leads to a goal in the next few actions.
        </p>
        <p>
          PitchIQ uses bilinear interpolation over this grid to compute:
        </p>
        <Formula>
          xT_gain = xT(target_location) − xT(origin_location)
        </Formula>
        <p>
          Central and advanced zones near the opponent penalty area have higher xT. Backward or wide-safe locations have lower xT.
          This makes the model sensitive to progression into dangerous space, not just pass completion.
        </p>
        <div className="bg-[#0c141d] border border-[#1f2f3f] rounded-lg p-4">
          <p className="text-sm text-[#c9d7e3] font-medium mb-2">Simplified xT surface (attacking left → right)</p>
          <div className="grid grid-cols-12 gap-0.5 text-[9px] font-mono">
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
                <div key={i} className="rounded-sm py-1.5 text-center" style={{ background: `rgba(61, 220, 132, ${0.06 + intensity * 0.5})`, color: intensity > 0.45 ? '#eafff3' : '#9bb8a8' }}>
                  {v.toFixed(3)}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#6f8296] mt-2">Values represent relative goal probability from possession in that zone. Not a shot xG model.</p>
        </div>
      </Section>

      <Section id="tactical-value" title="Tactical value score">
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
          A pass is flagged as a <strong className="text-[#f5d58a]">missed opportunity</strong> when the best visible alternative has a meaningfully higher tactical value,
          a higher xT gain, and a reasonable completion probability (&gt;35%). The threshold is conservative to reduce noisy flags.
        </p>
      </Section>

      <Section id="alternatives" title="How alternatives are generated">
        <p>
          Alternatives are derived from visible teammates in the 360 freeze frame (excluding the passer). For each teammate location, PitchIQ:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>skips teammates too close to the passer or too close to the actual pass target (to avoid duplicates),</li>
          <li>computes completion probability and xT gain for a hypothetical pass to that location,</li>
          <li>ranks options by tactical value and shows the top alternatives.</li>
        </ul>
        <p>
          This is a practical approximation. In reality, a pass target may be a space rather than a teammate&rsquo;s exact location, and player movement after the freeze frame matters.
        </p>
      </Section>

      <Section id="evaluation" title="Evaluation & validation">
        <p>
          Because this project runs on open data without hidden labels for &ldquo;missed opportunity,&rdquo; evaluation is framed honestly:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-[#dce8f2]">Ground-truth outcomes are real.</strong> Pass completion/incompletion comes from StatsBomb event outcomes and can be compared against model confidence qualitatively.</li>
          <li><strong className="text-[#dce8f2]">Feature sanity checks.</strong> The model behaves as expected: longer passes score lower, obstructed lanes score lower, and passes into marked receivers score lower.</li>
          <li><strong className="text-[#dce8f2]">xT consistency.</strong> The xT surface is monotonic toward goal in central channels and aligns with common open xT models used in football analytics.</li>
          <li><strong className="text-[#dce8f2]">Manual tactical review.</strong> The most important validation is analyst review: does the suggested option make football sense given the freeze frame? The UI is built to make this inspection easy.</li>
        </ul>
        <div className="bg-[#121c16] border border-[#244a36] rounded-lg p-4 mt-2">
          <p className="text-sm text-[#cfead9] font-medium mb-1">Recommended production evaluation (next step)</p>
          <p className="text-sm text-[#93b3a1] leading-6">
            Train a calibrated pass-completion model (e.g. logistic regression / XGBoost) on historical StatsBomb events, evaluate with Brier score and log loss,
            and validate xT with possession-outcome backtests. The current heuristic is a transparent baseline suitable for an interactive demo.
          </p>
        </div>
      </Section>

      <Section id="limitations" title="Limitations">
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-[#dce8f2]">Freeze frames are partial.</strong> Not all 22 players may be visible. Off-screen options are invisible to the model.</li>
          <li><strong className="text-[#dce8f2]">No velocity/body orientation.</strong> The model sees positions, not momentum, facing direction, or first-touch quality.</li>
          <li><strong className="text-[#dce8f2]">Alternatives are hypothetical.</strong> A teammate&rsquo;s position does not guarantee they were actually available or expecting the ball.</li>
          <li><strong className="text-[#dce8f2]">Heuristic completion model.</strong> Probabilities are plausible estimates, not calibrated predictions from a trained classifier.</li>
          <li><strong className="text-[#dce8f2]">Context is limited.</strong> Game state, fatigue, tactical instructions, and skill profiles are not modeled.</li>
          <li><strong className="text-[#dce8f2]">xT is not xG.</strong> xT measures possession value, not shot quality. A high-xT pass is valuable but not the same as a shot.</li>
        </ul>
      </Section>

      <div className="panel p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#f1f6fa]">See it on a real match</h2>
          <p className="text-sm text-[#8ea0b2] mt-1">Open the 2022 World Cup Final and inspect passes with 360 context.</p>
        </div>
        <Link href="/match/?id=3869685&c=43&s=106" className="btn btn-primary">Open Argentina vs France</Link>
      </div>
    </main>
  );
}
