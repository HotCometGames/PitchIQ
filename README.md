# PitchIQ

PitchIQ is an AI-powered soccer tactical analysis platform that helps coaches and analysts identify missed passing opportunities and evaluate player decision-making using real match data.

It replays professional matches with **StatsBomb Open Data + 360 positional freeze frames**, compares the actual pass against visible alternative options, and estimates completion probability, expected threat (xT) gain, and overall tactical value.

## Features

- **Match browser** — select real matches from competitions with 360 data (World Cup, Euro, Women's competitions, and more).
- **Interactive tactical replay** — 2D pitch with player positions, ball location, actual pass, and alternative passing lanes.
- **Decision analysis** — compares the chosen pass vs. visible alternatives with model-estimated completion probability, xT gain, and tactical value.
- **Missed opportunity detection** — automatically flags passes where a higher-value option was available.
- **Player report** — passing volume, completion rate, missed opportunities, and cumulative missed value.
- **Team patterns** — pitch-zone heatmap showing where missed opportunities occur.
- **Model transparency** — dedicated page explaining data sources, formulas, evaluation approach, and limitations.

## Data & Method

- **Recorded (ground truth):** StatsBomb event and 360 freeze-frame data.
- **Estimated (model):** completion probability, xT gain, tactical value, and missed-opportunity flags.
- **Hypothetical:** alternative passes are not actual match outcomes.

See the in-app **Model & Method** page for details.

## Tech Stack

- Next.js (App Router, static export)
- TypeScript
- Tailwind CSS
- StatsBomb Open Data (events + 360)

## Local Development

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Build (static)

```bash
npm run build
```

The static site is exported to `out/`.

## Deployment

This repo includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) that builds and deploys the static site to GitHub Pages on pushes to `main`.

## Data Credit

Data provided by [StatsBomb Open Data](https://github.com/statsbomb/open-data).  
Please review and follow the StatsBomb Open Data license/terms when using or redistributing the data.

## Limitations

- 360 freeze frames may not include every player on the pitch.
- The completion model is a transparent heuristic baseline (not a calibrated ML classifier).
- Alternatives are hypothetical and based on visible positions at the moment of the pass.
- The tool supports analyst judgment; it does not replace tactical context.
