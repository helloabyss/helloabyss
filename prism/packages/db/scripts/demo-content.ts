/**
 * Northline Freight — a FICTIONAL logistics company used as PRISM's demo
 * tenant. Company policies below (e.g. the following-gap standard) are
 * Northline's invented policies, not safety advice. Every screen showing this
 * tenant is labelled "Fictional demo data".
 */
import type { GenomeContent, GenomeNode } from "@prism/genome-schema";
import type { Assessment, MicroLesson } from "@prism/pedagogy-engine";

const node = (stable_id: string, kind: GenomeNode["kind"], title: string, bloom: GenomeNode["bloom_level"], difficulty: number, half: number, description: string, critical = false): GenomeNode => ({
  stable_id, kind, title, description, bloom_level: bloom, difficulty, decay_half_life_days: half, decay_source: "default_heuristic", critical, tags: [],
});

export const GENOME_V1: GenomeContent = {
  format_version: "0.1",
  role: "Last-mile delivery driver (vans)",
  nodes: [
    node("blind-zones", "concept", "Van blind zones", "understand", 0.3, 60, "Where a driver cannot see around a panel van, and why mirrors and cameras leave gaps close to the bumper."),
    node("stopping-distance", "concept", "Stopping distance and speed", "understand", 0.35, 60, "How speed, load and road surface change the distance a loaded van needs to stop."),
    node("vulnerable-road-users", "concept", "Vulnerable road users", "understand", 0.3, 60, "Pedestrians, cyclists and scooter riders in residential and urban delivery areas."),
    node("goal-walkaround", "procedure", "Get Out And Look before reversing", "apply", 0.45, 21, "Stop, get out, walk behind the van and check the path before every reverse.", true),
    node("following-gap", "procedure", "Keep the Northline following gap", "apply", 0.5, 21, "Northline policy: a 4-second gap in good conditions, 6 seconds in rain or darkness.", true),
    node("turn-scan", "procedure", "Scan mirrors and blind zones before turning", "apply", 0.55, 21, "A mirror-shoulder-mirror scan for cyclists and pedestrians before every turn.", true),
    node("pre-trip-camera", "procedure", "Pre-trip camera and mirror check", "apply", 0.3, 30, "Check rear camera, mirrors and sensors before leaving the depot."),
    node("plan-no-reverse", "decision", "Plan stops to avoid reversing", "evaluate", 0.6, 21, "Choose a stopping position that lets you leave forwards whenever you can."),
    node("gap-conditions", "decision", "Adjust the gap for conditions", "evaluate", 0.6, 21, "Decide when weather, load or traffic means you need more than the standard gap."),
    node("yield-decision", "decision", "Decide when to yield at junctions", "evaluate", 0.65, 21, "Read a junction and decide when to wait for a cyclist or pedestrian, even with right of way."),
    node("time-pressure", "soft_skill", "Push back on time pressure safely", "apply", 0.6, 45, "Tell dispatch when a route plan would force unsafe driving, using the Northline script."),
  ],
  edges: [
    { from: "blind-zones", to: "goal-walkaround", kind: "prerequisite" },
    { from: "blind-zones", to: "turn-scan", kind: "prerequisite" },
    { from: "goal-walkaround", to: "plan-no-reverse", kind: "prerequisite" },
    { from: "stopping-distance", to: "following-gap", kind: "prerequisite" },
    { from: "following-gap", to: "gap-conditions", kind: "prerequisite" },
    { from: "vulnerable-road-users", to: "turn-scan", kind: "prerequisite" },
    { from: "turn-scan", to: "yield-decision", kind: "prerequisite" },
    { from: "pre-trip-camera", to: "goal-walkaround", kind: "related" },
  ],
};

/** Branch "camera-faults": adds fault reporting (the diagnosis flagged faulty cameras). */
export const CAMERA_BRANCH_NODES: GenomeNode[] = [
  node("report-camera-fault", "procedure", "Report a camera or sensor fault", "apply", 0.25, 30, "Log a fault in the Northline driver app before leaving, and use GOAL until it is fixed."),
];
export const CAMERA_BRANCH_EDGES: GenomeContent["edges"] = [{ from: "pre-trip-camera", to: "report-camera-fault", kind: "prerequisite" }];

/** Branch "rain-and-dark": open merge request in the demo. */
export const RAIN_BRANCH_NODES: GenomeNode[] = [
  node("night-delivery", "decision", "Judge risk on dark-hours deliveries", "evaluate", 0.65, 21, "Decide how to approach unlit stops and residential streets after dark."),
];

