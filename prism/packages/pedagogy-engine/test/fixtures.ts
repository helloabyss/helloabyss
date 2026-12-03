import type { Assessment, MicroLesson, NodeInfo } from "../src";

export const nodes: Record<string, NodeInfo> = {
  "reversing-goal": { kind: "procedure", bloom_level: "apply", decay_half_life_days: 21, title: "Get Out And Look before reversing" },
  "hazard-scan": { kind: "concept", bloom_level: "understand", decay_half_life_days: 30, title: "Hazard scanning" },
};

const fb = (s: string) => s;

export const goodLesson: MicroLesson = {
  kind: "micro_lesson",
  title: "Reversing safely with Get Out And Look",
  node_ids: ["reversing-goal"],
  objectives: [{ text: "Perform a Get Out And Look check before reversing a delivery van.", bloom_level: "apply" }],
  blocks: [
    { type: "text", heading: "Why reversing matters", body: "Most low-speed van damage happens when reversing. You cannot see the area behind the van well. A quick walk around the van shows you what the mirrors miss." },
    { type: "retrieval", prompt: "Why do mirrors alone miss hazards when reversing?", model_answer: "Mirrors leave blind spots low and close behind the van." },
    { type: "worked_example", title: "Reversing into a loading bay", steps: ["Stop and set the parking brake.", "Get out and walk behind the van.", "Look for people, posts and low objects.", "Get back in and reverse slowly with the window down."] },
    { type: "faded_example", title: "Reversing on a residential street", steps: [{ text: "Stop and set the parking brake.", blank: false }, { text: "Get out and walk behind the van.", blank: true }, { text: "Look for children, bins and cars.", blank: true }, { text: "Reverse slowly and stop if anything moves.", blank: false }] },
    {
      type: "question",
      item: {
        id: "q1", node_id: "reversing-goal", bloom_level: "apply",
        stem: "You need to reverse into a bay at a busy depot. What do you do first?",
        options: [
          { text: "Stop, get out, and walk behind the van to look.", correct: true, feedback: fb("Right. A walk-around shows the blind spots that mirrors and cameras miss, so you check before you move.") },
          { text: "Reverse slowly while watching the mirrors.", correct: false, feedback: fb("Mirrors miss low objects close to the van. Get out and look first, then reverse slowly.") },
          { text: "Sound the horn and reverse at walking pace.", correct: false, feedback: fb("A horn warns people but does not show you posts or kerbs. Get out and look before you move.") },
        ],
      },
    },
    { type: "summary", points: ["Stop.", "Get out and look.", "Reverse slowly."] },
  ],
  reinforcement: { review_days: [2, 7, 21] },
};

export const badLesson: MicroLesson = {
  kind: "micro_lesson",
  title: "Reversing",
  node_ids: ["reversing-goal"],
  objectives: [{ text: "Understand the importance of reversing safety.", bloom_level: "evaluate" }],
  blocks: [
    { type: "text", body: Array(40).fill("Operational considerations notwithstanding, organisational responsibilities encompass comprehensive situational evaluation methodologies.").join(" ") },
    { type: "text", body: "Fun fact: the first motor vehicle was invented in 1886 by an engineer in Germany who liked bicycles." },
    { type: "text", body: "Reversing requires attention." },
    {
      type: "question",
      item: {
        id: "q1", node_id: "reversing-goal", bloom_level: "remember",
        stem: "Which of these is not a reversing hazard?",
        options: [
          { text: "A child", correct: false, feedback: "Wrong" },
          { text: "All of the above", correct: true, feedback: "" },
        ],
      },
    },
  ],
};

export const goodAssessment: Assessment = {
  kind: "assessment",
  title: "Reversing check",
  node_ids: ["reversing-goal"],
  objectives: [{ text: "Decide when a walk-around is required before reversing.", bloom_level: "evaluate" }],
  pass_mark: 0.8,
  items: [
    {
      id: "a1", node_id: "reversing-goal", bloom_level: "evaluate",
      stem: "A driver has a working rear camera and the bay looks empty. Should they still walk around first?",
      options: [
        { text: "Yes, cameras miss low and close objects.", correct: true, feedback: "Correct. Cameras have blind zones near the bumper, so a walk-around is still required." },
        { text: "No, the camera covers the whole area.", correct: false, feedback: "Cameras do not show everything near the bumper. Policy is to walk around before every reverse." },
        { text: "Only if a supervisor is watching.", correct: false, feedback: "The check protects people whether or not anyone is watching. Walk around every time you reverse." },
      ],
    },
  ],
};
