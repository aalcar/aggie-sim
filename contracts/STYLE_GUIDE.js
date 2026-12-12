/**
 * AGGIE SIMULATOR — LOCKED VISUAL STYLE GUIDE
 * Zero-build ES Module shared by Astra 6.3 (3D shaders/materials) and Carbon (HUD/Slots).
 */

export const STYLE_GUIDE = Object.freeze({
  palette: {
    aggieNavy: 0x022851,
    aggieGold: 0xffbf00,
    yoloStucco: 0xe6d7b9,
    stuccoTrim: 0xf3ead8,
    deathStarConcrete: 0x8e9299,
    concreteShadow: 0x595d64,
    downtownBrick: 0xb55239,
    crazyHotRed: 0xd93829,
    arboretumCanopy: 0x3e6b48,
    yoloTurf: 0x6e8f4e,
    asphaltRoad: 0x33373d,
    bikeLaneGreen: 0x2e8b57,
    arboretumWater: 0x2d6a7d,
    cowWhite: 0xf4f1ea,
    cowSpotBlack: 0x222428,
    tapsNeonVest: 0xd4ff00,
  },

  lightingKeyframes: [
    {
      name: 'NOON',
      hour: 12.0,
      skyHex: 0x87b9e8,
      fogHex: 0xcbe2f7,
      sunHex: 0xfff6e0,
      sunIntensity: 1.35,
      hemiIntensity: 0.75,
      windowEmissive: 0.0,
      streetlampIntensity: 0.0,
    },
    {
      name: 'YOLO_GOLDEN_HOUR',
      hour: 17.5,
      skyHex: 0xdf8d5e,
      fogHex: 0xf2c185,
      sunHex: 0xff9e44,
      sunIntensity: 1.45,
      hemiIntensity: 0.6,
      windowEmissive: 0.25,
      streetlampIntensity: 0.2,
    },
    {
      name: 'DUSK',
      hour: 20.0,
      skyHex: 0x2b2d4e,
      fogHex: 0x3a3659,
      sunHex: 0x9e6b8e,
      sunIntensity: 0.4,
      hemiIntensity: 0.35,
      windowEmissive: 0.85,
      streetlampIntensity: 0.9,
    },
    {
      name: 'ROBBERY_2AM',
      hour: 2.0,
      skyHex: 0x0d1321,
      fogHex: 0x131b2e,
      sunHex: 0x2b3d63,
      sunIntensity: 0.18,
      hemiIntensity: 0.22,
      windowEmissive: 0.3, // Closed G St. restaurants dim; neon signs stay hot
      streetlampIntensity: 1.35,
      streetlampHex: 0xffaa4c,
    },
  ],

  uiTokens: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    fontWeightLight: 300,
    glassSurface: 'rgba(13, 19, 33, 0.68)',
    glassBorder: 'rgba(255, 255, 255, 0.14)',
    glassBlurPx: 12,
    textPrimary: 'rgba(255, 255, 255, 0.94)',
    textMuted: 'rgba(255, 255, 255, 0.58)',
    accentGoldCss: '#FFBF00',
    alertRedCss: '#FF453A',
  },

  performanceBudgets: {
    maxDrawCallsDesktop: 120,
    maxDrawCallsMobile: 70,
    activeChunkRadius: 1,      // 3x3 full-detail chunks (750m x 750m)
    silhouetteChunkRadius: 2,  // 5x5 low-poly skyline ring
    maxShadowMapSize: 1024,
  },
});