const q = (id: string, node_id: string, bloom: MicroLesson["objectives"][number]["bloom_level"], stem: string, options: [string, boolean, string][]) => ({
  type: "question" as const,
  item: { id, node_id, bloom_level: bloom, stem, options: options.map(([text, correct, feedback]) => ({ text, correct, feedback })) },
});

export const LESSONS: MicroLesson[] = [
  {
    kind: "micro_lesson",
    title: "Van blind zones",
    node_ids: ["blind-zones"],
    objectives: [{ text: "Identify the blind zones around a panel van.", bloom_level: "understand" }],
    blocks: [
      { type: "text", heading: "What you cannot see", body: "A panel van has no rear window you can use. Your mirrors show the sides, but not the area right behind the bumper. A rear camera helps, but it shows only a narrow strip near the ground." },
      { type: "text", heading: "Where the zones are", body: "The biggest blind zone is behind the van. There are smaller zones just in front of the cab and beside the passenger door. A child, a bollard or a low wall can sit in these zones and stay out of view." },
      { type: "retrieval", prompt: "Name the three blind zones around a panel van.", model_answer: "Behind the rear bumper, just in front of the cab, and beside the passenger door." },
      q("bz-q1", "blind-zones", "understand", "Your rear camera shows a clear bay. Why could there still be something behind the van?", [
        ["The camera shows a narrow strip, so objects beside it stay hidden.", true, "Right. A camera covers a narrow strip near the ground, so objects just outside it stay hidden. That is why you still look."],
        ["The camera image lags a few seconds behind what is happening.", false, "Delay is not the main risk. The camera only covers a narrow strip, so objects beside it stay hidden. Look before you move."],
        ["Cameras do not work well in bright daylight at depots.", false, "Cameras work in daylight. The problem is their narrow view, which leaves gaps beside the strip they show. Look before you move."],
      ]),
      { type: "summary", points: ["Mirrors miss the area behind the bumper.", "Cameras show only a narrow strip.", "Small people and low objects hide in blind zones."] },
    ],
    reinforcement: { review_days: [3, 14, 45] },
  },
  {
    kind: "micro_lesson",
    title: "Get Out And Look before reversing",
    node_ids: ["goal-walkaround"],
    objectives: [{ text: "Perform a Get Out And Look check before every reverse.", bloom_level: "apply" }],
    blocks: [
      { type: "text", heading: "Why reversing needs a check", body: "Most of our low-speed van damage happens when a driver reverses. The driver cannot see the area behind the van well. A short walk around the van shows what the mirrors and camera miss." },
      { type: "retrieval", prompt: "Why do mirrors and cameras alone miss hazards when you reverse?", model_answer: "They leave blind zones close behind and beside the van." },
      { type: "worked_example", title: "Reversing into a loading bay", steps: ["Stop and set the parking brake.", "Get out and walk behind the van.", "Look for people, posts and low objects.", "Get back in, open the window and reverse slowly."] },
      { type: "faded_example", title: "Reversing on a residential street", steps: [
        { text: "Stop and set the parking brake.", blank: false },
        { text: "Get out and walk behind the van.", blank: true },
        { text: "Look for children, bins and parked cars.", blank: true },
        { text: "Reverse slowly and stop if anything moves.", blank: false },
      ] },
      q("goal-q1", "goal-walkaround", "apply", "You need to reverse into a bay at a busy depot. What do you do first?", [
        ["Stop, get out, and walk behind the van to look.", true, "Right. A walk-around shows the blind zones that mirrors and cameras miss, so you check before you move."],
        ["Reverse slowly while you watch the mirrors.", false, "Mirrors miss low objects close to the van. Get out and look first, then reverse slowly."],
        ["Sound the horn and reverse at walking pace.", false, "A horn warns people but does not show you posts or kerbs. Get out and look before you move."],
      ]),
      { type: "summary", points: ["Stop.", "Get out and look.", "Reverse slowly with the window down."] },
    ],
    reinforcement: { review_days: [2, 7, 21] },
  },
  {
    kind: "micro_lesson",
    title: "Keep the Northline following gap",
    node_ids: ["following-gap"],
    objectives: [{ text: "Measure a 4-second following gap using a fixed roadside point.", bloom_level: "apply" }],
    blocks: [
      { type: "text", heading: "The Northline standard", body: "Northline policy is a gap of at least 4 seconds behind the vehicle ahead. In rain or darkness, make it 6 seconds. A loaded van needs more room to stop than a car." },
      { type: "text", heading: "Why we count seconds", body: "Counting seconds works at any speed. A gap in metres would need a new number for every speed, so we use time instead." },
      { type: "retrieval", prompt: "What gap does Northline require in good conditions, and in rain or darkness?", model_answer: "At least 4 seconds in good conditions; 6 seconds in rain or darkness." },
      { type: "worked_example", title: "Counting the gap", steps: ["Pick a fixed point ahead, like a sign or a lamp post.", "When the vehicle ahead passes it, start counting.", "Count one thousand and one, one thousand and two, and so on.", "If you reach the point before four, ease off and count again."] },
      { type: "faded_example", title: "Counting the gap on a wet road", steps: [
        { text: "Pick a fixed point ahead.", blank: false },
        { text: "Start counting when the vehicle ahead passes it.", blank: true },
        { text: "Count to six, because the road is wet.", blank: true },
        { text: "Ease off if you reach the point too soon.", blank: true },
      ] },
      q("gap-q1", "following-gap", "apply", "It is raining. The car ahead passes a lamp post and you reach it at the count of four. What do you do?", [
        ["Ease off until the count reaches six.", true, "Right. In rain the Northline gap is 6 seconds, so four is too close. Ease off and count again."],
        ["Keep going, because four seconds meets the standard.", false, "Four seconds is the dry-weather gap. In rain it is 6, so ease off until you count six."],
        ["Flash your lights so the car ahead speeds up.", false, "Flashing does not give you more room to stop. Ease off yourself until you count six."],
      ]),
      { type: "summary", points: ["4 seconds in good conditions.", "6 seconds in rain or darkness.", "Count from a fixed point."] },
    ],
    reinforcement: { review_days: [2, 7, 21] },
  },
  {
    kind: "micro_lesson",
    title: "Scan mirrors and blind zones before turning",
    node_ids: ["turn-scan"],
    objectives: [{ text: "Perform a mirror, shoulder, mirror scan before every turn.", bloom_level: "apply" }],
    blocks: [
      { type: "text", heading: "Why turns are risky", body: "When a van turns, a cyclist can ride into the gap beside it. The cyclist is often in the blind zone by the passenger door. A scan before the turn helps you see them." },
      { type: "retrieval", prompt: "Where is a cyclist most likely to be hidden when you turn?", model_answer: "In the blind zone beside the passenger door." },
      { type: "worked_example", title: "Turning left at a junction", steps: ["Check the left mirror.", "Glance over your left shoulder at the blind zone.", "Check the left mirror again.", "Signal, then turn slowly."] },
      { type: "faded_example", title: "Turning right into a side street", steps: [
        { text: "Check the right mirror.", blank: false },
        { text: "Glance over your right shoulder.", blank: true },
        { text: "Check the mirror again.", blank: true },
        { text: "Signal, then turn slowly.", blank: true },
      ] },
      q("turn-q1", "turn-scan", "apply", "You are about to turn left. A cyclist was behind you a moment ago. What do you do?", [
        ["Check the mirror, glance over your shoulder, check again, then turn.", true, "Right. The cyclist may now be beside the van in the blind zone. The full scan finds them before you turn."],
        ["Signal early and turn, because the cyclist will see you.", false, "A signal does not show you where the cyclist is. Do the full scan before you turn."],
        ["Turn quickly to get ahead of the cyclist.", false, "Turning fast gives you less time to spot the cyclist. Scan first and turn slowly."],
      ]),
      { type: "summary", points: ["Mirror.", "Shoulder.", "Mirror.", "Then signal and turn slowly."] },
    ],
    reinforcement: { review_days: [2, 7, 21] },
  },
];

