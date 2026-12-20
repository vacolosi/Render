// Drive the three scene clocks at fixed intervals, independent of display refresh.

function exportDialog() {
  if (recording) return pause();
  pause();
  modal(
    "Export • " + w().title,
    '<div class="options"><label>Resolution <select id="quality"><option value="1280">1280 × 544</option><option value="1920">1920 × 816</option><option value="800">800 × 340</option></select></label></div>Frame-by-frame WebM · 30 fps · silent',
    [
      ["Film", "Render full sequence · 55 s", () => renderMovie(true)],
      [
        "Video",
        "Render this scene · " + w().duration + " s",
        () => renderMovie(false),
      ],
      ["Image", "Save current frame · PNG", () => renderMovie(false, true)],
      ["Circle", "Quick recording · viewport size", quick],
    ],
  );
}
function quick() {
  if (!slot().ready) return toast("Still loading the scene");
  t = 0;
  post("record");
  recording = true;
  document.body.classList.add("record");
  el("export").innerHTML = icons.StopCircle + " Stop";
  play();
}
async function renderMovie(full, still = false) {
  const width = +el("quality").value,
    height = (width * 17) / 40;
  const j = (job = {
    full,
    still,
    width,
    height,
    index,
    t,
    sel,
    n: 0,
    count: still ? 1 : 30 * (full ? 55 : w().duration),
  });
  try {
    modal(
      still ? "Saving frame" : "Rendering video",
      '<div id="progress"></div><progress></progress>Keep this tab open during export.',
      [["X", "Cancel", () => finish(j)]],
    );
    $("dialog").oncancel = () => finish(j);
    el("close").onclick = () => finish(j);
    if (!still) {
      const config = {
        codec: "vp8",
        width,
        height,
        framerate: 30,
        bitrate: width * 7000,
        latencyMode: "realtime",
      };
      if (
        !window.VideoEncoder ||
        !(await VideoEncoder.isConfigSupported(config)).supported
      )
        throw Error("VP8 encoder unavailable. Try quick recording.");
      if (j !== job) return;
      j.target = new WebMMuxer.ArrayBufferTarget();
      j.mux = new WebMMuxer.Muxer({
        target: j.target,
        video: { codec: "V_VP8", width, height, frameRate: 30 },
      });
      j.encoder = new VideoEncoder({
        output: (chunk, meta) => j.mux.addVideoChunk(chunk, meta),
        error: (e) => finish(j, e),
      });
      j.encoder.configure(config);
    }
    advance(j);
  } catch (e) {
    finish(j, e);
  }
}
function advance(j) {
  if (job !== j) return;
  const sec = j.n / 30,
    i = j.full ? (sec >= 31 ? 2 : sec >= 16 ? 1 : 0) : j.index;
  if (index !== i) go(i, 0);
  const frame = slot().frame;
  frame.style.cssText =
    "visibility:visible;width:" +
    j.width +
    "px;height:" +
    j.height +
    "px;transform-origin:top left;transform:scale(" +
    stage.clientWidth / j.width +
    ")";
  t = j.still ? j.t : sec - (j.full ? w().start : 0);
  sync();
  el("progress").textContent =
    w().title + "   ·   " + (j.n + 1) + " / " + j.count;
  $("progress").value = j.n / j.count;
  j.queued = true;
}
function captureTick(s) {
  const j = job;
  if (!s.ready || s.busy || !j.queued || j.encoder?.encodeQueueSize > 5) return;
  j.queued = false;
  s.busy = true;
  dirty = false;
  post("frame", {
    time: t,
    ...values(),
    capture: j.still ? "still" : "movie",
    timestamp: Math.round((j.n * 1e6) / 30),
  });
}
async function accept(m) {
  const j = job;
  if (!j) {
    m.frame?.close();
    return;
  }
  try {
    if (m.blob) {
      download(m.blob, "png");
      return finish(j);
    }
    const f = m.frame;
    if (f.displayWidth !== j.width || f.displayHeight !== j.height) {
      f.close();
      return advance(j);
    }
    try {
      j.encoder.encode(f, { keyFrame: j.n % 60 === 0 });
    } finally {
      f.close();
    }
    if (++j.n < j.count) return advance(j);
    await j.encoder.flush();
    if (j !== job) return;
    j.mux.finalize();
    download(
      new Blob([j.target.buffer], { type: "video/webm" }),
      "webm",
      j.full,
    );
    finish(j);
  } catch (e) {
    finish(j, e);
  }
}
function finish(j, err) {
  if (j !== job) return;
  job = null;
  if (j.encoder && j.encoder.state !== "closed") j.encoder.close();
  $("dialog").close();
  $("dialog").oncancel = null;
  el("close").onclick = () => $("dialog").close();
  slots.forEach((s) => (s.frame.style.cssText = ""));
  go(j.index, j.t);
  select(j.sel);
  if (err) toast(String(err).slice(0, 160));
}
el("export").onclick = exportDialog;
