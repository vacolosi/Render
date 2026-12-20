const lib = require("lucide"),
  fs = require("fs");
const icons = {};
for (const name of "FolderOpen Save Undo2 Redo2 CircleHelp ArrowUpFromLine ChevronDown Layers ListTree Plus Search Grid3x3 Maximize Minimize Video SkipBack StepBack Play Pause StepForward SkipForward Repeat SlidersHorizontal RotateCcw Clapperboard ChevronLeft ChevronRight Diamond Film Spline X MousePointer2 Move Rotate3d Scaling ScanEye Eye EyeOff Box Sun Camera Lightbulb Orbit Trash2 Image Download Check Circle StopCircle Globe Lamp WallMount".split(
  " ",
)) {
  if (lib[name])
    icons[name] =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
      lib[name]
        .map(
          ([tag, a]) =>
            "<" +
            tag +
            " " +
            Object.entries(a)
              .map(([k, v]) => k + '="' + v + '"')
              .join(" ") +
            "/>",
        )
        .join("") +
      "</svg>";
}
fs.writeFileSync("icons.js", "const icons=" + JSON.stringify(icons));
