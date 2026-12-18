const collector = document.getElementById("collector");
const tutorial = document.getElementById("tutorial");
const tutorialIcon = document.getElementById("tutorialIcon");
const tutorialTitle = document.getElementById("tutorialTitle");
const tutorialText = document.getElementById("tutorialText");
const waterBody = document.getElementById("stationWater");
const waterline = document.getElementById("stationWaterline");
const waterPercentLabel = document.getElementById("waterPercent");
const waterCountdown = document.getElementById("waterCountdown");
const waterGauge = document.querySelector(".water-gauge");
const waterGaugeFill = document.getElementById("waterGaugeFill");
const waterWarning = document.getElementById("waterWarning");
const waterCountdownLabel = document.getElementById("waterCountdownLabel");
const leverAvailability = document.getElementById("leverAvailability");
const windReading = document.getElementById("windReading");
const beamStatus = document.getElementById("beamStatus");
const missionTimer = document.getElementById("missionTimer");
const missionResult = document.getElementById("missionResult");
const missionResultEyebrow = document.getElementById("missionResultEyebrow");
const missionResultTitle = document.getElementById("missionResultTitle");
const missionResultMessage = document.getElementById("missionResultMessage");
const resultScore = document.getElementById("resultScore");
const resultAccuracy = document.getElementById("resultAccuracy");
const resultTime = document.getElementById("resultTime");
const restartMissionButton = document.getElementById("restartMission");
const levelThreeDot = document.getElementById("level3Dot");
const windGauge = document.querySelector(".wind-gauge");
const windGaugeFill = document.getElementById("windGaugeFill");
const laneStatusLabels = [document.getElementById("laneLight1"), document.getElementById("laneLight2")];
const laneButtons = [document.getElementById("laneSelect1"), document.getElementById("laneSelect2")];
const cablePaths = [
  { element: document.getElementById("cableRear1"), startY: 381, middleY: 483, endY: 585 },
  { element: document.getElementById("cableRear2"), startY: 411, middleY: 513, endY: 615 },
  { element: document.getElementById("cableFront1"), startY: 323, middleY: 425, endY: 527 },
  { element: document.getElementById("cableFront2"), startY: 353, middleY: 455, endY: 557 }
];

const waterRiseInterval = 10000;
const waterRiseStep = 10;
const missionDuration = 120000;
const requiredIllumination = 70;
const routeStartX = 100;
const routeEndX = 1500;
const lookAheadMs = 1800;
const stationFloor = 880;
const initialWaterPercent = 4;
const controlLevers = Array.from(document.querySelectorAll(".lever-row"));
const predictionMarkers = [document.getElementById("prediction1"), document.getElementById("prediction2")];
const lanes = [
  { collector, baseY: 330, scale: 1, targetOffsetY: 28, routeDuration: 28000, phaseOffset: 0, swayOffset: 0, x: routeStartX, y: 330 + routeStartX * 0.117 },
  { collector: document.getElementById("collector2"), baseY: 388, scale: 0.8, targetOffsetY: 22.4, routeDuration: 22000, phaseOffset: 5500, swayOffset: 1.3, x: routeStartX + (routeEndX - routeStartX) * 0.25, y: 388 + (routeStartX + (routeEndX - routeStartX) * 0.25) * 0.117 }
];
const mirrors = [
  {
    mount: document.getElementById("mirrorMount"),
    panel: document.getElementById("mirrorPanel"),
    beam: document.getElementById("beam"),
    glow: document.getElementById("beamGlow"),
    sunRay: document.getElementById("sunRay1"),
    sunGlow: document.getElementById("sunRayGlow1"),
    homeX: 650,
    homeY: 680,
    x: 650,
    y: 680,
    angle: 150,
    adjusted: false
  },
  {
    mount: document.getElementById("mirrorMount2"),
    panel: document.getElementById("mirrorPanel2"),
    beam: document.getElementById("beam2"),
    glow: document.getElementById("beamGlow2"),
    sunRay: document.getElementById("sunRay2"),
    sunGlow: document.getElementById("sunRayGlow2"),
    homeX: 980,
    homeY: 680,
    x: 980,
    y: 680,
    angle: -150,
    adjusted: false
  }
];
const sheaves = [
  { element: document.getElementById("sheave1"), spokes: document.getElementById("sheaveSpokes1"), rotation: 0 },
  { element: document.getElementById("sheave2"), spokes: document.getElementById("sheaveSpokes2"), rotation: 0 }
];

