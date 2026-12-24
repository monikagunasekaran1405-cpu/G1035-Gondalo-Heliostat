window.HelioGame = window.HelioGame || {};

(function (HG) {
  HG.clamp = function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  };

  HG.normalizeMirrorAngle = function normalizeMirrorAngle(value) {
    return ((value % 180) + 180) % 180;
  };

  HG.getShortestAngleError = function getShortestAngleError(targetAngle, currentAngle) {
    const diff = ((targetAngle - currentAngle + 90) % 180 + 180) % 180 - 90;
    return Math.abs(diff);
  };

  HG.formatMissionTime = function formatMissionTime(milliseconds) {
    const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  HG.getElements = function getElements() {
    return {
      shell: document.querySelector(".game-shell"),
      scene: document.getElementById("scene"),
      sceneWrap: document.querySelector(".scene-wrap"),
      sunGlow: document.getElementById("sunGlow"),
      sunOuter: document.getElementById("sunOuter"),
      sunCore: document.getElementById("sunCore"),
      sunArcPath: document.getElementById("sunArcPath"),
      windStreaks: document.getElementById("windStreaks"),
      dualLockFlare: document.getElementById("dualLockFlare"),
      laneTwoCableGroup: Array.from(document.querySelectorAll(".lane-two")),
      laneTwoMarker: document.getElementById("laneMarker2"),
      collectors: [
        document.getElementById("collector"),
        document.getElementById("collector2")
      ],
      predictionMarkers: [
        document.getElementById("prediction1"),
        document.getElementById("prediction2")
      ],
      predictionLabels: [
        document.querySelector("#prediction1 text"),
        document.querySelector("#prediction2 text")
      ],
      mirrors: [
        {
          mount: document.getElementById("mirrorMount"),
          panel: document.getElementById("mirrorPanel"),
          beam: document.getElementById("beam"),
          glow: document.getElementById("beamGlow"),
          sunRay: document.getElementById("sunRay1"),
          sunGlow: document.getElementById("sunRayGlow1")
        },
        {
          mount: document.getElementById("mirrorMount2"),
          panel: document.getElementById("mirrorPanel2"),
          beam: document.getElementById("beam2"),
          glow: document.getElementById("beamGlow2"),
          sunRay: document.getElementById("sunRay2"),
          sunGlow: document.getElementById("sunRayGlow2")
        }
      ],
      sheaves: [
        {
          element: document.getElementById("sheave1"),
          spokes: document.getElementById("sheaveSpokes1")
        },
        {
          element: document.getElementById("sheave2"),
          spokes: document.getElementById("sheaveSpokes2")
        }
      ],
      cablePaths: [
        { element: document.getElementById("cableRear1"), startY: 381, middleY: 483, endY: 585 },
        { element: document.getElementById("cableRear2"), startY: 411, middleY: 513, endY: 615 },
        { element: document.getElementById("cableFront1"), startY: 323, middleY: 425, endY: 527 },
        { element: document.getElementById("cableFront2"), startY: 353, middleY: 455, endY: 557 }
      ],
      gondola1: document.getElementById("gondola1"),
      gondola2: document.getElementById("gondola2"),
      waterBody: document.getElementById("stationWater"),
      waterline: document.getElementById("stationWaterline"),
      waterPercentLabel: document.getElementById("waterPercent"),
      waterCountdown: document.getElementById("waterCountdown"),
      waterCountdownLabel: document.getElementById("waterCountdownLabel"),
      waterGauge: document.querySelector(".water-gauge"),
      waterGaugeFill: document.getElementById("waterGaugeFill"),
      waterWarning: document.getElementById("waterWarning"),
      leverAvailability: document.getElementById("leverAvailability"),
      controlLevers: Array.from(document.querySelectorAll(".lever-row")),
      windReading: document.getElementById("windReading"),
      windLabel: document.getElementById("windLabel"),
      windHint: document.getElementById("windHint"),
      windGauge: document.querySelector(".wind-gauge"),
      windGaugeFill: document.getElementById("windGaugeFill"),
      laneButtons: [
        document.getElementById("laneSelect1"),
        document.getElementById("laneSelect2")
      ],
      laneLabels: [
        document.getElementById("laneLabel1"),
        document.getElementById("laneLabel2")
      ],
      laneStatusLabels: [
        document.getElementById("laneLight1"),
        document.getElementById("laneLight2")
      ],
      beamStatus: document.getElementById("beamStatus"),
      missionNumber: document.getElementById("missionNumber"),
      missionPhase: document.getElementById("missionPhase"),
      missionTitle: document.getElementById("missionTitle"),
      missionObjective: document.getElementById("missionObjective"),
      missionTargetTag: document.getElementById("missionTargetTag"),
      missionTimer: document.getElementById("missionTimer"),
      tutorial: document.getElementById("tutorial"),
      tutorialIcon: document.getElementById("tutorialIcon"),
      tutorialTitle: document.getElementById("tutorialTitle"),
      tutorialText: document.getElementById("tutorialText"),
      levelDots: [
        document.getElementById("level1Dot"),
        document.getElementById("level2Dot"),
        document.getElementById("level3Dot"),
        document.getElementById("level4Dot")
      ],
      soundButton: document.getElementById("soundButton"),
      pauseButton: document.getElementById("pauseButton"),
      menuButton: document.getElementById("menuButton"),
      levelSelectOverlay: document.getElementById("levelSelectOverlay"),
      levelCardsContainer: document.getElementById("levelCards"),
      startCampaignButton: document.getElementById("startCampaignButton"),
      pauseOverlay: document.getElementById("pauseOverlay"),
      resumeButton: document.getElementById("resumeButton"),
      pauseRestartButton: document.getElementById("pauseRestartButton"),
      pauseMenuButton: document.getElementById("pauseMenuButton"),
      missionResult: document.getElementById("missionResult"),
      missionResultEyebrow: document.getElementById("missionResultEyebrow"),
      missionResultTitle: document.getElementById("missionResultTitle"),
      missionResultMessage: document.getElementById("missionResultMessage"),
      resultScoreLabel: document.getElementById("resultScoreLabel"),
      resultScore: document.getElementById("resultScore"),
      resultAccuracy: document.getElementById("resultAccuracy"),
      resultTime: document.getElementById("resultTime"),
      resultSummaryGrid: document.getElementById("resultSummaryGrid"),
      restartMissionButton: document.getElementById("restartMission"),
      nextLevelButton: document.getElementById("nextLevelButton"),
      resultMenuButton: document.getElementById("resultMenuButton")
    };
  };

  HG.createRuntimeState = function createRuntimeState(levelIndex) {
    const level = HG.LEVEL_CONFIGS[HG.clamp(levelIndex, 0, HG.LEVEL_CONFIGS.length - 1)];
    return {
      levelIndex: level.id - 1,
      selectedIndex: 0,
      elapsed: 0,
      missionElapsed: 0,
      missionStarted: false,
      missionPaused: false,
      missionFinished: false,
      previousFrameTime: null,
      laneIlluminationMs: [0, 0],
      waterCycleElapsed: 0,
      waterLevel: level.water.initial,
      waterDirection: 1,
      warningKey: "",
      sun: { x: level.sunArc.startX, y: level.sunArc.baseY },
      lanes: level.lanes.map(laneConfig => {
        const startX = HG.ROUTE_START_X + (HG.ROUTE_END_X - HG.ROUTE_START_X) * (laneConfig.phaseOffset / (laneConfig.routeDuration * 2));
        return {
          ...laneConfig,
          x: startX,
          y: laneConfig.baseY + startX * 0.117
        };
      }),
      mirrors: [
        { homeX: 650, homeY: 680, x: 650, y: 680, angle: 150, adjusted: false },
        { homeX: 980, homeY: 680, x: 980, y: 680, angle: -150, adjusted: false }
      ],
      sheaveRotations: [0, 0],
      levers: {
        gate: false,
        brake: false,
        pump: false
      },
      alignedLanes: [false, false],
      prevAlignedLanes: [false, false],
      prevWaterStage: 0,
      heldKeys: new Set(),
      dragState: null
    };
  };
})(window.HelioGame);
