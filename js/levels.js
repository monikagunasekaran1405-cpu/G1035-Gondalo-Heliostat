window.HelioGame = window.HelioGame || {};

(function (HG) {
  HG.ROUTE_START_X = 100;
  HG.ROUTE_END_X = 1500;
  HG.STATION_FLOOR = 880;
  HG.DEFAULT_SUN = { x: 1360, y: 155 };

  HG.FLOOD_THRESHOLDS = {
    gate: 44,
    brake: 62,
    pump: 80
  };

  HG.LEVEL_CONFIGS = [
    {
      id: 1,
      badge: "01",
      phaseLabel: "PHASE 1 · LEVEL 1 TRAINING",
      title: "Dawn calibration",
      shortTitle: "Dawn Calibration",
      description: "Calm morning air. Track one slow collector and lock your first solar beam.",
      objectiveText: "Maintain 65% illumination on lane 1 until time runs out",
      durationMs: 60000,
      requiredIllumination: 65,
      angleTolerance: 8,
      lookAheadMs: 1000,
      lookAheadLabel: "+1.0s",
      laneCount: 1,
      lanes: [
        {
          id: 0,
          label: "LANE 1 · 42s",
          baseY: 330,
          scale: 1,
          targetOffsetY: 28,
          routeDuration: 42000,
          phaseOffset: 0,
          swayOffset: 0,
          swayX: 4,
          swayY: 3
        }
      ],
      wind: {
        base: 0.14,
        amplitude: 0.14,
        freq: 0.00055,
        surgeAmp: 0,
        surgeFreq: 0,
        label: "CALM BREEZE",
        gaugeMax: 180,
        hint: "Air is nearly still. Drag the mirror or hold Q / E to stay locked on lane 1."
      },
      water: {
        initial: 4,
        min: 4,
        max: 4,
        step: 0,
        intervalMs: 15000,
        oscillate: false,
        note: "Calm reservoir. All lower levers remain online during dawn training."
      },
      sunArc: {
        enabled: false,
        startX: 1360,
        endX: 1360,
        baseY: 155,
        arcHeight: 0
      },
      mirrorDrift: { x: 2, y: 1.5 },
      cableSwayAmp: 4,
      gondolaSpeed: 0.011,
      maxScore: 600,
      initialMirrorOffset: 14,
      themeClass: "level-1"
    },
    {
      id: 2,
      badge: "05",
      phaseLabel: "PHASE 5 · LEVEL 2 RIDGE WINDS",
      title: "Alpine crosswind",
      shortTitle: "Alpine Crosswind",
      description: "Two cable lanes wake up in moderate gusts while lower water slowly climbs.",
      objectiveText: "Maintain 65% illumination on each collector until time runs out",
      durationMs: 90000,
      requiredIllumination: 65,
      angleTolerance: 6,
      lookAheadMs: 1400,
      lookAheadLabel: "+1.4s",
      laneCount: 2,
      lanes: [
        {
          id: 0,
          label: "LANE 1 · 36s",
          baseY: 330,
          scale: 1,
          targetOffsetY: 28,
          routeDuration: 36000,
          phaseOffset: 0,
          swayOffset: 0,
          swayX: 13,
          swayY: 9
        },
        {
          id: 1,
          label: "LANE 2 · 30s",
          baseY: 388,
          scale: 0.8,
          targetOffsetY: 22.4,
          routeDuration: 30000,
          phaseOffset: 7000,
          swayOffset: 1.3,
          swayX: 13,
          swayY: 9
        }
      ],
      wind: {
        base: 0.65,
        amplitude: 0.4,
        freq: 0.0009,
        surgeAmp: 0,
        surgeFreq: 0,
        label: "CROSSWIND",
        gaugeMax: 180,
        hint: "Switch with 1 / 2 and lead each collector using the +1.4s reticle."
      },
      water: {
        initial: 10,
        min: 10,
        max: 54,
        step: 8,
        intervalMs: 12000,
        oscillate: true,
        note: "Steady alpine meltwater. Engage Drain Pump to lower station water."
      },
      sunArc: {
        enabled: false,
        startX: 1360,
        endX: 1360,
        baseY: 155,
        arcHeight: 0
      },
      mirrorDrift: { x: 9, y: 6 },
      cableSwayAmp: 12,
      gondolaSpeed: 0.015,
      maxScore: 1800,
      initialMirrorOffset: 12,
      themeClass: "level-2"
    },
    {
      id: 3,
      badge: "09",
      phaseLabel: "PHASE 9 · LEVEL 3 STORM WATCH",
      title: "Gale tramway",
      shortTitle: "Gale Tramway",
      description: "Fast twin collectors, gale-force crosswinds, and full station flood cycles.",
      objectiveText: "Maintain 70% illumination on each collector until time runs out",
      durationMs: 120000,
      requiredIllumination: 70,
      angleTolerance: 4.5,
      lookAheadMs: 1800,
      lookAheadLabel: "+1.8s",
      laneCount: 2,
      lanes: [
        {
          id: 0,
          label: "LANE 1 · 28s",
          baseY: 330,
          scale: 1,
          targetOffsetY: 28,
          routeDuration: 28000,
          phaseOffset: 0,
          swayOffset: 0,
          swayX: 23,
          swayY: 16
        },
        {
          id: 1,
          label: "LANE 2 · 22s",
          baseY: 388,
          scale: 0.8,
          targetOffsetY: 22.4,
          routeDuration: 22000,
          phaseOffset: 5500,
          swayOffset: 1.3,
          swayX: 23,
          swayY: 16
        }
      ],
      wind: {
        base: 1.15,
        amplitude: 0.65,
        freq: 0.00115,
        surgeAmp: 0,
        surgeFreq: 0,
        label: "GALE-FORCE",
        gaugeMax: 180,
        hint: "Gusts drive cables and mirrors harder. Use the +1.8s reticle and correct drift with Q / E."
      },
      water: {
        initial: 4,
        min: 4,
        max: 100,
        step: 10,
        intervalMs: 10000,
        oscillate: true,
        note: "Water changes every 10 seconds. Mirror controls stay available with 1 / 2 and Q / E."
      },
      sunArc: {
        enabled: false,
        startX: 1360,
        endX: 1360,
        baseY: 155,
        arcHeight: 0
      },
      mirrorDrift: { x: 17, y: 12 },
      cableSwayAmp: 22,
      gondolaSpeed: 0.018,
      maxScore: 2400,
      initialMirrorOffset: 10,
      themeClass: "level-3"
    },
    {
      id: 4,
      badge: "12",
      phaseLabel: "PHASE 12 · LEVEL 4 FINAL",
      title: "Zenith finale",
      shortTitle: "Zenith Finale",
      description: "High-speed lanes, surging storm gusts, rapid floods, and a shifting zenith sun.",
      objectiveText: "Maintain 75% illumination on each collector as the sun crosses the sky",
      durationMs: 120000,
      requiredIllumination: 75,
      angleTolerance: 4.5,
      lookAheadMs: 2200,
      lookAheadLabel: "+2.2s",
      laneCount: 2,
      lanes: [
        {
          id: 0,
          label: "LANE 1 · 20s",
          baseY: 326,
          scale: 1,
          targetOffsetY: 28,
          routeDuration: 20000,
          phaseOffset: 0,
          swayOffset: 0.4,
          swayX: 24,
          swayY: 17
        },
        {
          id: 1,
          label: "LANE 2 · 16s",
          baseY: 386,
          scale: 0.8,
          targetOffsetY: 22.4,
          routeDuration: 16000,
          phaseOffset: 4200,
          swayOffset: 1.9,
          swayX: 24,
          swayY: 17
        }
      ],
      wind: {
        base: 1.32,
        amplitude: 0.56,
        freq: 0.00145,
        surgeAmp: 0.22,
        surgeFreq: 0.0031,
        label: "STORM SURGE",
        gaugeMax: 220,
        hint: "Watch the moving sun arc and surging gusts. Engage Brake and Drain Pump early!"
      },
      water: {
        initial: 18,
        min: 12,
        max: 100,
        step: 12,
        intervalMs: 8000,
        oscillate: true,
        note: "Rapid storm surge every 8 seconds. Clear Drain Pump before the 80% flood line."
      },
      sunArc: {
        enabled: true,
        startX: 1410,
        endX: 1020,
        baseY: 185,
        arcHeight: 82
      },
      mirrorDrift: { x: 19, y: 13 },
      cableSwayAmp: 25,
      gondolaSpeed: 0.023,
      maxScore: 2400,
      initialMirrorOffset: 9,
      themeClass: "level-4"
    }
  ];
})(window.HelioGame);
