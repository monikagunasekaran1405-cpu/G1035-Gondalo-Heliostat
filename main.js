const collector = document.getElementById("collector");
const tutorial = document.getElementById("tutorial");
const tutorialIcon = document.getElementById("tutorialIcon");
const tutorialTitle = document.getElementById("tutorialTitle");
const tutorialText = document.getElementById("tutorialText");
const objectiveCheck = document.getElementById("objectiveCheck");
const objectiveText = document.getElementById("objectiveText");
const completeCard = document.getElementById("completeCard");
const destinationCard = document.getElementById("destinationCard");
const retryMessage = document.getElementById("retryMessage");
const journeyProgress = document.getElementById("journeyProgress");
const journeyLabel = document.getElementById("journeyLabel");
const illuminationProgress = document.getElementById("illuminationProgress");
const illuminationLabel = document.getElementById("illuminationLabel");
const routeDuration = 49000;
const routeStartX = 180;
const routeEndX = 1450;
const requiredIllumination = 70;

const mirrors = [
  {
    mount: document.getElementById("mirrorMount"),
    panel: document.getElementById("mirrorPanel"),
    beam: document.getElementById("beam"),
    glow: document.getElementById("beamGlow"),
    sunRay: document.getElementById("sunRay1"),
    sunGlow: document.getElementById("sunRayGlow1"),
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
    x: 980,
    y: 680,
    angle: -150,
    adjusted: false
  }
];

let selectedIndex = 0;
let completed = false;
let destinationReached = false;
let routeElapsed = 0;
let illuminatedTime = 0;
let previousFrameTime = null;
let targetX = routeStartX;
let targetY = 330 + targetX * 0.117;
const sun = { x: 1360, y: 155 };

const sheaves = [
  { element: document.getElementById("sheave1"), spokes: document.getElementById("sheaveSpokes1"), rotation: 0 },
  { element: document.getElementById("sheave2"), spokes: document.getElementById("sheaveSpokes2"), rotation: 0 }
];
function normalizeMirrorAngle(value) {
  return ((value % 180) + 180) % 180;
}

function getReflectionAngle(mirror, destinationX = targetX, destinationY = targetY - 28) {
  const incoming = Math.atan2(sun.y - (mirror.y - 4), sun.x - mirror.x);
  const outgoing = Math.atan2(destinationY - (mirror.y - 4), destinationX - mirror.x);
  return normalizeMirrorAngle((incoming + outgoing) * 90 / Math.PI + 90);
}

function setMirror(index) {
  const mirror = mirrors[index];
  mirror.angle = normalizeMirrorAngle(mirror.angle);
  mirror.mount.setAttribute("transform", `translate(${mirror.x} ${mirror.y})`);
  mirror.panel.setAttribute("transform", `rotate(${mirror.angle})`);
}

function selectMirror(index) {
  if (completed || destinationReached) return;
  selectedIndex = index;
  mirrors.forEach((mirror, i) => {
    mirror.mount.classList.toggle("selected", i === index);
  });
  sheaves.forEach((sheave, i) => {
    sheave.element.classList.toggle("selected", i === index);
  });
  tutorialIcon.textContent = String(index + 1);
  tutorialTitle.textContent = `Operate sheave ${index + 1}`;
  tutorialText.textContent = "Use Q / E to turn the cable wheel";
}

mirrors.forEach((mirror, index) => {
  mirror.mount.addEventListener("pointerdown", event => {
    if (completed || destinationReached) return;
    selectMirror(index);
  });

  mirror.mount.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectMirror(index);
    }
  });
});

window.addEventListener("keydown", event => {
  if (completed || destinationReached) return;
  if (event.key === "1") {
    selectMirror(0);
    return;
  }
  if (event.key === "2") {
    selectMirror(1);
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

sheaves.forEach((sheave, index) => {
  sheave.element.addEventListener("click", () => selectMirror(index));
  sheave.element.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectMirror(index);
    }
  });
});

function setBeam(mirror) {
  const dx = targetX - mirror.x;
  const targetPointY = targetY - 28;
  const dy = targetPointY - (mirror.y - 4);
  const requiredAngle = getReflectionAngle(mirror, targetX, targetPointY);
  const angleError = Math.abs(((requiredAngle - mirror.angle + 90) % 180 + 180) % 180 - 90);
  const sunX = sun.x - mirror.x;
  [mirror.beam, mirror.glow].forEach(line => {
    line.setAttribute("x1", mirror.x);
    line.setAttribute("y1", mirror.y - 4);
    line.setAttribute("x2", targetX);
    line.setAttribute("y2", targetPointY);
  });
  [mirror.sunRay, mirror.sunGlow].forEach(line => {
    line.setAttribute("x1", sun.x);
    line.setAttribute("y1", sun.y);
    line.setAttribute("x2", mirror.x);
    line.setAttribute("y2", mirror.y - 4);
  });

  const aligned = angleError < 4;
  const inRange = Math.hypot(dx, dy) < 1100 && sunX > 0;
  const active = aligned && inRange && mirror.adjusted;
  mirror.beam.classList.toggle("active", active);
  mirror.glow.classList.toggle("active", active);
  mirror.sunRay.classList.toggle("active", active);
  mirror.sunGlow.classList.toggle("active", active);
  return active;
}

