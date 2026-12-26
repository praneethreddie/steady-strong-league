// Flaticon "Workout" sticker pack. The free licence needs a visible credit (StickerCredit).
import bicepCurl from "@/assets/stickers/sticker-bicep-curl.asset.json";
import calm from "@/assets/stickers/sticker-calm.asset.json";
import lunge from "@/assets/stickers/sticker-lunge.asset.json";
import pushUp from "@/assets/stickers/sticker-push-up.asset.json";
import running from "@/assets/stickers/sticker-running.asset.json";
import sideStretch from "@/assets/stickers/sticker-side-stretch.asset.json";
import skipping from "@/assets/stickers/sticker-skipping.asset.json";
import squat from "@/assets/stickers/sticker-squat.asset.json";

import sitUp from "@/assets/stickers/tutorial-sit-up.webp.asset.json";
import plank from "@/assets/stickers/tutorial-plank.webp.asset.json";
import legRaise from "@/assets/stickers/tutorial-leg-raise.webp.asset.json";
import bridge from "@/assets/stickers/tutorial-bridge.webp.asset.json";
import shoulderPress from "@/assets/stickers/tutorial-shoulder-press.webp.asset.json";
import benchPress from "@/assets/stickers/tutorial-bench-press.webp.asset.json";
import inclinePress from "@/assets/stickers/tutorial-incline-press.webp.asset.json";
import pullUp from "@/assets/stickers/tutorial-pull-up.webp.asset.json";
import dumbbells from "@/assets/stickers/tutorial-dumbbells.webp.asset.json";
import hammerCurl from "@/assets/stickers/tutorial-hammer-curl.webp.asset.json";
import barbell from "@/assets/stickers/tutorial-barbell.webp.asset.json";
import overheadPress from "@/assets/stickers/tutorial-overhead-press.webp.asset.json";
import cableMachine from "@/assets/stickers/tutorial-cable-machine.webp.asset.json";
import weightMachine from "@/assets/stickers/tutorial-weight-machine.webp.asset.json";
import kettlebell from "@/assets/stickers/tutorial-kettlebell.webp.asset.json";

export const stickers = {
  squat: squat.url,
  pushup: pushUp.url,
  lunge: lunge.url,
  curl: bicepCurl.url,
  sideStretch: sideStretch.url,
  calm: calm.url,
  running: running.url,
  skipping: skipping.url,
};

// Decorative movement/equipment cues, not instructions for exercise form.
// New equipment art: edt.im, https://www.flaticon.com/packs/workout-10 (attribution required).
export const tutorialStickers: Record<string, string> = {
  "Push-Up": stickers.pushup,
  "Bodyweight Squat": stickers.squat,
  "Forward Lunge": stickers.lunge,
  Plank: plank.url,
  "Sit-Up": sitUp.url,
  "Lying Leg Raise": legRaise.url,
  "Glute Bridge": bridge.url,
  "Pull-Up": pullUp.url,
  "Chin-Up": pullUp.url,
  "Dumbbell Bench Press": benchPress.url,
  "Incline Dumbbell Press": inclinePress.url,
  "Dumbbell Fly": dumbbells.url,
  "Dumbbell Bicep Curl": stickers.curl,
  "Hammer Curl": hammerCurl.url,
  "Concentration Curl": stickers.curl,
  "Overhead Dumbbell Tricep Extension": dumbbells.url,
  "Dumbbell Lateral Raise": dumbbells.url,
  "Dumbbell Front Raise": hammerCurl.url,
  "Dumbbell Shoulder Press": shoulderPress.url,
  "Single-Arm Dumbbell Row": hammerCurl.url,
  "Dumbbell Goblet Squat": kettlebell.url,
  "Dumbbell Romanian Deadlift": dumbbells.url,
  "Bulgarian Split Squat": stickers.lunge,
  "Barbell Bench Press": benchPress.url,
  "Barbell Back Squat": barbell.url,
  "Barbell Deadlift": barbell.url,
  "Barbell Bent-Over Row": barbell.url,
  "Barbell Bicep Curl": barbell.url,
  "Barbell Overhead Press": overheadPress.url,
  "Barbell Hip Thrust": bridge.url,
  "Leg Press": weightMachine.url,
  "Leg Extension": weightMachine.url,
  "Seated Leg Curl": weightMachine.url,
  "Pec Deck Fly": weightMachine.url,
  "Lat Pulldown": cableMachine.url,
  "Seated Cable Row": cableMachine.url,
  "Cable Tricep Pushdown": cableMachine.url,
  "Cable Crossover": cableMachine.url,
  "Cable Face Pull": cableMachine.url,
  "Rowing Machine": cableMachine.url,
};
