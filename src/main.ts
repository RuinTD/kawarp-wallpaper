import "wallpaper-engine";
import "./style.css";
import { Kawarp } from "@kawarp/core";
import { clamp, inverseLerp, isEqual, throttle } from "es-toolkit";
import { mapValues } from "es-toolkit/object";
import type {
  DefaultWEPropertyDefinitions,
  WallpaperMediaPlaybackState,
  WallpaperMediaPropertiesEvent,
  WallpaperMediaThumbnailEvent,
  WallpaperPropertyListenerOf,
} from "wallpaper-engine";
import {
  createAudioAnalyzer,
  createFpsLimiter,
  DefaultWEProps,
  getMediaPlaybackStatus,
  toFileUrl,
  wallpaperColorToHex,
} from "wallpaper-engine/helpers";
import type { WallpaperUserPropertiesOf } from "wallpaper-engine/plugin";

import { myProperties } from "./properties.ts";

const $ = <T extends Element = Element>(selector: string): T => {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Element not found: ${selector}`);
  return el;
};
const $$ = <T extends Element = Element>(selector: string): NodeListOf<T> => {
  return document.querySelectorAll<T>(selector);
};

const debugEl = {
  art: $<HTMLImageElement>("#debug-art"),
  artInfo: $<HTMLParagraphElement>("#debug-art-info"),

  media: $<HTMLDivElement>("#debug-media"),
  mediaStatus: $<HTMLSpanElement>("#debug-media-status"),
  mediaProgText: $<HTMLSpanElement>("#debug-media-prog-text"),
  mediaType: $<HTMLSpanElement>("#debug-media-type"),
  mediaProg: $<HTMLMeterElement>("#debug-media-prog"),

  mediaProps: $<HTMLDivElement>("#debug-media-props"),
  mediaTitle: $<HTMLParagraphElement>("#debug-media-title"),
  mediaSubTitle: $<HTMLParagraphElement>("#debug-media-subTitle"),
  mediaArtist: $<HTMLParagraphElement>("#debug-media-artist"),
  mediaAlbumArtist: $<HTMLParagraphElement>("#debug-media-albumArtist"),
  mediaAlbum: $<HTMLParagraphElement>("#debug-media-album"),
  mediaGenres: $<HTMLParagraphElement>("#debug-media-genres"),

  mediaArtwork: $<HTMLDivElement>("#debug-media-artwork"),
  mediaArt: $<HTMLImageElement>("#debug-media-art"),
  mediaPrimary: $<HTMLInputElement>("#debug-media-primary"),
  mediaSecondary: $<HTMLInputElement>("#debug-media-secondary"),
  mediaTertiary: $<HTMLInputElement>("#debug-media-tertiary"),
  mediaTextColor: $<HTMLInputElement>("#debug-media-textColor"),
  mediaHighContrastColor: $<HTMLInputElement>("#debug-media-highContrastColor"),

  audio: $<HTMLDivElement>("#debug-audio"),
  averageVolume: $<HTMLMeterElement>("#debug-averageVolume"),
  rmsVolume: $<HTMLMeterElement>("#debug-rmsVolume"),
  peakVolume: $<HTMLMeterElement>("#debug-peakVolume"),
  leftVolume: $<HTMLMeterElement>("#debug-leftVolume"),
  rightVolume: $<HTMLMeterElement>("#debug-rightVolume"),
  leftBalance: $<HTMLMeterElement>("#debug-leftBalance"),
  rightBalance: $<HTMLMeterElement>("#debug-rightBalance"),
  bass: $<HTMLMeterElement>("#debug-bass"),
  midrange: $<HTMLMeterElement>("#debug-midrange"),
  treble: $<HTMLMeterElement>("#debug-treble"),

  decayingPeakVolume: $<HTMLMeterElement>("#debug-decayingPeakVolume"),
  kick: $<HTMLMeterElement>("#debug-kick"),
  clap: $<HTMLMeterElement>("#debug-clap"),
  hiHat: $<HTMLMeterElement>("#debug-hiHat"),
  beat: $<HTMLMeterElement>("#debug-beat"),
  bpm: $<HTMLMeterElement>("#debug-bpm"),
  bpmText: $<HTMLSpanElement>("#debug-bpm-text"),
  onset: $<HTMLMeterElement>("#debug-onset"),
};

const canvas = $<HTMLCanvasElement>("canvas");
const kawarp = new Kawarp(canvas);

const isScreensaver = window.wallpaperGetUtilities().isScreensaver();
let idleTime = 0; // Screensaver fading timer

const SCALE_LERP_UP = 0.5;
const SCALE_LERP_DOWN = 0.12;
const SCALE_THRESHOLD = 0.001;

const SPEED_LERP_UP = 0.05;
const SPEED_LERP_DOWN = 0.03;
const SPEED_THRESHOLD = 0.001;

let currentScale = 1;
let currentSpeed = 1;

let time = 0;
const loop = createFpsLimiter((_dt) => {
  const speedBoost = props.audioSpeedMult;
  const scaleBoost = props.audioScaleBoost;

  let speedMult = 1;
  let scaleMult = 1;
  switch (props.audioMethod) {
    case "beat":
      if (analyzer.beat) {
        speedMult = speedBoost;
        scaleMult = 1 + scaleBoost / 100;
      }
      break;
    case "average": {
      const vol = analyzer.rmsVolume;
      const peak = analyzer.decayingPeakVolume;
      const ratio = peak > 0 ? vol / peak : 0;
      // console.log("avg vol", ratio, vol, peak);

      speedMult = 1 + ratio * speedBoost;
      scaleMult = 1 + (ratio * scaleBoost) / 100;
      break;
    }
  }

  const scaleDiff = scaleMult - currentScale;
  if (Math.abs(scaleDiff) >= SCALE_THRESHOLD) {
    const lerpFactor = scaleDiff > 0 ? SCALE_LERP_UP : SCALE_LERP_DOWN;
    currentScale += scaleDiff * lerpFactor;
  } else currentScale = scaleMult;
  kawarp.scale = currentScale;

  const speedDiff = speedMult - currentSpeed;
  if (Math.abs(speedDiff) >= SPEED_THRESHOLD) {
    const lerpFactor = speedDiff > 0 ? SPEED_LERP_UP : SPEED_LERP_DOWN;
    currentSpeed += speedDiff * lerpFactor;
  } else currentSpeed = speedMult;
  kawarp.animationSpeed = props.animationSpeed * currentSpeed;

  // console.log(
  //   { audioAvg, audioPeak },
  //   { speedMultiplier: speedMult, scaleMultiplier: scaleMult },
  //   { currentSpeed, currentScale },
  //   { kawarpAnimationSpeed: kawarp.animationSpeed, kawarpScale: kawarp.scale },
  // );

  const isPlaying = getMediaPlaybackStatus(media.playback) == "playing";
  const doAnimate = isPlaying || currentThumbnail.source != "media";

  if (doAnimate) time += _dt * kawarp.animationSpeed;
  if (isPlaying) idleTime = 0;
  else idleTime += _dt;

  if (isScreensaver && props.ssFadeToBlack) {
    const fadeStart = props.ssFadeStart * 60;
    const fadeEnd = fadeStart + props.ssFadeDuration;
    const progress = clamp(inverseLerp(fadeStart, fadeEnd, idleTime), 0, 1);
    const opacity = 1 - progress * props.ssFadeDarkness;

    canvas.style.opacity = `${opacity}`;
  } else canvas.style.opacity = "1";

  kawarp.renderFrame(time);
});

function secsToTime(secs: number): string {
  if (isNaN(secs) || secs < 0) return "0:00";

  const hours = Math.floor(secs / (60 * 60));
  const minutes = Math.floor((secs % (60 * 60)) / 60);
  const seconds = Math.floor(secs % 60);

  const pad = (num: number): string => String(num).padStart(2, "0");
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${minutes}:${pad(seconds)}`;
}