let selectedIndex = 0;
let elapsed = 0;
let missionElapsed = 0;
let missionFinished = false;
const laneIlluminationMs = [0, 0];
let waterCycleElapsed = 0;
let waterLevel = initialWaterPercent;
let waterDirection = 1;
let previousFrameTime = null;
let warningKey = "";
const sun = { x: 1360, y: 155 };

function normalizeMirrorAngle(value) {
  return ((value % 180) + 180) % 180;
}

function getReflectionAngle(mirror, lane) {
  const incoming = Math.atan2(sun.y - (mirror.y - 4), sun.x - mirror.x);
  const outgoing = Math.atan2(lane.y - lane.targetOffsetY - (mirror.y - 4), lane.x - mirror.x);
  return normalizeMirrorAngle((incoming + outgoing) * 90 / Math.PI + 90);
}

function setMirror(index) {
  const mirror = mirrors[index];
  mirror.angle = normalizeMirrorAngle(mirror.angle);
  mirror.mount.setAttribute("transform", `translate(${mirror.x} ${mirror.y})`);
  mirror.panel.setAttribute("transform", `rotate(${mirror.angle})`);
}

function selectMirror(index) {
  selectedIndex = index;
  mirrors.forEach((mirror, mirrorIndex) => {
    mirror.mount.classList.toggle("selected", mirrorIndex === index);
  });
  sheaves.forEach((sheave, sheaveIndex) => {
    sheave.element.classList.toggle("selected", sheaveIndex === index);
  });
  lanes.forEach((lane, laneIndex) => {
    lane.collector.classList.toggle("selected-lane", laneIndex === index);
    laneButtons[laneIndex].classList.toggle("selected", laneIndex === index);
    laneButtons[laneIndex].setAttribute("aria-pressed", String(laneIndex === index));
  });
  tutorialIcon.textContent = String(index + 1);
  tutorialTitle.textContent = `Track fast lane ${index + 1}`;
  tutorialText.textContent = "Use the +1.8s reticle; correct gust drift with Q / E";
}

function getGustStrength(time) {
  return 1.15 + (0.65 * (0.5 + 0.5 * Math.sin(time * 0.00115)));
}

function getLanePosition(lane, time, gustStrength = getGustStrength(time)) {
  const laneTime = (time + lane.phaseOffset) % (lane.routeDuration * 2);
  const lanePhase = laneTime / lane.routeDuration;
  const routeFraction = lanePhase <= 1 ? lanePhase : 2 - lanePhase;
  const routeX = routeStartX + (routeEndX - routeStartX) * routeFraction;
  return {
    x: routeX + Math.sin(time * 0.0024 + lane.swayOffset) * 23 * gustStrength,
    y: lane.baseY + routeX * 0.117 + Math.sin(time * 0.003 + 0.6 + lane.swayOffset) * 16 * gustStrength
  };
}

function formatMissionTime(milliseconds) {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function finishMission() {
  if (missionFinished) return;
  missionFinished = true;
  const lanePercentages = laneIlluminationMs.map(time => Math.min(100, time / missionDuration * 100));
  const won = lanePercentages.every(percentage => percentage >= requiredIllumination);
  const score = Math.round(laneIlluminationMs.reduce((total, time) => total + time, 0) / 1000 * 10);
  const accuracy = Math.round(lanePercentages.reduce((total, percentage) => total + percentage, 0) / lanePercentages.length);
  const percentageSummary = lanePercentages.map((percentage, index) => `Lane ${index + 1}: ${Math.floor(percentage)}%`).join(" · ");

  missionResultEyebrow.textContent = won ? "FINAL MISSION VICTORY" : "FINAL MISSION RESULTS";
  missionResultTitle.textContent = won ? "Victory!" : "Mission incomplete";
  missionResultMessage.textContent = won
    ? `Both collectors met the ${requiredIllumination}% illumination requirement.`
    : `${percentageSummary}. Both lanes need ${requiredIllumination}% illumination.`;
  resultScore.textContent = String(score);
  resultAccuracy.textContent = `${accuracy}%`;
  resultTime.textContent = formatMissionTime(missionElapsed);
  restartMissionButton.textContent = won ? "PLAY AGAIN" : "RETRY MISSION";
  missionResult.classList.toggle("won", won);
  missionResult.classList.toggle("failed", !won);
  levelThreeDot.classList.toggle("complete", won);
  levelThreeDot.classList.toggle("active", !won);
  levelThreeDot.setAttribute("aria-label", won ? "Level 3 complete" : "Level 3 in progress");
  missionResult.hidden = false;
  restartMissionButton.focus();
}

laneButtons.forEach((button, index) => {
  button.addEventListener("click", () => selectMirror(index));
});

mirrors.forEach((mirror, index) => {
  mirror.mount.addEventListener("pointerdown", () => selectMirror(index));
  mirror.mount.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectMirror(index);
    }
  });
});

