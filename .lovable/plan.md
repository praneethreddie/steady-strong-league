# Live AI Training for FitStake

Add a "Train with AI" option to the existing Workouts screen. The phone camera counts repetitions on the device, estimates movement quality and coaches by voice through Sarvam. No new tab or chatbot. Workouts never count as gym attendance or affect leagues or money.

## What exists today

- Workouts keeps a list of exercises (name, sets, reps written as text, days, tutorial link, notes) and a daily tick.
- There is no workout history, set-by-set logging, weights, rest timer or exercise detail screen. Manual training and history are therefore new work.
- Sarvam chat, speech-to-text, spoken replies and a permission prompt already work in the app and will be reused.
- The gorilla coach image already has a transparent background.

## Feasibility

| Request | Verdict |
|---|---|
| Counting squats, push-ups, lunges, bicep curls | Achievable in the phone browser |
| Form score | A rough estimate from simple rules, not a validated or medical measure |
| Judging depth and left/right balance together | Not reliable from one camera: depth needs a side view, balance a front view |
| Voice coaching in Indian languages | Achievable; spoken replies need a connection and are not instant |
| Voice commands | Achievable, but tapping to talk means walking back to the phone |
| Smooth running on every phone | Unknown until tested on real devices |

Accuracy also drops in poor light, with loose clothing or with other people in view. The first use downloads roughly 17 MB of tracking files.

The suggested [Repstate](https://github.com/montasim/repstate) project is a very small, new project without bicep curls. I would use it for ideas and write FitStake's own counter, keeping its licence notice if any code is copied.

## Privacy

- Camera video and body points stay on the phone. Nothing from the camera is uploaded or stored.
- **Google usage statistics:** recent versions of the tracking library send usage data to Google with [no off switch](https://github.com/google-ai-edge/mediapipe/issues/6407), and Google [requires user consent](https://developers.google.com/edge/mediapipe/solutions/privacy) for it. I would use the older version 0.10.35. I inspected it and found no Google reporting address; a network check will confirm this.
- Tracking files are served by FitStake itself, not downloaded from third parties.
- Sarvam receives only short workout facts (exercise, counts, estimate) and voice clips you record by tapping. The permission prompt will say so. Without permission, camera and manual training still work, silently.
- Sarvam [keeps workspace data indefinitely](https://docs.sarvam.ai/api/platform/data-retention) until the account owner sets a retention period. Please set one in your Sarvam account.
- Saved history is visible only to its owner.

## Build order

**Stage 1: Camera counting**
- Training screen with camera permission, front/rear switch, placement guidance per exercise, body and lighting checks, resting-position calibration and 3-second countdown.
- Skeleton overlay and counting for the four core exercises.
- Manual count correction, pause, and automatic pause with advice when tracking is lost.
- Then you test it on your phone before I continue.

**Stage 2: Plan, sets and history**
- Choose Manual or AI training; switch without losing completed sets.
- For each exercise choose its camera type (or none), a target number of reps and a rest time.
- Sets, optional weight, rest timer, next exercise, saved history.
- Form estimate and short observations. When the camera cannot see enough it says "Unable to evaluate" instead of giving a low score.

**Stage 3: Voice and coach**
- Spoken cues in the app's six languages, with a mute button, no overlapping and a cooldown between messages.
- Tap-to-talk commands: start next set, pause, repeat, reps remaining, end workout (asks to confirm).
- Gorilla with a small speech bubble.

**Stage 4: Reports**
- Session summary, exercise-by-exercise results, comparison once there are at least two earlier sessions, and a Sarvam summary you can listen to.
- No calorie estimates.

**Later, once counting is dependable:** shoulder press, lateral raises and plank.

## Choices I made (change any)

- You pick the camera type for an exercise; the app does not guess it from the name.
- Counting and set completion never use AI text generation. AI only words the summaries, and a plain template is shown if it fails or changes a number.
- In lunges and alternating curls, each side counts as one rep, shown per side.
- Voice commands are matched against a fixed list, so AI cannot end or change a workout by misunderstanding.

## Testing

- Automated: joint angles, repetition steps, no double counting, incomplete reps, low-confidence handling, sets and rest timers, saving and retrying, camera release, Sarvam failures.
- Browser: a recorded exercise clip played in as a fake camera; layouts from 320px; denied permission; network check that no video or Google traffic leaves.
- You, on Android Chrome and iPhone Safari: 10 reps of each exercise (pass: counted 9 to 11), dim light, camera switch, leaving the app, voice in your languages.
- A native speaker should check the non-English cues.

I will report automated and real-phone results separately, and will not call something working on a phone until you have tried it.

## Technical details

- `@mediapipe/tasks-vision` pinned exactly to 0.10.35; Pose Landmarker Lite (about 5.8 MB), with the WASM runtime (about 11 MB uncompressed) self-hosted.
- Inference in a module web worker, latest frame only, duplicate timestamps skipped, adaptive rate; GPU then CPU; main-thread fallback if the worker fails.
- Pure TypeScript engine with one configuration per exercise: required landmarks, view, angle thresholds, hysteresis, minimum duration. States: ready, moving, target reached, returning, counted. Landmarks smoothed; low visibility freezes the state.
- Lazy-loaded training route; bottom navigation and floating coach hidden there. Camera, worker and screen wake lock released on exit or backgrounding. Audio unlocked by the Start tap.
- Data: add camera type, target reps and rest seconds to `workout_exercises`. New `workout_sessions` and `workout_sets` tables with owner-only access, a client-generated session ID and unique set keys to stop duplicate saves. Sets keep the exercise name so history survives deletion. No link to attendance, league or wallet tables.
- Sarvam through the existing authenticated server functions; fixed cue phrases cached; no calls per frame or per rep.

```text
camera -> pose worker -> rep engine -> screen + saved sets
          (on device)       |
                            v
              short facts -> Sarvam -> spoken coaching
```