function makeGradient(colors: string[], angle = 135) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error();

  const angleRad = (angle * Math.PI) / 180;
  const x1 = size / 2 - Math.cos(angleRad) * size;
  const y1 = size / 2 - Math.sin(angleRad) * size;
  const x2 = size / 2 + Math.cos(angleRad) * size;
  const y2 = size / 2 + Math.sin(angleRad) * size;

  const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
  colors.forEach((color, i) => {
    gradient.addColorStop(i / (colors.length - 1), color);
  });

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas.toDataURL();
}

type AllProps = DefaultWEPropertyDefinitions &
  WallpaperUserPropertiesOf<typeof myProperties>;
type AllPropValues = {
  [K in keyof AllProps]: NonNullable<AllProps[K]> extends { value: infer V }
    ? V
    : never;
};
let props = mapValues({ ...DefaultWEProps, ...myProperties }, (v) =>
  "value" in v ? v.value : undefined,
) as AllPropValues;
// MARK: Property Listener
window.wallpaperPropertyListener = {
  applyUserProperties(_props) {
    props = {
      ...props,
      ...(mapValues(_props, (v) =>
        v && "value" in v ? v.value : undefined,
      ) as Partial<AllPropValues>),
    };
    console.log("props", _props, props);
    if (_props.transitionDuration)
      _useThumbnail = throttle(__useThumbnail, props.transitionDuration * 1000);
    useThumbnail();

    if (_props.debug) document.body.classList.toggle("showDebug", props.debug);
    debugEl.audio.style.display =
      props.debug && props.audioprocessing ? "block" : "none";
    debugEl.media.style.display =
      props.debug && media.enabled ? "block" : "none";

    if (_props.debugTopPadding)
      for (const el of $$<HTMLElement>(".topleft, .topright"))
        el.style.top = `${props.debugTopPadding}px`;
    if (_props.debugBottomPadding)
      for (const el of $$<HTMLElement>(".bottomleft, .bottomright"))
        el.style.bottom = `${props.debugBottomPadding}px`;
    if (_props.debugLeftPadding)
      for (const el of $$<HTMLElement>(".topleft, .bottomleft"))
        el.style.left = `${props.debugLeftPadding}px`;
    if (_props.debugRightPadding)
      for (const el of $$<HTMLElement>(".topright, .bottomright"))
        el.style.right = `${props.debugRightPadding}px`;

    kawarp.warpIntensity = props.warpIntensity;
    kawarp.blurPasses = props.blurPasses;
    // kawarp.animationSpeed = props.animationSpeed;
    kawarp.transitionDuration = props.transitionDuration * 1000;
    kawarp.saturation = props.saturation;
    kawarp.dithering = props.dithering / 1000;
  },
  applyGeneralProperties(properties) {
    if (properties.fps !== undefined) loop.setLimit(properties.fps);
  },
  setPaused(paused) {
    if (paused) loop.stop();
    else loop.start();
  },
} satisfies WallpaperPropertyListenerOf<typeof myProperties>;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  kawarp.resize();
}
addEventListener("resize", resize);
resize();