sheaves.forEach((sheave, index) => {
  sheave.element.addEventListener("click", () => selectMirror(index));
  sheave.element.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectMirror(index);
    }
  });
});

window.addEventListener("keydown", event => {
  if (missionFinished) return;
  if (event.key === "1" || event.key === "2") {
    selectMirror(Number(event.key) - 1);
    return;
  }
  if (!["ArrowLeft", "ArrowRight", "q", "Q", "e", "E"].includes(event.key)) return;

  event.preventDefault();
  const mirror = mirrors[selectedIndex];
  const rotationStep = event.key === "ArrowLeft" || event.key.toLowerCase() === "q" ? -1 : 1;
  mirror.angle += rotationStep;
  mirror.adjusted = true;
  sheaves[selectedIndex].rotation += rotationStep;
  sheaves[selectedIndex].spokes.setAttribute("transform", `rotate(${sheaves[selectedIndex].rotation})`);
  setMirror(selectedIndex);
});

controlLevers.forEach(row => {
  const button = row.querySelector(".lever-button");
  button.addEventListener("click", () => {
    const engaged = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(engaged));
    button.textContent = engaged ? "RELEASE" : "ENGAGE";
    row.querySelector(".lever-state").textContent = engaged ? "ENGAGED" : "READY";
    row.classList.toggle("engaged", engaged);
  });
});

function setBeam(mirror, lane) {
  const targetPointY = lane.y - lane.targetOffsetY;
  const dx = lane.x - mirror.x;
  const dy = targetPointY - (mirror.y - 4);
  const requiredAngle = getReflectionAngle(mirror, lane);
  const angleError = Math.abs(((requiredAngle - mirror.angle + 90) % 180 + 180) % 180 - 90);
  const active = angleError < 4 && Math.hypot(dx, dy) < 1100 && sun.x > mirror.x && mirror.adjusted;

  [mirror.beam, mirror.glow].forEach(line => {
    line.setAttribute("x1", mirror.x);
    line.setAttribute("y1", mirror.y - 4);
    line.setAttribute("x2", lane.x);
    line.setAttribute("y2", targetPointY);
  });
  [mirror.sunRay, mirror.sunGlow].forEach(line => {
    line.setAttribute("x1", sun.x);
    line.setAttribute("y1", sun.y);
    line.setAttribute("x2", mirror.x);
    line.setAttribute("y2", mirror.y - 4);
  });
  mirror.beam.classList.toggle("active", active);
  mirror.glow.classList.toggle("active", active);
  mirror.sunRay.classList.toggle("active", active);
  mirror.sunGlow.classList.toggle("active", active);
  return active;
}