function completeLevel() {
  completed = true;
  destinationReached = true;
  objectiveCheck.classList.add("done");
  objectiveText.textContent = `Illumination target met · ${requiredIllumination}%`;
  document.getElementById("level1Dot").classList.remove("active");
  document.getElementById("level1Dot").classList.add("complete");
  document.getElementById("level1Dot").setAttribute("aria-label", "Level 1 complete");
  document.getElementById("level2Dot").classList.remove("locked");
  document.getElementById("level2Dot").classList.add("unlocked");
  document.getElementById("level2Dot").setAttribute("aria-label", "Level 2 unlocked");
  mirrors.forEach(mirror => mirror.mount.classList.remove("selected"));
  sheaves.forEach(sheave => sheave.element.classList.remove("selected"));
  tutorialIcon.textContent = "✓";
  tutorialTitle.textContent = "Collector reached its destination";
  tutorialText.textContent = "Level 2 is now unlocked";
  setTimeout(() => {
    tutorial.classList.add("hidden");
    completeCard.classList.add("visible");
  }, 650);
}

function finishRoute() {
  destinationReached = true;
  if (illuminatedTime / routeDuration * 100 >= requiredIllumination) {
    completeLevel();
    return;
  }
  const illuminationPercent = Math.floor(illuminatedTime / routeDuration * 100);
  retryMessage.textContent = `${illuminationPercent}% illuminated · need ${requiredIllumination}%`;
  destinationCard.classList.add("visible");
  objectiveText.textContent = `Illumination target missed · ${illuminationPercent}%`;
  tutorialTitle.textContent = "Collector reached its destination";
  tutorialText.textContent = "Retry and keep both beams on the collector";
}

function animate(time) {
  const delta = previousFrameTime === null ? 0 : Math.min(time - previousFrameTime, 100);
  previousFrameTime = time;
  if (!destinationReached) {
    routeElapsed = Math.min(routeDuration, routeElapsed + delta);
    const routeFraction = routeElapsed / routeDuration;
    targetX = routeStartX + (routeEndX - routeStartX) * routeFraction;
    targetY = 330 + targetX * 0.117;
  }
  collector.setAttribute("transform", `translate(${targetX} ${targetY})`);

  const aligned1 = setBeam(mirrors[0]);
  const aligned2 = setBeam(mirrors[1]);

  if (!destinationReached) {
    if (aligned1 && aligned2) illuminatedTime = Math.min(routeDuration, illuminatedTime + delta);
    const routePercent = Math.floor(routeElapsed / routeDuration * 100);
    const illuminationPercent = Math.floor(illuminatedTime / routeDuration * 100);
    journeyProgress.style.width = `${routePercent}%`;
    journeyLabel.textContent = `${routePercent}%`;
    illuminationProgress.style.width = `${Math.min(100, illuminationPercent / requiredIllumination * 100)}%`;
    illuminationLabel.textContent = `${illuminationPercent}%`;
    const allSheavesAdjusted = mirrors.every(mirror => mirror.adjusted);
    objectiveText.textContent = `${allSheavesAdjusted ? "Collector illumination" : "Operate both sheaves"} · ${illuminationPercent}% / ${requiredIllumination}%`;
    if (routeElapsed >= routeDuration) finishRoute();
  }

  const phase = time * 0.018;
  document.getElementById("gondola1").setAttribute("transform", `translate(${230 + ((phase * 12) % 1180)} ${405 - ((230 + ((phase * 12) % 1180)) - 230) * 0.127})`);
  document.getElementById("gondola2").setAttribute("transform", `translate(${1390 - ((phase * 8) % 1160)} ${555 - (1390 - ((phase * 8) % 1160) - 230) * 0.127})`);

  requestAnimationFrame(animate);
}

document.getElementById("nextButton").addEventListener("click", () => {
  completeCard.classList.remove("visible");
});

document.getElementById("retryButton").addEventListener("click", () => {
  destinationCard.classList.remove("visible");
  destinationReached = false;
  routeElapsed = 0;
  illuminatedTime = 0;
  targetX = routeStartX;
  targetY = 330 + targetX * 0.117;
  journeyProgress.style.width = "0%";
  journeyLabel.textContent = "0%";
  illuminationProgress.style.width = "0%";
  illuminationLabel.textContent = "0%";
  objectiveCheck.classList.remove("done");
  mirrors.forEach((mirror, index) => {
    mirror.adjusted = false;
    mirror.angle = getReflectionAngle(mirror, routeStartX, 330 + routeStartX * 0.117 - 28) + 10;
    setMirror(index);
  });
  sheaves.forEach(sheave => {
    sheave.rotation = 0;
    sheave.spokes.removeAttribute("transform");
  });
  selectMirror(0);
});

document.getElementById("soundButton").addEventListener("click", event => {
  event.currentTarget.classList.toggle("muted");
});

selectMirror(0);
mirrors.forEach((mirror, index) => {
  mirror.angle = getReflectionAngle(mirror, routeStartX, 330 + routeStartX * 0.117 - 28) + 10;
  setMirror(index);
});
requestAnimationFrame(animate);
