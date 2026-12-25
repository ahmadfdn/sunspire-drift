// Core constants, physics tuning, Thermal Charge economy, and sunlit archipelago palette tokens.
export const WORLD_CONFIG = Object.freeze({ radius: 260, seaLevel: 0, summitHeight: 74, summitRadius: 11, fixedStep: 1 / 60, maxFrameDt: 0.05, defaultSeed: 42 });
export const THERMAL_CONFIG = Object.freeze({
  baseMax: 100, anchorBonusMax: 15, anchorCost: 35, grappleCost: 12,
  glideDrainPerSec: 4.8, boostDrainPerSec: 11.0, stormDrainPerSec: 21.0,
  ringGain: 24, bridgeGainPerSec: 26.0, groundRegenPerSec: 16.0, safeAnchorRadius: 14, lowWarningThreshold: 28,
});
export const MOVE_CONFIG = Object.freeze({
  walkSpeed: 15.5, sprintSpeed: 22.0, groundAccel: 62.0, groundFriction: 11.0, airAccel: 20.0,
  jumpVelocity: 16.8, gravity: 34.0, glideGravity: 5.4, glideMinForward: 21.0, glideMaxForward: 38.0,
  glideSinkBase: 2.8, glideTurnRate: 2.35, coyoteTime: 0.14, jumpBuffer: 0.14,
  grappleRange: 52.0, grapplePullSpeed: 42.0, skiffSpeed: 31.0, skiffBoostSpeed: 42.0, skiffTurnRate: 2.4, skiffMountRange: 9.0,
  heroRadius: 0.75, heroHeight: 2.1,
});
export const PALETTE = Object.freeze({
  skyZenith: 0x1a78c8, skyHorizon: 0x9ce2f8, sunGold: 0xfff0b8, fogColor: 0x9cdaf2,
  seaShallow: 0x16b8be, seaDeep: 0x0b6d96, sandstone: 0xdba45b, sandstoneDark: 0x9e6734,
  grassBright: 0x4ca94b, grassMid: 0x35823d, crystalCyan: 0x2de2d8, crystalEmerald: 0x1aa884,
  stormBasalt: 0x3b384c, stormAccent: 0xff5a36, stormViolet: 0x8b46ff, templeGold: 0xe6b450,
  beaconAmber: 0xff9f1c, pillarGold: 0xffd15c, heroTunic: 0x1f4b6e, heroScarf: 0xd93829, heroGold: 0xf4c44e, wingCanvas: 0xfbf4e2,
});
