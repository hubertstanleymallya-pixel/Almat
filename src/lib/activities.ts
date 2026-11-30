// Activity & sport library. MET values are approximations taken from the
// Compendium of Physical Activities (Ainsworth et al., 2011 / 2024 update).
// Energy estimates derived from METs are population averages, shown as estimates.
// The library is plain data so it can be served from the backend later and
// extended without an app update (see docs/ROADMAP.md, "Remote catalogue").

export type Intensity = "light" | "moderate" | "vigorous";
export type ActivityCategory =
  | "Team sport" | "Racket sport" | "Combat" | "Endurance" | "Gym" | "Mind & body"
  | "Outdoor" | "Water" | "Winter" | "Dance" | "Daily life" | "Other sport";

export type Activity = { id: string; name: string; category: ActivityCategory; met: number };

const A = (id: string, name: string, category: ActivityCategory, met: number): Activity => ({ id, name, category, met });

export const ACTIVITIES: Activity[] = [
  A("football", "Football (soccer), match", "Team sport", 10), A("football-casual", "Football, casual kickabout", "Team sport", 7),
  A("futsal", "Futsal", "Team sport", 9), A("basketball", "Basketball, game", "Team sport", 8),
  A("basketball-shoot", "Basketball, shooting around", "Team sport", 4.5), A("volleyball", "Volleyball", "Team sport", 4),
  A("beach-volleyball", "Beach volleyball", "Team sport", 8), A("rugby", "Rugby", "Team sport", 8.3),
  A("touch-rugby", "Touch rugby", "Team sport", 6.3), A("cricket", "Cricket", "Team sport", 4.8),
  A("netball", "Netball", "Team sport", 7), A("handball", "Handball", "Team sport", 12),
  A("hockey", "Field hockey", "Team sport", 7.8), A("ice-hockey", "Ice hockey", "Team sport", 8),
  A("baseball", "Baseball / softball", "Team sport", 5), A("american-football", "American football", "Team sport", 8),
  A("ultimate", "Ultimate frisbee", "Team sport", 8), A("water-polo", "Water polo", "Water", 10),
  A("tennis-singles", "Tennis, singles", "Racket sport", 8), A("tennis-doubles", "Tennis, doubles", "Racket sport", 6),
  A("table-tennis", "Table tennis", "Racket sport", 4), A("badminton", "Badminton, social", "Racket sport", 5.5),
  A("badminton-comp", "Badminton, competitive", "Racket sport", 7), A("padel", "Padel", "Racket sport", 6),
  A("squash", "Squash", "Racket sport", 12), A("pickleball", "Pickleball", "Racket sport", 4.5),
  A("boxing-bag", "Boxing, punching bag", "Combat", 5.5), A("boxing-spar", "Boxing, sparring", "Combat", 7.8),
  A("kickboxing", "Kickboxing", "Combat", 10.3), A("martial-arts", "Martial arts (karate, taekwondo)", "Combat", 10.3),
  A("judo", "Judo / jiu-jitsu", "Combat", 10.3), A("wrestling", "Wrestling", "Combat", 6),
  A("fencing", "Fencing", "Combat", 6), A("tai-chi", "Tai chi", "Mind & body", 3),
  A("walking-slow", "Walking, slow (3 km/h)", "Endurance", 2.8), A("walking", "Walking, moderate (5 km/h)", "Endurance", 3.5),
  A("walking-brisk", "Walking, brisk (6.4 km/h)", "Endurance", 5), A("nordic-walking", "Nordic walking", "Endurance", 4.8),
  A("running-8", "Running, 8 km/h", "Endurance", 8.3), A("running-10", "Running, 10 km/h", "Endurance", 9.8),
  A("running-12", "Running, 12 km/h", "Endurance", 11.8), A("running-14", "Running, 14 km/h", "Endurance", 12.8),
  A("sprinting", "Sprint intervals", "Endurance", 14), A("trail-running", "Trail running", "Endurance", 9),
  A("treadmill-walk", "Treadmill, walking incline", "Gym", 6), A("treadmill-run", "Treadmill, running", "Gym", 9),
  A("cycling-leisure", "Cycling, leisure (<16 km/h)", "Endurance", 4), A("cycling-moderate", "Cycling, 19–22 km/h", "Endurance", 8),
  A("cycling-fast", "Cycling, 22–25 km/h", "Endurance", 10), A("mountain-biking", "Mountain biking", "Outdoor", 8.5),
  A("stationary-bike", "Stationary bike, moderate", "Gym", 6.8), A("spin-class", "Spin class", "Gym", 8.5),
  A("rowing-machine", "Rowing machine, moderate", "Gym", 7), A("rowing-boat", "Rowing / canoeing", "Water", 5.8),
  A("elliptical", "Elliptical trainer", "Gym", 5), A("stair-climber", "Stair climber machine", "Gym", 9),
  A("stair-climbing", "Climbing stairs", "Daily life", 8.8), A("skipping", "Skipping rope", "Gym", 11),
  A("weightlifting", "Weight training, general", "Gym", 3.5), A("weightlifting-vig", "Weight training, vigorous", "Gym", 6),
  A("powerlifting", "Powerlifting", "Gym", 6), A("crossfit", "CrossFit-style circuit", "Gym", 8),
  A("circuit", "Circuit training", "Gym", 8), A("calisthenics", "Calisthenics", "Gym", 3.8),
  A("calisthenics-vig", "Calisthenics, vigorous", "Gym", 8), A("hiit", "HIIT", "Gym", 8),
  A("kettlebell", "Kettlebell training", "Gym", 9.8), A("aerobics", "Aerobics class", "Gym", 7.3),
  A("step-aerobics", "Step aerobics", "Gym", 7.5), A("yoga-hatha", "Yoga, hatha", "Mind & body", 2.5),
  A("yoga-power", "Yoga, power / vinyasa", "Mind & body", 4), A("pilates", "Pilates", "Mind & body", 3),
  A("stretching", "Stretching / mobility", "Mind & body", 2.3), A("meditation-walk", "Meditative walking", "Mind & body", 2.5),
  A("swimming-leisure", "Swimming, leisurely", "Water", 6), A("swimming-laps", "Swimming laps, moderate", "Water", 7),
  A("swimming-fast", "Swimming laps, vigorous", "Water", 9.8), A("aqua-aerobics", "Water aerobics", "Water", 5.5),
  A("surfing", "Surfing", "Water", 3), A("kayaking", "Kayaking", "Water", 5),
  A("snorkelling", "Snorkelling", "Water", 5), A("paddleboard", "Stand-up paddleboarding", "Water", 6),
  A("skiing-downhill", "Skiing, downhill", "Winter", 5.3), A("skiing-xc", "Skiing, cross-country", "Winter", 9),
  A("snowboarding", "Snowboarding", "Winter", 5.3), A("ice-skating", "Ice skating", "Winter", 5.5),
  A("hiking", "Hiking", "Outdoor", 6), A("hiking-hills", "Hiking with pack, hills", "Outdoor", 7.8),
  A("rock-climbing", "Rock climbing", "Outdoor", 8), A("bouldering", "Bouldering", "Outdoor", 5.8),
  A("skateboarding", "Skateboarding", "Outdoor", 5), A("roller-skating", "Roller skating", "Outdoor", 7),
  A("horse-riding", "Horse riding", "Outdoor", 5.5), A("golf-walk", "Golf, walking", "Other sport", 4.8),
  A("golf-cart", "Golf, with cart", "Other sport", 3.5), A("gymnastics", "Gymnastics", "Other sport", 3.8),
  A("athletics-jumps", "Athletics, jumps/throws", "Other sport", 6), A("bowling", "Bowling", "Other sport", 3.8),
  A("darts", "Darts", "Other sport", 2.5), A("frisbee", "Frisbee, casual", "Other sport", 3),
  A("dancing", "Dancing, general", "Dance", 5), A("zumba", "Zumba", "Dance", 6.5),
  A("ballet", "Ballet / modern dance", "Dance", 5), A("traditional-dance", "Traditional dance (e.g. ngoma)", "Dance", 5.5),
  A("salsa", "Salsa / social dancing", "Dance", 4.5), A("hip-hop", "Hip-hop dance", "Dance", 7.3),
  A("housework", "Household chores, general", "Daily life", 3.3), A("cleaning-vig", "Cleaning, vigorous (mopping, scrubbing)", "Daily life", 3.5),
  A("gardening", "Gardening", "Daily life", 3.8), A("digging", "Digging / farm work", "Daily life", 5),
  A("carrying-water", "Carrying water / loads", "Daily life", 5), A("cooking", "Cooking, active", "Daily life", 2.5),
  A("childcare", "Playing with children, active", "Daily life", 4), A("moving-furniture", "Moving furniture", "Daily life", 5.8),
  A("cycling-commute", "Cycling to work", "Daily life", 6.8), A("walking-dog", "Walking the dog", "Daily life", 3),
];

