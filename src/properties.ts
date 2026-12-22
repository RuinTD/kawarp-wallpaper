import {
  boolProperty,
  colorProperty,
  comboProperty,
  fileProperty,
  groupProperty,
  sliderProperty,
} from "wallpaper-engine/plugin";

const isDebug = "debug.value";
const isCustomGradient = "fallback.value == 'gradient'";
const isUseAlbumArt = "useAlbumArt.value != 'never'";
const isSSFadeToBlack = "ssFadeToBlack.value == true";

const flag = (name: string) => ({ label: name, value: `flags/${name}.png` });

export const myProperties = {
  debug: boolProperty({
    text: "DEBUG",
    icon: "fa-bug",
    value: false,
  }),
  debugTopPadding: sliderProperty({
    text: "Top Padding",
    icon: "fa-bug",
    value: 0,
    min: 0,
    max: 100,
    condition: isDebug,
  }),
  debugBottomPadding: sliderProperty({
    text: "Bottom Padding",
    icon: "fa-bug",
    value: 48,
    min: 0,
    max: 100,
    condition: isDebug,
  }),
  debugLeftPadding: sliderProperty({
    text: "Left Padding",
    icon: "fa-bug",
    value: 0,
    min: 0,
    max: 100,
    condition: isDebug,
  }),
  debugRightPadding: sliderProperty({
    text: "Right Padding",
    icon: "fa-bug",
    value: 0,
    min: 0,
    max: 100,
    condition: isDebug,
  }),

  //#region Art Settings
  artGroup: groupProperty({ text: "Art Settings" }),
  fallback: comboProperty({
    text: "Default Background",
    value: "presets/mountains.jpg",
    options: [
      { label: "Mountains", value: "presets/mountains.jpg" },
      { label: "Ocean", value: "presets/ocean.jpg" },
      { label: "Forest", value: "presets/forest.jpg" },
      { label: "Sunset", value: "presets/sunset.jpg" },
      { label: "Aurora", value: "presets/aurora.jpg" },
      { label: "Desert", value: "presets/desert.jpg" },
      { label: "Pride Flag", value: "pride" },
      { label: "Custom Image", value: "custom" },
      { label: "Custom Gradient", value: "gradient" },
    ],
  }),
  pridePreset: comboProperty({
    text: "Pride Flag",
    icon: "fa-flag",
    condition: "fallback.value == 'pride'",
    value: "flags/LGBTQ.png",
    options: [
      // Umbrellas
      flag("Queer"),
      flag("LGBTQ"),
      flag("Progress Pride"),

      // Gender
      flag("Transgender"),
      flag("Nonbinary"),
      flag("Intersex"),
      flag("Genderqueer"),
      flag("Agender"),
      flag("Bigender"),
      flag("Demigirl"),
      flag("Demiboy"),
      flag("Xenogender"),

      // Attraction
      flag("Homoromantic"),
      flag("Gay"),
      flag("Gayromantic"),
      flag("Lesbian"),
      flag("Lesbiromantic"),
      flag("Bisexual"),
      flag("Biromantic"),
      flag("Pansexual"),
      flag("Panromantic"),
      flag("Enbian"),
      flag("Toric"),
      flag("Trixic"),
      flag("Heterosexual"),
      flag("Heteroromantic"),

      // Aroace spectrum
      flag("Aroace"),
      flag("Asexual"),
      flag("Aromantic"),
      flag("Demisexual"),
      flag("Demiromantic"),

      // Relationships, communities, intersectionality
      flag("Polyamorous"),
      flag("Bear"),
      flag("Leather Pride"),
      flag("Disability Pride"),
      flag("Cis Ally"),
      flag("Straight Ally"),
    ],
  }),
  customImg: fileProperty({
    text: "Custom BG",
    value: "",
    fileType: "image",
    condition: "fallback.value == 'custom'",
  }),
  gradientSteps: sliderProperty({
    text: "# of Gradient Colors",
    value: 7,
    min: 2,
    max: 10,
    condition: isCustomGradient,
  }),
  //#region Gradient Colors
  gradientColor1: colorProperty({
    text: "Color 1",
    value: "#ff0000",
    condition: `${isCustomGradient} && gradientSteps.value >= 1`,
  }),
  gradientColor2: colorProperty({
    text: "Color 2",
    value: "#ff8000",
    condition: `${isCustomGradient} && gradientSteps.value >= 2`,
  }),
  gradientColor3: colorProperty({
    text: "Color 3",
    value: "#ffff00",
    condition: `${isCustomGradient} && gradientSteps.value >= 3`,
  }),
  gradientColor4: colorProperty({
    text: "Color 4",
    value: "#00ff00",
    condition: `${isCustomGradient} && gradientSteps.value >= 4`,
  }),
  gradientColor5: colorProperty({
    text: "Color 5",
    value: "#00ffff",
    condition: `${isCustomGradient} && gradientSteps.value >= 5`,
  }),
  gradientColor6: colorProperty({
    text: "Color 6",
    value: "#0000ff",
    condition: `${isCustomGradient} && gradientSteps.value >= 6`,
  }),
  gradientColor7: colorProperty({
    text: "Color 7",
    value: "#8000ff",
    condition: `${isCustomGradient} && gradientSteps.value >= 7`,
  }),
  gradientColor8: colorProperty({
    text: "Color 8",
    value: "#000000",
    condition: `${isCustomGradient} && gradientSteps.value >= 8`,
  }),
  gradientColor9: colorProperty({
    text: "Color 9",
    value: "#000000",
    condition: `${isCustomGradient} && gradientSteps.value >= 9`,
  }),
  gradientColor10: colorProperty({
    text: "Color 10",
    value: "#000000",
    condition: `${isCustomGradient} && gradientSteps.value >= 10`,
  }),
  //#endregion Gradient Colors
  useAlbumArt: comboProperty({
    text: "Use Media Thumbnail",
    value: "playing",
    options: [
      { label: "Never", value: "never" },
      { label: "While Playing", value: "playing" },
      { label: "Playing or Paused", value: "playorpause" },
    ],
  }),
  detectMusic: boolProperty({
    text: "Detect Music",
    icon: "fa-music",
    value: true,
    condition: isUseAlbumArt,
  }),
  detectVideo: boolProperty({
    text: "Detect Videos",
    icon: "fa-video",
    value: true,
    condition: isUseAlbumArt,
  }),
  detectImage: boolProperty({
    text: "Detect Images",
    icon: "fa-image",
    value: false,
    condition: isUseAlbumArt,
  }),
  fallbackTimeout: sliderProperty({
    text: "Wait Before Fallback (Seconds)",
    value: 1,
    min: 0,
    max: 5,
    fraction: true,
    precision: 1,
    condition: isUseAlbumArt,
  }),
  //#endregion Art Settings

  //#region Look Settings
  lookGroup: groupProperty({ text: "Look Settings" }),
  warpIntensity: sliderProperty({
    text: "Warp Intensity",
    value: 1,
    min: 0,
    max: 1,
    fraction: true,
    precision: 1,
  }),
  blurPasses: sliderProperty({
    text: "Blur Passes",
    value: 8,
    min: 0,
    max: 40,
  }),
  saturation: sliderProperty({
    text: "Saturation",
    value: 1.5,
    min: 0,
    max: 2,
    fraction: true,
    precision: 1,
  }),
  dithering: sliderProperty({
    text: "Dithering",
    value: 8,
    min: 0,
    max: 50,
  }),
  //#endregion Look Settings

  //#region Motion Settings
  motionGroup: groupProperty({ text: "Motion Settings" }),
  animationSpeed: sliderProperty({
    text: "Animation Speed",
    value: 1,
    min: 0,
    max: 2,
    fraction: true,
    precision: 1,
  }),
  transitionDuration: sliderProperty({
    text: "Transition Duration (Seconds)",
    value: 1,
    min: 0.1,
    max: 5,
    fraction: true,
    precision: 1,
  }),
  //#endregion Motion Settings

  //#region Audio Settings
  audioGroup: groupProperty({
    text: "Audio Settings",
    condition: "audioprocessing.value == true",
  }),
  audioMethod: comboProperty({
    text: "Scaling Method",
    condition: "audioprocessing.value == true",
    value: "beat",
    options: [
      { label: "Beat Detection", value: "beat" },
      { label: "Average Volume", value: "average" },
    ],
  }),
  audioSpeedMult: sliderProperty({
    text: "Speed Multiplier",
    condition: "audioprocessing.value == true",
    value: 4,
    min: 2,
    max: 8,
    fraction: true,
    precision: 1,
  }),
  audioScaleBoost: sliderProperty({
    text: "Scale Boost",
    condition: "audioprocessing.value == true",
    value: 2,
    min: 0,
    max: 10,
    fraction: true,
    precision: 1,
  }),
  //#endregion Audio Settings

  //#region Screensaver Settings
  screensaverGroup: groupProperty({ text: "Screensaver Settings" }),
  ssFadeToBlack: boolProperty({
    text: "Fade to Dark on Idle",
    value: true,
  }),
  ssFadeStart: sliderProperty({
    text: "Start Fading (Minutes)",
    value: 3,
    min: 0,
    max: 10,
    fraction: true,
    precision: 1,
    condition: isSSFadeToBlack,
  }),
  ssFadeDuration: sliderProperty({
    text: "Fade Duration (Seconds)",
    value: 60,
    min: 0,
    max: 180,
    condition: isSSFadeToBlack,
  }),
  ssFadeDarkness: sliderProperty({
    text: "Fade Darkness",
    value: 0.75,
    min: 0,
    max: 1,
    fraction: true,
    precision: 2,
    condition: isSSFadeToBlack,
  }),
};
