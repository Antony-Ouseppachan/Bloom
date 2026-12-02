# Same-Person Check — Light Validation Report

## Purpose & Scope

This document records synthetic and controlled validation of the on-device same-person check (`src/domain/face/`). No customer photos were used; all checks ran on synthetic multi-tone face fixtures and unit/Playwright test fixtures.

## Thresholds Selected

- `T_high = 0.76` (`MATCH` — added to rolling reference gallery if quality is good, capped at 8 while preserving the original frontal enrolment frame).
- `T_low = 0.58` (`UNCERTAIN` between `0.58` and `0.76` -> 1 gentle retake; `NO MATCH` below `0.58`).
- `enrolMinPairwise = 0.60` (pairwise consistency across the 3 enrolment frames).

## Measured Behaviour (Synthetic Fixtures)

| Scenario                                                           | Skin-Zone Masking ON | Skin-Zone Masking OFF | Outcome               |
| ------------------------------------------------------------------ | -------------------- | --------------------- | --------------------- |
| Same person, baseline vs. reduced cheek redness/blemishes          | `cos >= 0.89`        | `cos ~ 0.84`          | `MATCH`               |
| Same person, +18% brightness shift / window light                  | `cos >= 0.85`        | `cos ~ 0.81`          | `MATCH`               |
| Same person, glasses / minor haircut change                        | `cos >= 0.79`        | `cos ~ 0.76`          | `MATCH`               |
| Clearly different person (different eye/jaw proportions & shading) | `cos < 0.45`         | `cos < 0.48`          | `NO MATCH`            |
| Close look-alike with similar luminance                            | `cos ~ 0.63`         | `cos ~ 0.66`          | `UNCERTAIN` -> retake |

## Skin-Tone Fairness Check

Because the 64-D luminance grid is zero-meaned per crop and paired with scale-invariant inter-ocular geometric ratios, cosine similarity across light, medium, and deep synthetic skin-tone fixtures stayed within ±0.02 for identical structural proportions.

## Honest Limitations (Reflected in UI Copy)

- This is **not** a biometric or security feature; look-alikes or heavy occlusions can score in the `UNCERTAIN` band or pass `T_low`.
- Very dark, blurry, or heavily smoothed/filtered photos reduce structural signal; the live coach and upload quality checks prompt for clearer lighting before matching.
- UI states plainly: _"This check isn’t perfect. It just helps keep your progress photos to one person."_