function updateWater(time) {
  const surfaceY = stationFloor - waterLevel * 2.2;
  const wave = Math.sin(time * 0.002) * 5;
  const surfacePath = `M1068 ${surfaceY} Q1185 ${surfaceY - 8 + wave} 1303 ${surfaceY} T1538 ${surfaceY}`;
  waterBody.setAttribute("d", `${surfacePath} V890 H1068Z`);
  waterline.setAttribute("d", surfacePath);
  waterPercentLabel.textContent = `${String(Math.floor(waterLevel)).padStart(2, "0")}%`;
  waterGaugeFill.style.width = `${waterLevel}%`;
  waterGauge.setAttribute("aria-valuenow", String(Math.floor(waterLevel)));
  waterCountdownLabel.textContent = waterDirection > 0 ? "NEXT WATER RISE" : "NEXT WATER DROP";
  waterCountdown.textContent = `${Math.ceil((waterRiseInterval - waterCycleElapsed) / 1000)}s`;

  let stage = 0;
  let message = waterDirection > 0
    ? "Water changes every 10 seconds. Mirror controls stay available with 1 / 2 and Q / E."
    : "Water is receding. All lower controls are clear; use 1 / 2 and Q / E to keep tracking.";
  if (waterDirection > 0) {
    if (waterLevel >= 80) {
      stage = 3;
      message = "CRITICAL: All lower levers are submerged. Mirror controls remain available.";
    } else if (waterLevel >= 74) {
      stage = 3;
      message = "CRITICAL: Drain pump will submerge at 80%. Mirror controls remain available.";
    } else if (waterLevel >= 62) {
      stage = 2;
      message = "CAUTION: Transfer gate and cable brake are submerged. Drain pump remains online.";
    } else if (waterLevel >= 54) {
      stage = 2;
      message = "CAUTION: Transfer gate is submerged. Cable brake floods at 62%.";
    } else if (waterLevel >= 44) {
      stage = 1;
      message = "WARNING: Transfer gate is submerged. Mirror controls remain available.";
    } else if (waterLevel >= 24) {
      stage = 1;
      message = "WARNING: Water rising toward the lower levers. Transfer gate floods at 44%.";
    }
  } else if (waterLevel >= 80) {
    stage = 3;
    message = "CRITICAL: Water is receding. Lower levers return as each flood line clears.";
  } else if (waterLevel >= 74) {
    stage = 3;
    message = "Water is receding. Drain pump is clear; cable brake and gate remain flooded.";
  } else if (waterLevel >= 62) {
    stage = 2;
    message = "Water is receding. Drain pump is clear; cable brake and gate remain flooded.";
  } else if (waterLevel >= 54) {
    stage = 2;
    message = "Cable brake is back online. Transfer gate remains submerged.";
  } else if (waterLevel >= 44) {
    stage = 1;
    message = "Cable brake and drain pump are online. Transfer gate remains submerged.";
  }

  const nextWarningKey = `${waterDirection}:${stage}`;
  if (nextWarningKey !== warningKey || waterWarning.textContent !== message) {
    waterWarning.textContent = message;
    waterWarning.className = `water-warning stage-${stage}`;
    warningKey = nextWarningKey;
  }

  let availableCount = 0;
  controlLevers.forEach(row => {
    const button = row.querySelector(".lever-button");
    const state = row.querySelector(".lever-state");
    const submerged = waterLevel >= Number(row.dataset.floodLevel);
    button.disabled = submerged;
    row.classList.toggle("submerged", submerged);
    if (submerged) {
      button.textContent = "FLOODED";
      button.setAttribute("aria-pressed", "false");
      row.classList.remove("engaged");
      state.textContent = "SUBMERGED";
    } else {
      availableCount += 1;
      const engaged = button.getAttribute("aria-pressed") === "true";
      button.textContent = engaged ? "RELEASE" : "ENGAGE";
      state.textContent = engaged ? "ENGAGED" : "READY";
    }
  });
  leverAvailability.textContent = `${availableCount} / ${controlLevers.length} ONLINE`;
}