export function intensityOf(met: number): Intensity {
  return met < 3 ? "light" : met < 6 ? "moderate" : "vigorous";
}

export function difficultyOf(met: number): "Easy" | "Medium" | "Hard" {
  return met < 4 ? "Easy" : met < 8 ? "Medium" : "Hard";
}

const BENEFITS: Record<ActivityCategory, string> = {
  "Team sport": "Cardiovascular fitness, agility, coordination and social connection.",
  "Racket sport": "Hand–eye coordination, reaction speed, footwork and heart health.",
  Combat: "Power, conditioning, coordination and confidence.",
  Endurance: "Heart and lung fitness, endurance and mood.",
  Gym: "Strength, muscle, bone health and conditioning.",
  "Mind & body": "Mobility, balance, breathing and stress relief.",
  Outdoor: "Leg strength, endurance, balance and time in nature.",
  Water: "Low-impact full-body conditioning, gentle on the joints.",
  Winter: "Leg strength, balance and endurance.",
  Dance: "Coordination, rhythm, cardio fitness and enjoyment.",
  "Daily life": "Everyday movement that adds up for health.",
  "Other sport": "Skill, coordination and enjoyable movement.",
};

const SAFETY: Record<ActivityCategory, string> = {
  "Team sport": "Warm up first, wear suitable footwear, and stop if you feel joint pain.",
  "Racket sport": "Warm up shoulders and ankles; build session length gradually.",
  Combat: "Train under a qualified coach, use protective gear, and avoid head contact when learning.",
  Endurance: "Increase distance gradually (about 10% per week), hydrate, and avoid peak heat.",
  Gym: "Learn technique with light loads first; never train through sharp pain.",
  "Mind & body": "Move within a comfortable range; skip poses that cause pain.",
  Outdoor: "Tell someone your route, carry water, and check weather conditions.",
  Water: "Swim only where it is safe and supervised; never swim alone.",
  Winter: "Use proper equipment and lessons; respect conditions and fatigue.",
  Dance: "Wear supportive footwear and warm up ankles and hips.",
  "Daily life": "Lift with your legs and keep loads close to your body.",
  "Other sport": "Warm up and use appropriate equipment.",
};

export function activityInfo(a: Activity) {
  return { intensity: intensityOf(a.met), difficulty: difficultyOf(a.met), benefits: BENEFITS[a.category], safety: SAFETY[a.category] };
}

export const ACTIVITY_SOURCE = "Compendium of Physical Activities (MET values, approximate)";
