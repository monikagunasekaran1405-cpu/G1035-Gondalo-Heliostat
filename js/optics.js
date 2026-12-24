window.HelioGame = window.HelioGame || {};

(function (HG) {
  HG.getSunPosition = function getSunPosition(state, level) {
    if (!level.sunArc || !level.sunArc.enabled) {
      const arc = level.sunArc || { startX: HG.DEFAULT_SUN.x, baseY: HG.DEFAULT_SUN.y };
      return { x: arc.startX, y: arc.baseY };
    }
    const progress = HG.clamp(state.missionElapsed / Math.max(1, level.durationMs), 0, 1);
    const x = level.sunArc.startX + (level.sunArc.endX - level.sunArc.startX) * progress;
    const y = level.sunArc.baseY - Math.sin(progress * Math.PI) * level.sunArc.arcHeight;
    return { x, y };
  };

  HG.getReflectionAngle = function getReflectionAngle(mirror, lane, sun) {
    const pivotY = mirror.y - 4;
    const incoming = Math.atan2(sun.y - pivotY, sun.x - mirror.x);
    const outgoing = Math.atan2(lane.y - lane.targetOffsetY - pivotY, lane.x - mirror.x);
    return HG.normalizeMirrorAngle((incoming + outgoing) * 90 / Math.PI + 90);
  };

  HG.evaluateBeam = function evaluateBeam(mirror, lane, sun, tolerance) {
    const targetPointY = lane.y - lane.targetOffsetY;
    const dx = lane.x - mirror.x;
    const dy = targetPointY - (mirror.y - 4);
    const requiredAngle = HG.getReflectionAngle(mirror, lane, sun);
    const angleError = HG.getShortestAngleError(requiredAngle, mirror.angle);
    const distance = Math.hypot(dx, dy);
    const active = angleError < tolerance && distance < 1200 && mirror.adjusted;
    return { active, requiredAngle, angleError, targetPointY };
  };

  HG.setBeamVisual = function setBeamVisual(mirrorEl, mirror, lane, sun, active) {
    const targetPointY = lane.y - lane.targetOffsetY;
    [mirrorEl.beam, mirrorEl.glow].forEach(line => {
      line.setAttribute("x1", mirror.x);
      line.setAttribute("y1", mirror.y - 4);
      line.setAttribute("x2", lane.x);
      line.setAttribute("y2", targetPointY);
      line.classList.toggle("active", active);
    });
    [mirrorEl.sunRay, mirrorEl.sunGlow].forEach(line => {
      line.setAttribute("x1", sun.x);
      line.setAttribute("y1", sun.y);
      line.setAttribute("x2", mirror.x);
      line.setAttribute("y2", mirror.y - 4);
      line.classList.toggle("active", active);
    });
  };

  HG.updateBeams = function updateBeams(state, level, dom) {
    const aligned = [false, false];
    for (let i = 0; i < 2; i += 1) {
      const mirrorEl = dom.mirrors[i];
      if (i >= level.laneCount) {
        mirrorEl.beam.classList.remove("active");
        mirrorEl.glow.classList.remove("active");
        mirrorEl.sunRay.classList.remove("active");
        mirrorEl.sunGlow.classList.remove("active");
        continue;
      }
      const mirror = state.mirrors[i];
      const lane = state.lanes[i];
      const result = HG.evaluateBeam(mirror, lane, state.sun, level.angleTolerance);
      HG.setBeamVisual(mirrorEl, mirror, lane, state.sun, result.active);
      aligned[i] = result.active;
    }
    return aligned;
  };
})(window.HelioGame);