interface Thumbnail {
  source: "fallback" | "media";
  src: string;
}
const defaultThumbnail: Thumbnail = {
  src: "missingtexture.png",
  source: "fallback",
};
function getThumbnail(): Thumbnail {
  const thumbnail: string | undefined = media.artwork?.thumbnail;
  const state = getMediaPlaybackStatus(media.playback);

  const contentMap: Record<
    WallpaperMediaPropertiesEvent["contentType"],
    boolean
  > = {
    music: props.detectMusic,
    video: props.detectVideo,
    image: props.detectImage,
    "": false,
  };
  const isPlaybackActive =
    (props.useAlbumArt == "playing" && state == "playing") ||
    (props.useAlbumArt == "playorpause" && state != "stopped");
  const isContentAllowed = contentMap[media.properties?.contentType || ""];
  const shouldShowArt = !!thumbnail && isPlaybackActive && isContentAllowed;

  if (shouldShowArt) return { source: "media", src: thumbnail };
  else if (props.fallback == "gradient") {
    const colors = [];
    for (let i = 1; i <= props.gradientSteps; i++) {
      const color = props[`gradientColor${i}` as keyof AllPropValues] as string;
      // console.log(color, wallpaperColorToHex(color));
      colors.push(wallpaperColorToHex(color));
    }
    return { source: "fallback", src: makeGradient(colors) };
  } else {
    switch (props.fallback) {
      case "custom":
        if (props.customImg)
          return { source: "fallback", src: toFileUrl(props.customImg) };
        break;
      case "pride":
        return { source: "fallback", src: props.pridePreset };
      default:
        return { source: "fallback", src: props.fallback };
    }
  }
  return defaultThumbnail;
}