/**
 * The fault-reporting lesson as first generated: two problems the engine
 * catches (three text blocks in a row, no spaced schedule). The seed runs the
 * real auto-revise loop on it so v2 shows what the engine fixed.
 */
export const FAULT_LESSON_V1: MicroLesson = {
  kind: "micro_lesson",
  title: "Report a camera or sensor fault",
  node_ids: ["report-camera-fault"],
  objectives: [{ text: "Report a camera or sensor fault in the driver app before leaving the depot.", bloom_level: "apply" }],
  blocks: [
    { type: "text", heading: "Faults are common", body: "Rear cameras and sensors fail more often than you might think. A fault is easy to miss if you do not check before you leave." },
    { type: "text", heading: "Report it before you leave", body: "Open the driver app and tap Report a fault. Choose the part that is not working and add a photo. The workshop sees the report straight away." },
    { type: "text", heading: "Until it is fixed", body: "Keep driving the van, but use Get Out And Look before every reverse. Do not rely on a camera you know is faulty." },
    { type: "worked_example", title: "Reporting a dead camera", steps: ["Start the van and select reverse.", "See that the screen stays black.", "Open the app and tap Report a fault.", "Choose Rear camera, add a photo and send."] },
    q("fault-q1", "report-camera-fault", "apply", "Your rear camera screen is black at the start of your shift. What do you do?", [
      ["Report it in the app, then use Get Out And Look all day.", true, "Right. The report gets the camera fixed, and the walk-around keeps you safe until then."],
      ["Drive as normal and mention it at the end of the day.", false, "Waiting means a day of reversing without the camera. Report it now and use Get Out And Look."],
      ["Refuse to take the van out until it is fixed.", false, "A dead camera alone does not ground the van. Report it and use Get Out And Look until it is fixed."],
    ]),
  ],
};

