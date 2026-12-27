// Usage: node forge-match/compare-phone.mjs original.MOV rendered.webm
// Keep the phone's presentation timestamps (the recording is variable-rate).
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
const [, , phone, render, stem = "Culpeper-Night"] = process.argv;
if (!existsSync(phone) || !existsSync(render))
  throw Error("Supply a phone recording and the exported portrait movie.");
const ffmpeg = process.env.FFMPEG || "ffmpeg";
const font = (process.env.PUB_FONT || "C:/Windows/Fonts/seguisb.ttf")
  .replaceAll("\\", "/")
  .replace(":", "\\:");
const text = (value, x, y, size, color = "f2f3ef") =>
  `drawtext=fontfile='${font}':text='${value}':x=${x}:y=${y}:fontsize=${size}:fontcolor=0x${color}`;
const frames = "setpts=PTS-STARTPTS,fps=30,scale=720:1280,setsar=1";
const label = [
  text("PHONE", 32, 20, 28),
  text("MERIDIAN", 756, 20, 28, "f1c890"),
  text("THE CULPEPER   /   LONDON", 387, 24, 20, "aac2c4"),
  text("3D WALKTHROUGH", 1190, 24, 20, "aac2c4"),
].join(",");
const stack = `[0:v]${frames},pad=724:1280:0:0:color=0x102027[p];[1:v]${frames}[m];[p][m]hstack=inputs=2:shortest=1,pad=1444:1350:0:70:color=0x102027,${label}[pair]`;
const credits =
  "Head scans by Setrakian, ARmediaLab, bellus3d and thunk3d.scanner. Adapted under CC BY 4.0. https://github.com/vacolosi/Render/blob/main/Culpeper-Cast-Credits.md";
const output = (name, src) => [
  "-map",
  src,
  "-map",
  "0:a:0",
  "-c:a",
  "copy",
  "-c:v",
  "libx264",
  "-crf",
  "15",
  "-preset",
  "veryfast",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  "-metadata",
  "comment=" + credits,
  "-t",
  "40.84",
  name + ".mp4",
];
execFileSync(
  ffmpeg,
  [
    "-nostdin",
    "-hide_banner",
    "-loglevel",
    "error",
    "-n",
    "-i",
    phone,
    "-i",
    render,
    "-filter_complex",
    stack,
    ...output(stem + "-Compare", "[pair]"),
    ...output(stem, "1:v:0"),
  ],
  { stdio: "inherit" },
);
