#!/usr/bin/env node
/**
 * Builds the promo voiceover track from vo.json with ElevenLabs TTS.
 *
 *   PROMO_ASSETS=~/Movies/jcv-promo-assets node src/remotion/promo/make-vo.mjs
 *
 * Needs ELEVENLABS_API_KEY in the environment (about 600 characters per run).
 *
 * Writes <assets>/audio/promo-vo.wav (48 kHz stereo, about -16 LUFS), which
 * PromoWide and PromoStory play with <Audio>. Each line is rendered, trimmed
 * of silence, and placed at its `at` frame (30 fps). The script fails if a
 * line would overlap the next one; move the cue in vo.json (and the scene in
 * script.ts) instead of letting lines collide.
 *
 * Re-run after any copy or price change: the price is spoken, not computed.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FPS = 30;
const here = dirname(fileURLToPath(import.meta.url));
const vo = JSON.parse(readFileSync(join(here, "vo.json"), "utf8"));
const assets = process.env.PROMO_ASSETS;
if (!assets) {
  console.error("Set PROMO_ASSETS to the promo assets folder.");
  process.exit(1);
}
const outDir = join(assets, "audio");
mkdirSync(outDir, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "jcv-vo-"));

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error("Set ELEVENLABS_API_KEY.");
  process.exit(1);
}

async function tts(text, file) {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${vo.voiceId}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ text, model_id: vo.model, voice_settings: vo.settings }),
    }
  );
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "pipe", "inherit"] }).toString();
const duration = (file) =>
  Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]));

const TRIM =
  "silenceremove=start_periods=1:start_threshold=-50dB,areverse," +
  "silenceremove=start_periods=1:start_threshold=-50dB,areverse";

try {
  const clips = [];
  for (const line of vo.lines) {
    const raw = join(work, `${line.id}.mp3`);
    const wav = join(work, `${line.id}.wav`);
    await tts(line.text, raw);
    run("ffmpeg", ["-v", "error", "-y", "-i", raw, "-af", TRIM, "-ar", "48000", "-ac", "1", wav]);
    clips.push({ ...line, wav, frames: Math.ceil(duration(wav) * FPS) });
  }

  clips.forEach((clip, i) => {
    const next = clips[i + 1];
    if (next && clip.at + clip.frames > next.at) {
      throw new Error(`VO line "${clip.id}" ends at frame ${clip.at + clip.frames}, after "${next.id}" starts (${next.at}).`);
    }
    console.log(`${clip.id.padEnd(5)} frames ${clip.at}-${clip.at + clip.frames}`);
  });

  const inputs = clips.flatMap((c) => ["-i", c.wav]);
  const delayed = clips.map((c, i) => `[${i}:a]adelay=${Math.round((c.at / FPS) * 1000)}[d${i}]`);
  const mix =
    `${clips.map((_, i) => `[d${i}]`).join("")}amix=inputs=${clips.length}:normalize=0,` +
    // Voice polish: cut rumble, a little presence, gentle compression.
    "highpass=f=90,equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=5:release=120," +
    // Dual mono before loudnorm: duplicating channels afterwards adds ~3 LU.
    "pan=stereo|c0=c0|c1=c0[out]";
  const dry = join(work, "dry.wav");
  run("ffmpeg", [
    "-v", "error", "-y", ...inputs,
    "-filter_complex", [...delayed, mix].join(";"),
    "-map", "[out]", "-c:a", "pcm_s24le", dry,
  ]);

  // Two-pass loudnorm: single pass overshoots on a track with pauses.
  const target = "I=-16:LRA=11:TP=-1.5";
  const { stderr } = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-nostats", "-i", dry, "-af", `loudnorm=${target}:print_format=json`, "-f", "null", "-"],
    { encoding: "utf8" }
  );
  const m = JSON.parse(stderr.slice(stderr.lastIndexOf("{"), stderr.lastIndexOf("}") + 1));
  const measured =
    `measured_I=${m.input_i}:measured_LRA=${m.input_lra}:measured_TP=${m.input_tp}:` +
    `measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  const out = join(outDir, "promo-vo.wav");
  run("ffmpeg", [
    "-v", "error", "-y", "-i", dry,
    "-af", `loudnorm=${target}:${measured},aresample=48000`,
    "-c:a", "pcm_s16le", out,
  ]);
  console.log(`wrote ${out}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