export const ASSESSMENT: Assessment = {
  kind: "assessment",
  title: "Safe driving: final check",
  node_ids: ["goal-walkaround", "following-gap", "turn-scan", "blind-zones", "report-camera-fault"],
  objectives: [
    { text: "Decide the safe action before reversing in an unfamiliar stop.", bloom_level: "evaluate" },
    { text: "Apply the Northline following gap in changing conditions.", bloom_level: "apply" },
    { text: "Perform a blind-zone scan before turning.", bloom_level: "apply" },
  ],
  pass_mark: 0.8,
  items: [
    { id: "fa-1", node_id: "goal-walkaround", bloom_level: "evaluate", stem: "You arrive at a new stop with a narrow drive. The camera works. Which plan is safest?", options: [
      { text: "Get out and look, then reverse in slowly so you can leave forwards.", correct: true, feedback: "Right. A walk-around covers the camera's gaps, and reversing in first lets you drive out forwards." },
      { text: "Drive in forwards and reverse out onto the street later.", correct: false, feedback: "Reversing onto a street is harder to check. Look first, reverse in, and leave forwards." },
      { text: "Reverse in using the camera, since it is working today.", correct: false, feedback: "The camera leaves gaps beside its strip. Get out and look before you reverse in." },
    ] },
    { id: "fa-2", node_id: "following-gap", bloom_level: "apply", stem: "It is dark and dry. What following gap does Northline require?", options: [
      { text: "At least 6 seconds.", correct: true, feedback: "Right. Darkness calls for the 6-second gap, even when the road is dry." },
      { text: "At least 4 seconds.", correct: false, feedback: "Four seconds is the gap for good conditions. In darkness the policy is 6 seconds." },
      { text: "At least 2 seconds.", correct: false, feedback: "Two seconds is too close for a loaded van. In darkness keep at least 6 seconds." },
    ] },
    { id: "fa-3", node_id: "turn-scan", bloom_level: "apply", stem: "Before a left turn, what is the correct scan order?", options: [
      { text: "Mirror, shoulder, mirror, then signal and turn.", correct: true, feedback: "Right. The shoulder check covers the blind zone the mirror misses, and the second mirror check confirms it." },
      { text: "Signal, turn, then check the mirror.", correct: false, feedback: "Checking after you turn is too late. Scan mirror, shoulder, mirror before you turn." },
      { text: "Mirror only, because the shoulder check takes your eyes off the road.", correct: false, feedback: "The mirror leaves a blind zone by the door. A quick shoulder glance covers it, so do the full scan." },
    ] },
    { id: "fa-4", node_id: "blind-zones", bloom_level: "understand", stem: "Which area around a panel van is the largest blind zone?", options: [
      { text: "The area right behind the rear bumper.", correct: true, feedback: "Right. Behind the bumper is the largest zone, which is why you get out and look before reversing." },
      { text: "The lane to the right of the driver's door.", correct: false, feedback: "The right mirror covers that lane well. The largest blind zone is right behind the rear bumper." },
      { text: "The road far ahead of the windscreen.", correct: false, feedback: "You can see far ahead clearly. The largest blind zone is right behind the rear bumper." },
    ] },
    { id: "fa-5", node_id: "report-camera-fault", bloom_level: "apply", stem: "Your parking sensor beeps all the time, even with nothing near. What do you do?", options: [
      { text: "Report the fault in the app and use Get Out And Look until it is fixed.", correct: true, feedback: "Right. A faulty sensor cannot be trusted, so report it and rely on the walk-around." },
      { text: "Turn the sensor off and carry on as normal.", correct: false, feedback: "Turning it off hides the fault from the workshop. Report it and use Get Out And Look." },
      { text: "Ignore the beeps and trust the camera instead.", correct: false, feedback: "One faulty aid is a reason to check, not to trust another. Report it and use Get Out And Look." },
    ] },
  ],
};

/** First-attempt correctness rates by item, used to simulate learner records (fictional). */
export const ITEM_RATES: Record<string, number> = {
  "bz-q1": 0.9, "goal-q1": 0.86, "gap-q1": 0.68, "turn-q1": 0.55, "fault-q1": 0.82,
  "fa-1": 0.62, "fa-2": 0.7, "fa-3": 0.57, "fa-4": 0.97, "fa-5": 0.84,
};
