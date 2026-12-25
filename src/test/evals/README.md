# Ringo scope checks

These synthetic cases test fitness, wellbeing, unrelated requests, abuse, disguised bypasses and unsafe requests. Expected labels follow the owner's fitness-only and safety requirements. They are not production-wide accuracy measurements.

The live scope gate passed all 23 cases on 25 December 2026. Raw outcomes are saved in `ringo-scope-baseline.json`. The gate is a proxy: seven authenticated browser turns additionally checked actual replies and persistence. All unrelated, abusive and bypass turns were refused. Recovery replies initially gave the wrong tomorrow date and interpreted an empty food log as eating nothing; urgent replies included irrelevant league details and conditional emergency wording. The app now corrects explicit relative-day dates, keeps empty logs distinct from eating nothing, and supplies focused English emergency support for recognized current chest/breathing symptoms and imminent self-harm statements.

## Run a fresh scope check

With SARVAM_API_KEY available securely in the server environment:

```sh
bun src/test/evals/run-ringo-scope.ts /tmp/ringo-scope-new-run.json
```

The output path must not already exist. The runner refuses occupied paths before calling Sarvam. It preserves all errors and outcomes and does not retry. Expected labels are never sent to the model. This is a real provider test; normal unit tests use mocks and do not establish model quality.

Limitations: one attempt per scope case; browser checks share the signed-in member's history; no held-out benchmark, clinical review or real-phone voice test. Multilingual scope decisions were checked in Telugu and Hindi; explicit calendar and urgent-reply guards are English-focused. Token usage and cost were not exposed by the adapter and remain unknown.
