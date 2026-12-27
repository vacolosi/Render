import { soundtrack } from "./rain.js";
import { download } from "./io.js";
export async function exportShot(
  api,
  d,
  width,
  movie,
  progress,
  { ratio: format = 0, fps = 30, samples = 1, audio = false } = {},
) {
  const r = api.renderer,
    c = api.canvas,
    ratio = r.getPixelRatio(),
    aspect = api.camera.aspect,
    height = 2 * Math.round(width / (format || aspect) / 2),
    view = api.read(),
    elapsed = api.elapsed;
  let encoder, fail, track;
  const size = [c.clientWidth, c.clientHeight];
  try {
    api.clean(true);
    api.camera.aspect = width / height;
    api.camera.updateProjectionMatrix();
    r.setPixelRatio(1);
    r.setSize(width, height, false);
    if (!movie) {
      // Refresh dependent render targets after an aspect change.
      if (d.tour) api.paintFrame();
      api.paintFrame();
      const image = await new Promise((resolve) =>
        c.toBlob(resolve, "image/png"),
      );
      if (!image) throw Error("Could not capture this frame");
      download(image, d.name + ".png");
      return;
    }
    const target = new WebMMuxer.ArrayBufferTarget(),
      mux = new WebMMuxer.Muxer({
        target,
        ...(audio
          ? {
              audio: {
                codec: "A_OPUS",
                sampleRate: 48000,
                numberOfChannels: 2,
              },
              firstTimestampBehavior: "offset",
            }
          : {}),
        video: { codec: "V_VP8", width, height, frameRate: fps },
      });
    if (audio) track = soundtrack(mux);
    encoder = new VideoEncoder({
      output: (chunk, meta) => mux.addVideoChunk(chunk, meta),
      error: (e) => (fail = e),
    });
    encoder.configure({
      codec: "vp8",
      width,
      height,
      bitrate: Math.min(width * 11600, 48000000),
      framerate: fps,
      latencyMode: "realtime",
    });
    const count = Math.round(d.duration * fps);
    const plate = samples === 1 ? c : document.createElement("canvas");
    let ctx;
    if (samples > 1) {
      plate.width = width;
      plate.height = height;
      ctx = plate.getContext("2d", { alpha: false });
    }
    // Use the actual shutter time within each frame, without stretching the
    // last frame to the end of the recording.
    const phone = d.tour && d.path.length === 165;
    const shutter = phone ? 0.72 : 0.5;
    for (let i = 0; i < count; i++) {
      progress(i / count);
      if (fail) throw fail;
      // Extra temporal samples on the fast rotations at the two ends of the bar.
      const seconds = i / fps;
      const taps =
        phone &&
        samples === 2 &&
        ((seconds > 23.9 && seconds < 25.6) ||
          (seconds > 27 && seconds < 30) ||
          (seconds > 32.8 && seconds < 34.7) ||
          (seconds > 0.9 && seconds < 5.9))
          ? 4
          : samples;
      for (let j = 0; j < taps; j++) {
        api.seek(
          Math.max(
            0,
            Math.min(
              1,
              (i + shutter * ((j + 0.5) / taps - 0.5)) /
                (phone ? fps * d.duration : count - 1),
            ),
          ),
        );
        api.paintFrame();
        if (ctx) {
          ctx.globalAlpha = 1 / (j + 1);
          ctx.drawImage(c, 0, 0);
        }
      }
      track?.advance((i + 1) / fps, api.shelter, api.actualWeather, d.duration);
      const frame = new VideoFrame(plate, {
        timestamp: Math.round((i * 1e6) / fps),
        alpha: "discard",
      });
      try {
        encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      } finally {
        frame.close();
      }
      if (i % 4 === 0 || encoder.encodeQueueSize > 4)
        await new Promise(requestAnimationFrame);
    }
    await encoder.flush();
    await track?.finish();
    mux.finalize();
    download(
      new Blob([target.buffer], { type: "video/webm" }),
      d.name + ".webm",
    );
  } finally {
    track?.close();
    if (encoder && encoder.state !== "closed") encoder.close();
    r.setPixelRatio(ratio);
    r.setSize(...size);
    api.camera.aspect = aspect;
    api.view(view);
    api.animate(elapsed);
    api.draw();
  }
}