const thumbnailMigrations: Record<string, string> = {
  "pride/rainbow.png": "flags/LGBTQ.png",
  "pride/progress.png": "flags/Progress Pride.png",
  "pride/aromantic.png": "flags/Aromantic.png",
  "pride/asexual.png": "flags/Asexual.png",
  "pride/bisexual.png": "flags/Bisexual.png",
  "pride/gaymen.png": "flags/Gay.png",
  "pride/intersex.png": "flags/Intersex.png",
  "pride/lesbian.png": "flags/Lesbian.png",
  "pride/nonbinary.png": "flags/Nonbinary.png",
  "pride/pansexual.png": "flags/Pansexual.png",
  "pride/transgender.png": "flags/Transgender.png",
};

let lastThumbnail: Thumbnail | undefined;
let currentThumbnail: Thumbnail = defaultThumbnail;
let queuedThumbnail: NodeJS.Timeout | undefined;
async function __useThumbnail(thumbnail: Thumbnail) {
  const src = thumbnailMigrations[thumbnail.src] || thumbnail.src;
  currentThumbnail = { src, source: thumbnail.source };
  // DEBUG
  {
    debugEl.art.src = thumbnail.src;
    debugEl.artInfo.innerText = thumbnail.source;
  }
  await kawarp.loadImage(src);
}
let _useThumbnail = throttle(__useThumbnail, 0);
function useThumbnail() {
  const newThumbnail = getThumbnail();
  if (lastThumbnail) {
    if (isEqual(lastThumbnail, newThumbnail)) return;
  } else lastThumbnail = newThumbnail;

  queueThumbnail(
    newThumbnail,
    newThumbnail.source == "fallback" && lastThumbnail.source != "fallback"
      ? props.fallbackTimeout * 1000
      : undefined,
  );
}

function queueThumbnail(thumbnail: Thumbnail, delay?: number) {
  if (queuedThumbnail) {
    clearTimeout(queuedThumbnail);
    queuedThumbnail = undefined;
  }
  queuedThumbnail = setTimeout(() => {
    queuedThumbnail = undefined;
    _useThumbnail(thumbnail);
  }, delay);
  lastThumbnail = thumbnail;
}

interface MediaState {
  enabled: boolean;
  properties?: WallpaperMediaPropertiesEvent;
  artwork?: WallpaperMediaThumbnailEvent;
  playback: WallpaperMediaPlaybackState;
  position: number;
  duration: number;
}

const media: MediaState = {
  enabled: false,
  playback: window.wallpaperMediaIntegration.PLAYBACK_STOPPED,
  position: 0,
  duration: 0,
};

function setMediaEnabled(enabled = true) {
  media.enabled = enabled;
  // DEBUG
  debugEl.media.style.display = props.debug && media.enabled ? "block" : "none";

  if (enabled) return;
  media.properties = undefined;
  media.artwork = undefined;
  media.playback = window.wallpaperMediaIntegration.PLAYBACK_STOPPED;
  media.position = 0;
  media.duration = 0;
  // debugEl.mediaStatus.innerText = "❌";
}

// MARK: Media Listeners
window.wallpaperRegisterMediaStatusListener((event) => {
  console.log("MediaStatus", event);
  setMediaEnabled(event.enabled);
});
import musicIcon from "@tabler/icons/outline/music.svg?raw";
import imageIcon from "@tabler/icons/outline/photo.svg?raw";
import videoIcon from "@tabler/icons/outline/video.svg?raw";
window.wallpaperRegisterMediaPropertiesListener((event) => {
  console.log("MediaProperties", event);
  setMediaEnabled();
  if (Object.values(event).some(Boolean)) media.properties = event;
  else media.properties = undefined;

  // DEBUG
  {
    const iconMap = {
      music: musicIcon,
      video: videoIcon,
      image: imageIcon,
      _: "",
    };
    debugEl.mediaType.innerHTML = iconMap[media.properties?.contentType || "_"];
    if (media.properties) {
      debugEl.mediaProps.style.display = "block";
      debugEl.mediaTitle.innerText = media.properties.title || "-";
      debugEl.mediaSubTitle.innerText = media.properties.subTitle || "";
      debugEl.mediaArtist.innerText = media.properties.artist || "-";
      debugEl.mediaAlbumArtist.innerText = media.properties.albumArtist || "";
      debugEl.mediaAlbum.innerText = media.properties.albumTitle || "";
      debugEl.mediaGenres.innerText = media.properties.genres || "";
    } else {
      debugEl.mediaProps.style.display = "none";
    }
  }
});
window.wallpaperRegisterMediaThumbnailListener((event) => {
  console.log("MediaThumbnail", event);
  setMediaEnabled();
  if (event.thumbnail != "data:image/png;base64,") media.artwork = event;
  else media.artwork = undefined;
  // console.log("thumbnail", media);
  useThumbnail();

  // DEBUG
  {
    if (media.artwork) {
      debugEl.mediaArtwork.style.display = "block";
      debugEl.mediaArt.src = media.artwork.thumbnail;
      debugEl.mediaPrimary.value = media.artwork.primaryColor;
      debugEl.mediaSecondary.value = media.artwork.secondaryColor;
      debugEl.mediaTertiary.value = media.artwork.tertiaryColor;
      debugEl.mediaTextColor.value = media.artwork.textColor;
      debugEl.mediaHighContrastColor.value = media.artwork.highContrastColor;
    } else debugEl.mediaArtwork.style.display = "none";
  }
});