function animate(time) {
  if (missionFinished) return;
  const delta = previousFrameTime === null ? 0 : Math.min(time - previousFrameTime, 100);
  previousFrameTime = time;
  elapsed += delta;
  const missionDelta = Math.min(delta, missionDuration - missionElapsed);
  missionElapsed += missionDelta;
  const timerText = formatMissionTime(missionDuration - missionElapsed);
  if (missionTimer.textContent !== timerText) missionTimer.textContent = timerText;
  waterCycleElapsed += delta;
  if (waterCycleElapsed >= waterRiseInterval) {
    waterCycleElapsed -= waterRiseInterval;
    waterLevel += waterDirection * waterRiseStep;
    if (waterLevel >= 100) {
      waterLevel = 100;
      waterDirection = -1;
    } else if (waterLevel <= initialWaterPercent) {
      waterLevel = initialWaterPercent;
      waterDirection = 1;
    }
  }

  const gustStrength = getGustStrength(elapsed);
  const cableSway = Math.sin(elapsed * 0.002) * 22 * gustStrength;
  lanes.forEach((lane, index) => {
    const position = getLanePosition(lane, elapsed, gustStrength);
    lane.x = position.x;
    lane.y = position.y;
    lane.collector.setAttribute("transform", `translate(${lane.x} ${lane.y}) scale(${lane.scale})`);
    const lookAheadTime = elapsed + lookAheadMs;
    const predictedPosition = getLanePosition(lane, lookAheadTime);
    predictionMarkers[index].setAttribute("transform", `translate(${predictedPosition.x} ${predictedPosition.y - lane.targetOffsetY}) scale(${lane.scale})`);
  });
  cablePaths.forEach(cable => {
    cable.element.setAttribute("d", `M-80 ${cable.startY} Q800 ${cable.middleY + cableSway} 1680 ${cable.endY}`);
  });
  mirrors.forEach((mirror, index) => {
    const phaseOffset = index * 1.15;
    mirror.x = mirror.homeX + Math.sin(elapsed * 0.0022 + phaseOffset) * 17 * gustStrength;
    mirror.y = mirror.homeY + Math.cos(elapsed * 0.0026 + phaseOffset) * 12 * gustStrength;
    setMirror(index);
  });
  const alignedLanes = lanes.map((lane, index) => setBeam(mirrors[index], lane));
  alignedLanes.forEach((aligned, index) => {
    if (aligned) laneIlluminationMs[index] += missionDelta;
    const percentage = Math.floor(laneIlluminationMs[index] / missionDuration * 100);
    laneStatusLabels[index].textContent = `${aligned ? "LIT" : "OFF"} · ${percentage}%`;
    laneButtons[index].classList.toggle("lit", aligned);
    laneButtons[index].setAttribute("aria-label", `Select lane ${index + 1}; currently ${aligned ? "illuminated" : "off"}, ${percentage}% mission illumination`);
  });
  const bothAligned = alignedLanes.every(Boolean);
  beamStatus.classList.toggle("aligned", bothAligned);
  let alignmentMessage;
  if (bothAligned) {
    alignmentMessage = "Both collectors illuminated. Keep switching to correct sway.";
  } else if (alignedLanes[0]) {
    alignmentMessage = "Lane 1 lit. Switch to lane 2 and adjust its mirror.";
  } else if (alignedLanes[1]) {
    alignmentMessage = "Lane 2 lit. Switch to lane 1 and adjust its mirror.";
  } else {
    alignmentMessage = `Lane ${selectedIndex + 1} is off. Re-aim its mirror.`;
  }
  if (beamStatus.textContent !== alignmentMessage) beamStatus.textContent = alignmentMessage;
  updateWater(time);
  const windPercent = Math.round(gustStrength * 100);
  windReading.textContent = `${windPercent}%`;
  windGaugeFill.style.width = `${windPercent / 180 * 100}%`;
  windGauge.setAttribute("aria-valuenow", String(windPercent));

  const phase = time * 0.018;
  const gondola1X = 230 + ((phase * 12) % 1180);
  const gondola2X = 1390 - ((phase * 8) % 1160);
  document.getElementById("gondola1").setAttribute("transform", `translate(${gondola1X} ${405 - (gondola1X - 230) * 0.127 + cableSway * 0.45})`);
  document.getElementById("gondola2").setAttribute("transform", `translate(${gondola2X} ${555 - (gondola2X - 230) * 0.127 + cableSway * 0.45})`);

  if (missionElapsed >= missionDuration) finishMission();
  if (!missionFinished) requestAnimationFrame(animate);
}

document.getElementById("soundButton").addEventListener("click", event => {
  event.currentTarget.classList.toggle("muted");
});
restartMissionButton.addEventListener("click", () => window.location.reload());

selectMirror(0);
mirrors.forEach((mirror, index) => {
  mirror.angle = getReflectionAngle(mirror, lanes[index]) + 10;
  setMirror(index);
});
requestAnimationFrame(animate);
