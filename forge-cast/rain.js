// Deterministic stereo ambience at 48 kHz. No sample files or microphone input.
const hz = 48000,
  step = 960;
export function shower() {
  let seed = 12943;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let air = [0, 0],
    low = [0, 0],
    mid = [0, 0],
    dc = [0, 0],
    shared = 0,
    w = 0,
    time = 0,
    cover = 0;
  const drops = [];
  return (shelter = 0, climate = { rain: 1, wind: 0.6 }) => {
    const data = new Float32Array(step * 2);
    for (let i = 0; i < step; i++) {
      const t = time++ / hz;
      cover += (shelter - cover) * 0.00008;
      const breeze =
        0.83 + 0.11 * Math.sin(0.62 * t) + 0.06 * Math.sin(t * 1.56);
      shared = shared * 0.985 + 0.015 * (rand() - 0.5);
      w = w * 0.996 + 0.004 * shared;
      const surge = Math.exp(-Math.abs((t % 22) - 4.8) * 1.2);
      if (rand() < 0.0025 * climate.rain) {
        const large = rand() < 0.067;
        const pan = rand();
        drops.push({
          p: 0,
          f:
            (2 *
              Math.PI *
              (large ? 460 + rand() * 680 : 1250 + rand() * 3800)) /
            hz,
          a: (large ? 0.055 : 0.024) * (0.3 + rand()),
          l: Math.sqrt(1 - pan),
          r: Math.sqrt(pan),
          decay: large ? 0.9985 : 0.994,
        });
      }
      for (let c = 0; c < 2; c++) {
        const b = rand() - 0.5;
        air[c] = 0.39 * air[c] + 0.61 * b;
        mid[c] = 0.91 * mid[c] + 0.09 * b;
        low[c] = 0.991 * low[c] + 0.009 * b;
        dc[c] = 0.999 * dc[c] + 0.001 * low[c];
        const rain =
          (0.135 * (air[c] - mid[c]) +
            0.29 * (mid[c] - low[c]) +
            0.48 * low[c]) *
          (1 - 0.68 * cover) *
          climate.rain;
        const wind =
          (0.38 * (low[c] - dc[c]) +
            0.61 * (shared - w) +
            w * (1.1 + surge * 3.5)) *
          climate.wind *
          (1 - 0.5 * cover);
        data[2 * i + c] = breeze * (rain + wind);
      }
      for (let j = drops.length - 1; j >= 0; j--) {
        const d = drops[j];
        d.p += d.f;
        d.f *= 1.000065;
        d.a *= d.decay;
        const s = Math.sin(d.p) * d.a * (1 - 0.46 * cover);
        data[i * 2] += s * d.l;
        data[i * 2 + 1] += s * d.r;
        if (d.a < 0.0003) drops.splice(j, 1);
      }
    }
    return data;
  };
}
let ac, player, gain, filter;
export async function listen(enabled) {
  if (!enabled) {
    if (player) {
      player.stop();
      player = null;
    }
    return;
  }
  ac ??= new AudioContext();
  await ac.resume();
  const synth = shower(),
    buf = ac.createBuffer(2, 24 * hz, hz),
    left = buf.getChannelData(0),
    right = buf.getChannelData(1);
  for (let i = 0; i < buf.length; i += step) {
    const a = synth();
    for (let j = 0; j < step; j++) {
      const env = Math.min(1, (i + j) / 360, (buf.length - i - j) / 360);
      left[i + j] = env * a[j * 2];
      right[i + j] = env * a[j * 2 + 1];
    }
  }
  player = ac.createBufferSource();
  player.buffer = buf;
  player.loop = true;
  filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  gain = ac.createGain();
  gain.gain.value = 0;
  player.connect(filter).connect(gain).connect(ac.destination);
  player.start();
}
export function monitor(shelter, c) {
  if (!player) return;
  gain.gain.setTargetAtTime(
    Math.min(1, c.rain * 0.79 + 0.21 * c.wind) * (1 - 0.55 * shelter),
    ac.currentTime,
    0.28,
  );
  filter.frequency.setTargetAtTime(9000 - 6400 * shelter, ac.currentTime, 0.29);
}
export function soundtrack(mux) {
  const gen = shower();
  let index = 0,
    failure;
  const encoder = new AudioEncoder({
    output: (a, m) => mux.addAudioChunk(a, m),
    error: (e) => (failure = e),
  });
  encoder.configure({
    codec: "opus",
    sampleRate: hz,
    numberOfChannels: 2,
    bitrate: 128000,
  });
  return {
    advance(t, shelter, climate, duration) {
      if (failure) throw failure;
      while (index < t * hz - 0.1) {
        const data = gen(shelter, climate);
        for (let j = 0; j < step; j++) {
          const v = Math.max(
            0,
            Math.min(
              1,
              (index + j) / 9600,
              (duration * hz - index - j) / 26000,
            ),
          );
          data[2 * j] *= v;
          data[2 * j + 1] *= v;
        }
        const sample = new AudioData({
          format: "f32",
          sampleRate: hz,
          numberOfFrames: step,
          numberOfChannels: 2,
          timestamp: Math.round((index * 1e6) / hz),
          data,
        });
        encoder.encode(sample);
        sample.close();
        index += step;
      }
    },
    async finish() {
      await encoder.flush();
      if (failure) throw failure;
    },
    close() {
      if (encoder.state !== "closed") encoder.close();
    },
  };
}
