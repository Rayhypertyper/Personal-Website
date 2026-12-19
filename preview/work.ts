import scoutScreenshot from "../github-profile/assets/scout.jpg";
import { Clock, Scan, Trophy, type LucideIcon } from "lucide-react";
import { AIRCAD_TOUR_CLIP, KEYBOARD_DEMO_SRC } from "../src/tour-config";

interface Recording {
  clip: string;
  full: string;
  poster: string;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  highlight: string;
  icon: LucideIcon;
  detail: string;
  result: string;
  stack: string;
  github: string;
  devpost?: string;
  recording?: Recording;
  screenshot?: string;
}

// The short version stays readable on the index. The detail view includes
// the context for the results recorded in github-profile/README.md.
export const featured: Project[] = [
  {
    id: "aircad",
    title: "AirCAD",
    summary: "Draw in the air with a tracked marker or pen and turn sketches into 3D models.",
    highlight: "Hack the North 2026 semifinalist",
    icon: Trophy,
    detail: "Our team of four built a CAD tool that follows a marker or Bluetooth pen. I worked on tracking a green keycap, snapping shapes into place, pulling flat sketches into solids and exporting them to FreeCAD.",
    result: "Semifinalist at Hack the North 2026",
    stack: "TypeScript · Three.js · Python · OpenCV · FreeCAD",
    github: "https://github.com/changkevin51/AirCad",
    devpost: "https://devpost.com/software/aircad",
    recording: { clip: AIRCAD_TOUR_CLIP.src, full: "/aircad-demo.mp4", poster: "/aircad-demo-poster.jpg" },
  },
  {
    id: "scout",
    title: "Scout",
    summary: "Search internships across job boards and track applications.",
    highlight: "97,488 postings checked in 4m 06s",
    icon: Clock,
    detail: "I built Scout to check company career pages, job boards and internship lists in one search. It merges duplicate listings, ranks roles against my preferences and keeps track of where I’ve applied.",
    result: "One crawl checked 97,488 postings from 31 sources in 4 min 6 sec.",
    stack: "TypeScript · Node.js · SQLite · Playwright · Supabase",
    github: "https://github.com/Rayhypertyper/Scout",
    screenshot: scoutScreenshot,
  },
  {
    id: "invisiboard",
    title: "Invisiboard",
    summary: "Turn a flat surface into a keyboard with hand tracking and a webcam.",
    highlight: "Real-time detection at 24 FPS",
    icon: Scan,
    detail: "MediaPipe tracks both hands at 24 frames per second. I trained two models on the motion over time. One detects a keypress and the other identifies which key was pressed.",
    result: "94.98% press precision and 96.55% recall on 666 held-out presses from one typist with a calibrated camera.",
    stack: "Python · PyTorch · MediaPipe · NumPy · OpenCV",
    github: "https://github.com/Rayhypertyper/Invisiboard",
    recording: { clip: "/invisible-keyboard-preview.mp4", full: KEYBOARD_DEMO_SRC, poster: "/invisible-keyboard-intro-poster.jpg" },
  },
];

export const moreWork = [
  { title: "Rally", summary: "Play browser tennis with a friend on the same Wi-Fi network.", repo: "Rally" },
  { title: "HumanBench", summary: "Take the model’s place in an AI benchmark.", repo: "GPTMe" },
  { title: "Parrot", summary: "Hand off tasks by voice between event crew members.", repo: "Parrot" },
];

export const jobs = [
  {
    name: "TiriVelo", url: "https://www.tirivelo.ca/", logo: "/tirivelo-mark.png",
    dates: "Fall 2026 – Present",
    description: "I built an iOS prototype that streams live dog walks to a web dashboard. I tested GPS tracking over cellular with the phone locked, then mapped each route with its distance and duration.",
    stack: "React Native · Expo · Supabase · Next.js · MapLibre",
  },
  {
    name: "Nokia", url: "https://www.nokia.com/", logo: "/nokia-mark.png",
    dates: "Summer 2025",
    description: "I increased test coverage for Nokia’s NSP DCA platform by 80% and worked on production web apps built with React, Redux and TypeScript.",
    stack: "React · Redux · TypeScript · Cypress",
  },
];