import playerPauseIcon from "@tabler/icons/outline/player-pause.svg?raw";
import playerPlayIcon from "@tabler/icons/outline/player-play.svg?raw";
import playerStopIcon from "@tabler/icons/outline/player-stop.svg?raw";
window.wallpaperRegisterMediaPlaybackListener((event) => {
  console.log("MediaPlayback", event);
  setMediaEnabled();
  media.playback = event.state;
  useThumbnail();

  // DEBUG
  {
    const iconMap = {
      playing: playerPlayIcon,
      paused: playerPauseIcon,
      stopped: playerStopIcon,
    };
    debugEl.mediaStatus.innerHTML =
      iconMap[getMediaPlaybackStatus(media.playback)];
  }
});
window.wallpaperRegisterMediaTimelineListener((event) => {
  console.log("MediaTimeline", event);
  setMediaEnabled();
  media.position = Math.max(0, event.position);
  media.duration = Math.max(0, event.duration);

  // DEBUG
  {
    debugEl.mediaProg.max = media.duration;
    debugEl.mediaProg.value = media.position;
    if (media.duration != 0) {
      const text = `${secsToTime(media.position)} / ${secsToTime(media.duration)}`;
      debugEl.mediaProgText.innerText = text;
      debugEl.mediaProg.style.display = "inline-block";
    } else {
      debugEl.mediaProgText.innerText = "";
      debugEl.mediaProg.style.display = "none";
    }
  }
});

const analyzer = createAudioAnalyzer();
let previousAudioTime: number | undefined;

window.wallpaperRegisterAudioListener((samples) => {
  const now = performance.now();
  const deltaSeconds =
    previousAudioTime === undefined
      ? undefined
      : (now - previousAudioTime) / 1_000;
  previousAudioTime = now;

  analyzer.process(samples, deltaSeconds);

  // DEBUG
  {
    debugEl.averageVolume.value = analyzer.averageVolume;
    debugEl.rmsVolume.value = analyzer.rmsVolume;
    debugEl.peakVolume.value = analyzer.peakVolume;
    debugEl.leftVolume.value = analyzer.leftVolume;
    debugEl.rightVolume.value = analyzer.rightVolume;
    debugEl.leftBalance.value = clamp(-analyzer.stereoBalance, 1);
    debugEl.rightBalance.value = clamp(analyzer.stereoBalance, 1);
    debugEl.bass.value = analyzer.bass;
    debugEl.midrange.value = analyzer.midrange;
    debugEl.treble.value = analyzer.treble;

    debugEl.decayingPeakVolume.value = analyzer.decayingPeakVolume;
    debugEl.kick.value = analyzer.kick;
    debugEl.clap.value = analyzer.clap;
    debugEl.hiHat.value = analyzer.hiHat;
    debugEl.beat.value = analyzer.beat;
    debugEl.bpm.value = analyzer.bpm;
    debugEl.bpmText.innerText = analyzer.bpm
      ? `${Math.round(analyzer.bpm)} `
      : "";
    debugEl.onset.value = analyzer.onset;
  }
});

useThumbnail();
loop.start();
