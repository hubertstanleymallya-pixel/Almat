// Exercise library used by the workout generator and guided workout mode.
// Demonstration videos: ALMAT links to a YouTube search for the exact exercise name
// rather than embedding unverified video IDs. A curated, verified exercise→video table
// (YouTube Data API + editorial review) is a documented Phase-2 task.

export type Equipment = "none" | "dumbbells" | "resistance-band" | "pull-up-bar" | "bench" | "kettlebell" | "mat";
export type ExCategory = "warm-up" | "strength" | "core" | "cardio" | "mobility" | "cool-down";
export type Muscle = "chest" | "shoulders" | "back" | "arms" | "legs" | "glutes" | "core" | "full-body";

export type Exercise = {
  id: string;
  name: string;
  category: ExCategory;
  muscles: Muscle[];
  equipment: Equipment[]; // all required
  level: 1 | 2 | 3; // 1 beginner … 3 advanced
  mode: "reps" | "time";
  reps?: number; // per set at level baseline
  seconds?: number;
  impact: "low" | "high";
  met: number;
  steps: string[];
  mistakes: string[];
  easier?: string; // exercise id
  harder?: string;
  avoidIf?: ("knees" | "back" | "shoulders" | "wrists")[];
};

const E = (e: Exercise) => e;

export const EXERCISES: Exercise[] = [
  // Warm-up
  E({ id: "march", name: "Marching in place", category: "warm-up", muscles: ["legs"], equipment: [], level: 1, mode: "time", seconds: 45, impact: "low", met: 3.5, steps: ["Stand tall.", "Lift knees alternately to hip height.", "Swing arms naturally and breathe steadily."], mistakes: ["Leaning back", "Holding the breath"] }),
  E({ id: "arm-circles", name: "Arm circles", category: "warm-up", muscles: ["shoulders"], equipment: [], level: 1, mode: "time", seconds: 30, impact: "low", met: 2.5, steps: ["Arms out to the sides.", "Make small circles, gradually larger.", "Reverse direction halfway."], mistakes: ["Shrugging shoulders", "Moving too fast"] }),
  E({ id: "hip-circles", name: "Hip circles", category: "warm-up", muscles: ["glutes", "core"], equipment: [], level: 1, mode: "time", seconds: 30, impact: "low", met: 2.5, steps: ["Hands on hips, feet hip-width.", "Draw slow circles with the hips.", "Reverse halfway."], mistakes: ["Locking the knees"] }),
  E({ id: "jumping-jacks", name: "Jumping jacks", category: "warm-up", muscles: ["full-body"], equipment: [], level: 1, mode: "time", seconds: 40, impact: "high", met: 8, steps: ["Jump feet out while raising arms overhead.", "Jump back to start.", "Land softly on the balls of the feet."], mistakes: ["Landing flat-footed", "Knees caving in"], easier: "step-jacks", avoidIf: ["knees"] }),
  E({ id: "step-jacks", name: "Step jacks", category: "warm-up", muscles: ["full-body"], equipment: [], level: 1, mode: "time", seconds: 40, impact: "low", met: 4, steps: ["Step one foot out while raising arms.", "Return and repeat on the other side."], mistakes: ["Rushing the movement"], harder: "jumping-jacks" }),
  E({ id: "inchworm", name: "Inchworm", category: "warm-up", muscles: ["full-body"], equipment: [], level: 2, mode: "reps", reps: 6, impact: "low", met: 4, steps: ["Hinge forward and place hands on the floor.", "Walk hands out to a plank.", "Walk hands back and stand up."], mistakes: ["Sagging hips in plank"], avoidIf: ["wrists"] }),
  // Strength — lower
  E({ id: "squat", name: "Bodyweight squat", category: "strength", muscles: ["legs", "glutes"], equipment: [], level: 1, mode: "reps", reps: 12, impact: "low", met: 5, steps: ["Feet shoulder-width, toes slightly out.", "Sit hips back and down, chest up.", "Push through the whole foot to stand."], mistakes: ["Knees caving inward", "Heels lifting", "Rounding the back"], easier: "chair-squat", harder: "jump-squat", avoidIf: [] }),
  E({ id: "chair-squat", name: "Sit-to-stand (chair squat)", category: "strength", muscles: ["legs", "glutes"], equipment: [], level: 1, mode: "reps", reps: 10, impact: "low", met: 3.5, steps: ["Stand in front of a sturdy chair.", "Sit down with control.", "Stand up without using your hands if possible."], mistakes: ["Dropping into the chair"], harder: "squat" }),
  E({ id: "jump-squat", name: "Jump squat", category: "strength", muscles: ["legs", "glutes"], equipment: [], level: 3, mode: "reps", reps: 10, impact: "high", met: 8, steps: ["Squat down.", "Jump explosively.", "Land softly straight into the next squat."], mistakes: ["Stiff-legged landings"], easier: "squat", avoidIf: ["knees"] }),
  E({ id: "lunge", name: "Reverse lunge", category: "strength", muscles: ["legs", "glutes"], equipment: [], level: 2, mode: "reps", reps: 10, impact: "low", met: 5, steps: ["Step one foot back.", "Lower until both knees are ~90°.", "Drive through the front heel to return. Alternate legs."], mistakes: ["Front knee collapsing inward", "Leaning forward"], easier: "chair-squat", avoidIf: ["knees"] }),
  E({ id: "glute-bridge", name: "Glute bridge", category: "strength", muscles: ["glutes", "legs", "core"], equipment: [], level: 1, mode: "reps", reps: 15, impact: "low", met: 3.5, steps: ["Lie on your back, knees bent, feet flat.", "Squeeze glutes to lift hips.", "Pause, then lower slowly."], mistakes: ["Arching the lower back", "Pushing through toes"], harder: "single-leg-bridge" }),
  E({ id: "single-leg-bridge", name: "Single-leg glute bridge", category: "strength", muscles: ["glutes", "legs"], equipment: [], level: 2, mode: "reps", reps: 10, impact: "low", met: 4, steps: ["Bridge position with one leg extended.", "Lift hips using the planted leg.", "Switch sides each set."], mistakes: ["Hips tilting"], easier: "glute-bridge" }),
  E({ id: "goblet-squat", name: "Goblet squat", category: "strength", muscles: ["legs", "glutes", "core"], equipment: ["dumbbells"], level: 2, mode: "reps", reps: 10, impact: "low", met: 5.5, steps: ["Hold a dumbbell at your chest.", "Squat between your knees, chest proud.", "Stand tall and squeeze glutes."], mistakes: ["Rounding the upper back"], easier: "squat" }),
  E({ id: "db-rdl", name: "Dumbbell Romanian deadlift", category: "strength", muscles: ["legs", "glutes", "back"], equipment: ["dumbbells"], level: 2, mode: "reps", reps: 10, impact: "low", met: 5, steps: ["Hold dumbbells in front of thighs.", "Hinge at the hips with soft knees, back flat.", "Return by driving hips forward."], mistakes: ["Rounding the back", "Bending knees into a squat"], avoidIf: ["back"] }),
  E({ id: "calf-raise", name: "Calf raise", category: "strength", muscles: ["legs"], equipment: [], level: 1, mode: "reps", reps: 15, impact: "low", met: 3, steps: ["Stand tall, hold a wall for balance.", "Rise onto the balls of the feet.", "Lower slowly."], mistakes: ["Bouncing"] }),
  E({ id: "kb-swing", name: "Kettlebell swing", category: "strength", muscles: ["glutes", "legs", "back", "core"], equipment: ["kettlebell"], level: 3, mode: "reps", reps: 15, impact: "low", met: 9.8, steps: ["Hinge and hike the bell between the legs.", "Snap hips forward to float it to chest height.", "Let it fall back into the hinge."], mistakes: ["Lifting with the arms", "Squatting instead of hinging"], avoidIf: ["back"] }),
  // Strength — upper
  E({ id: "pushup", name: "Push-up", category: "strength", muscles: ["chest", "arms", "shoulders", "core"], equipment: [], level: 2, mode: "reps", reps: 10, impact: "low", met: 3.8, steps: ["Hands just wider than shoulders, body in a line.", "Lower chest toward the floor.", "Press back up keeping the core tight."], mistakes: ["Sagging hips", "Flaring elbows to 90°"], easier: "incline-pushup", harder: "decline-pushup", avoidIf: ["wrists", "shoulders"] }),
  E({ id: "incline-pushup", name: "Incline push-up", category: "strength", muscles: ["chest", "arms", "shoulders"], equipment: [], level: 1, mode: "reps", reps: 10, impact: "low", met: 3.5, steps: ["Hands on a table or wall edge.", "Lower chest to the edge.", "Press away."], mistakes: ["Head poking forward"], harder: "pushup", avoidIf: ["wrists"] }),
  E({ id: "decline-pushup", name: "Decline push-up", category: "strength", muscles: ["chest", "shoulders", "arms"], equipment: [], level: 3, mode: "reps", reps: 8, impact: "low", met: 4.5, steps: ["Feet on a raised surface.", "Lower chest with control.", "Press up."], mistakes: ["Losing the straight body line"], easier: "pushup", avoidIf: ["wrists", "shoulders"] }),
  E({ id: "chair-dip", name: "Chair triceps dip", category: "strength", muscles: ["arms", "shoulders"], equipment: [], level: 2, mode: "reps", reps: 10, impact: "low", met: 4, steps: ["Hands on a sturdy chair behind you.", "Bend elbows to lower your body.", "Press back up."], mistakes: ["Shoulders shrugging up", "Going too deep"], avoidIf: ["shoulders", "wrists"] }),
  E({ id: "db-row", name: "One-arm dumbbell row", category: "strength", muscles: ["back", "arms"], equipment: ["dumbbells"], level: 1, mode: "reps", reps: 10, impact: "low", met: 4, steps: ["Support one hand on a bench or chair.", "Pull the dumbbell toward the hip.", "Lower with control. Switch sides."], mistakes: ["Twisting the torso", "Shrugging"] }),
  E({ id: "db-press", name: "Dumbbell shoulder press", category: "strength", muscles: ["shoulders", "arms"], equipment: ["dumbbells"], level: 2, mode: "reps", reps: 10, impact: "low", met: 4, steps: ["Dumbbells at shoulder height.", "Press overhead without arching your back.", "Lower slowly."], mistakes: ["Arching the lower back"], avoidIf: ["shoulders"] }),
  E({ id: "db-curl", name: "Dumbbell biceps curl", category: "strength", muscles: ["arms"], equipment: ["dumbbells"], level: 1, mode: "reps", reps: 12, impact: "low", met: 3, steps: ["Elbows by your sides.", "Curl weights up.", "Lower slowly."], mistakes: ["Swinging the body"] }),
  E({ id: "db-bench", name: "Dumbbell bench press", category: "strength", muscles: ["chest", "arms", "shoulders"], equipment: ["dumbbells", "bench"], level: 2, mode: "reps", reps: 10, impact: "low", met: 4.5, steps: ["Lie on a bench, dumbbells over chest.", "Lower to chest level.", "Press up."], mistakes: ["Bouncing the weights"] }),
  E({ id: "band-row", name: "Resistance band row", category: "strength", muscles: ["back", "arms"], equipment: ["resistance-band"], level: 1, mode: "reps", reps: 12, impact: "low", met: 3.5, steps: ["Anchor the band at chest height.", "Pull handles to your ribs, squeezing shoulder blades.", "Return slowly."], mistakes: ["Leaning back"] }),
  E({ id: "band-pull-apart", name: "Band pull-apart", category: "strength", muscles: ["back", "shoulders"], equipment: ["resistance-band"], level: 1, mode: "reps", reps: 15, impact: "low", met: 3, steps: ["Hold the band at shoulder height.", "Pull it apart to your chest.", "Return slowly."], mistakes: ["Shrugging"] }),
  E({ id: "pullup", name: "Pull-up", category: "strength", muscles: ["back", "arms"], equipment: ["pull-up-bar"], level: 3, mode: "reps", reps: 5, impact: "low", met: 8, steps: ["Hang with hands just wider than shoulders.", "Pull chest toward the bar.", "Lower fully with control."], mistakes: ["Kipping", "Half reps"], easier: "dead-hang", avoidIf: ["shoulders"] }),
  E({ id: "dead-hang", name: "Dead hang", category: "strength", muscles: ["back", "arms"], equipment: ["pull-up-bar"], level: 1, mode: "time", seconds: 20, impact: "low", met: 3, steps: ["Grip the bar.", "Hang with shoulders gently engaged.", "Breathe steadily."], mistakes: ["Fully relaxed shoulders"], harder: "pullup", avoidIf: ["shoulders"] }),
  // Core
  E({ id: "plank", name: "Forearm plank", category: "core", muscles: ["core", "shoulders"], equipment: [], level: 1, mode: "time", seconds: 30, impact: "low", met: 3.8, steps: ["Forearms under shoulders.", "Body in a straight line, glutes squeezed.", "Breathe and hold."], mistakes: ["Hips sagging", "Hips piked high"], easier: "knee-plank", harder: "plank-shoulder-tap" }),
  E({ id: "knee-plank", name: "Kneeling plank", category: "core", muscles: ["core"], equipment: [], level: 1, mode: "time", seconds: 25, impact: "low", met: 3, steps: ["Forearms and knees on the floor.", "Straight line from head to knees.", "Hold and breathe."], mistakes: ["Arching the back"], harder: "plank" }),
  E({ id: "plank-shoulder-tap", name: "Plank shoulder taps", category: "core", muscles: ["core", "shoulders"], equipment: [], level: 2, mode: "reps", reps: 16, impact: "low", met: 4, steps: ["High plank, feet wide.", "Tap opposite shoulder without rocking hips.", "Alternate sides."], mistakes: ["Rocking hips"], easier: "plank", avoidIf: ["wrists"] }),
  E({ id: "dead-bug", name: "Dead bug", category: "core", muscles: ["core"], equipment: [], level: 1, mode: "reps", reps: 12, impact: "low", met: 3, steps: ["On your back, arms up, knees at 90°.", "Extend opposite arm and leg, keeping low back down.", "Return and alternate."], mistakes: ["Low back lifting off the floor"] }),
  E({ id: "bird-dog", name: "Bird dog", category: "core", muscles: ["core", "back", "glutes"], equipment: [], level: 1, mode: "reps", reps: 12, impact: "low", met: 3, steps: ["On hands and knees.", "Extend opposite arm and leg.", "Pause, return, alternate."], mistakes: ["Rotating the hips"] }),
  E({ id: "side-plank", name: "Side plank", category: "core", muscles: ["core"], equipment: [], level: 2, mode: "time", seconds: 20, impact: "low", met: 3.5, steps: ["Lie on your side, forearm under shoulder.", "Lift hips into a straight line.", "Hold, then switch sides."], mistakes: ["Hips dropping"], avoidIf: ["shoulders"] }),
  E({ id: "mountain-climber", name: "Mountain climbers", category: "cardio", muscles: ["core", "full-body"], equipment: [], level: 2, mode: "time", seconds: 30, impact: "high", met: 8, steps: ["High plank.", "Drive knees toward chest alternately.", "Keep hips level."], mistakes: ["Bouncing hips"], easier: "plank", avoidIf: ["wrists"] }),
  // Cardio
  E({ id: "high-knees", name: "High knees", category: "cardio", muscles: ["legs", "full-body"], equipment: [], level: 2, mode: "time", seconds: 30, impact: "high", met: 8, steps: ["Run in place driving knees up.", "Pump the arms.", "Stay light on your feet."], mistakes: ["Leaning back"], easier: "march", avoidIf: ["knees"] }),
  E({ id: "burpee", name: "Burpee", category: "cardio", muscles: ["full-body"], equipment: [], level: 3, mode: "reps", reps: 8, impact: "high", met: 8, steps: ["Squat and place hands down.", "Jump or step feet back to plank.", "Return and stand or jump."], mistakes: ["Sagging in the plank"], easier: "squat-thrust-step", avoidIf: ["knees", "wrists"] }),
  E({ id: "squat-thrust-step", name: "Step-back burpee (no jump)", category: "cardio", muscles: ["full-body"], equipment: [], level: 2, mode: "reps", reps: 8, impact: "low", met: 5, steps: ["Squat, hands down.", "Step feet back to plank one at a time.", "Step in and stand."], mistakes: ["Rushing"], harder: "burpee", avoidIf: ["wrists"] }),
  E({ id: "skater", name: "Skater hops", category: "cardio", muscles: ["legs", "glutes"], equipment: [], level: 2, mode: "time", seconds: 30, impact: "high", met: 7, steps: ["Leap side to side.", "Land softly on one foot.", "Swing arms across."], mistakes: ["Knee collapsing on landing"], easier: "step-jacks", avoidIf: ["knees"] }),
  E({ id: "shadow-box", name: "Shadow boxing", category: "cardio", muscles: ["arms", "shoulders", "core"], equipment: [], level: 1, mode: "time", seconds: 45, impact: "low", met: 5.5, steps: ["Stagger stance, guard up.", "Throw relaxed jabs and crosses.", "Stay light and rotate from the hips."], mistakes: ["Locking elbows"] }),
  // Mobility / cool-down
  E({ id: "cat-cow", name: "Cat–cow", category: "mobility", muscles: ["back", "core"], equipment: [], level: 1, mode: "time", seconds: 40, impact: "low", met: 2.3, steps: ["On hands and knees.", "Round the spine, then gently arch.", "Move with your breath."], mistakes: ["Forcing the range"] }),
  E({ id: "worlds-greatest", name: "World's greatest stretch", category: "mobility", muscles: ["legs", "glutes", "back"], equipment: [], level: 2, mode: "reps", reps: 6, impact: "low", met: 2.5, steps: ["Step into a deep lunge.", "Place hand down and rotate the other arm up.", "Alternate sides."], mistakes: ["Rushing"] }),
  E({ id: "hamstring-stretch", name: "Standing hamstring stretch", category: "cool-down", muscles: ["legs"], equipment: [], level: 1, mode: "time", seconds: 40, impact: "low", met: 2.3, steps: ["Heel on a low step, leg straight.", "Hinge forward from the hips.", "Hold, then switch."], mistakes: ["Rounding the back"] }),
  E({ id: "quad-stretch", name: "Standing quad stretch", category: "cool-down", muscles: ["legs"], equipment: [], level: 1, mode: "time", seconds: 40, impact: "low", met: 2.3, steps: ["Hold a wall.", "Bring heel toward glutes.", "Hold, switch sides."], mistakes: ["Arching the back"] }),
  E({ id: "childs-pose", name: "Child's pose", category: "cool-down", muscles: ["back"], equipment: [], level: 1, mode: "time", seconds: 45, impact: "low", met: 2, steps: ["Kneel and sit back on your heels.", "Reach arms forward.", "Breathe slowly."], mistakes: ["Holding the breath"] }),
  E({ id: "chest-opener", name: "Chest opener stretch", category: "cool-down", muscles: ["chest", "shoulders"], equipment: [], level: 1, mode: "time", seconds: 30, impact: "low", met: 2, steps: ["Clasp hands behind your back.", "Lift chest and gently draw hands down.", "Breathe."], mistakes: ["Shrugging"] }),
  E({ id: "breathing", name: "Box breathing", category: "cool-down", muscles: ["core"], equipment: [], level: 1, mode: "time", seconds: 60, impact: "low", met: 1.3, steps: ["Inhale 4 seconds.", "Hold 4.", "Exhale 4.", "Hold 4. Repeat."], mistakes: ["Straining"] }),
];

export function getExercise(id: string) {
  return EXERCISES.find((e) => e.id === id);
}

export function youtubeSearchUrl(name: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercise proper form tutorial`)}`;
}
