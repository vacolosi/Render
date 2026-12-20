const lib = require("lucide"),
  fs = require("fs"),
  icons = {};
for (const name of "PanelsTopLeft FilePlus2 FolderOpen Save Undo2 Redo2 CircleHelp ArrowUpFromLine ChevronDown ChevronLeft ChevronRight Layers ListTree Plus Search Grid3x3 Maximize Minimize Video SkipBack Play Pause Repeat SlidersHorizontal RotateCcw Clapperboard Diamond Film Spline X MousePointer2 Move Rotate3d Scaling ScanEye Eye EyeOff Box Sun Camera Lightbulb Orbit Trash2 Image Download Check Circle Globe Lamp StopCircle Package Shapes SwatchBook Upload Magnet Crosshair Copy Files Focus Aperture Mountain MapPin GripVertical Replace Boxes LayoutGrid PanelLeft TreePine Palette Settings2 Folder Archive SquarePen Lock Link Unlink WandSparkles VolumeX Volume2".split(
  " ",
)) {
  if (!lib[name]) throw Error(name);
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
fs.writeFileSync("glyphs.js", "const icons=" + JSON.stringify(icons));
