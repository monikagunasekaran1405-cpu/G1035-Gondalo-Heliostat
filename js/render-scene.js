window.HelioGame = window.HelioGame || {};

(function (HG) {
  HG.setMirrorTransform = function setMirrorTransform(dom, state, index) {
    const mirror = state.mirrors[index];
    mirror.angle = HG.normalizeMirrorAngle(mirror.angle);
    const mirrorEl = dom.mirrors[index];
    mirrorEl.mount.setAttribute("transform", `translate(${mirror.x} ${mirror.y})`);
    mirrorEl.panel.setAttribute("transform", `rotate(${mirror.angle})`);
  };

  HG.setSheaveRotation = function setSheaveRotation(dom, state, index) {
    dom.sheaves[index].spokes.setAttribute("transform", `rotate(${state.sheaveRotations[index]})`);
  };

  HG.applyLaneVisibility = function applyLaneVisibility(dom, level) {
    const hasTwo = level.laneCount >= 2;
    dom.collectors[1].style.display = hasTwo ? "" : "none";
    dom.predictionMarkers[1].style.display = hasTwo ? "" : "none";
    dom.mirrors[1].mount.style.display = hasTwo ? "" : "none";
    dom.sheaves[1].element.style.display = hasTwo ? "" : "none";
    dom.laneTwoMarker.style.display = hasTwo ? "" : "none";
    dom.laneButtons[1].style.display = hasTwo ? "" : "none";
    dom.laneTwoCableGroup.forEach(el => {
      if (el.classList.contains("cable")) {
        el.style.opacity = hasTwo ? "" : "0.14";
      }
    });
    if (dom.gondola2) {
      dom.gondola2.style.opacity = hasTwo ? "" : "0.28";
    }
    if (dom.mirrors[1].beam) {
      [dom.mirrors[1].beam, dom.mirrors[1].glow, dom.mirrors[1].sunRay, dom.mirrors[1].sunGlow].forEach(el => {
        el.style.display = hasTwo ? "" : "none";
        if (!hasTwo) el.classList.remove("active");
      });
    }
    dom.predictionLabels.forEach((label, idx) => {
      if (label) label.textContent = level.lookAheadLabel;
    });
  };

  HG.renderSunAndArc = function renderSunAndArc(dom, state, level) {
    const sun = state.sun;
    if (dom.sunGlow) {
      dom.sunGlow.setAttribute("cx", sun.x);
      dom.sunGlow.setAttribute("cy", sun.y);
    }
    if (dom.sunOuter) {
      dom.sunOuter.setAttribute("cx", sun.x);
      dom.sunOuter.setAttribute("cy", sun.y);
    }
    if (dom.sunCore) {
      dom.sunCore.setAttribute("cx", sun.x);
      dom.sunCore.setAttribute("cy", sun.y);
    }
    if (dom.sunArcPath) {
      if (level.sunArc && level.sunArc.enabled) {
        const s = level.sunArc;
        const midX = (s.startX + s.endX) / 2;
        const ctrlY = s.baseY - s.arcHeight * 1.95;
        dom.sunArcPath.setAttribute("d", `M ${s.startX} ${s.baseY} Q ${midX} ${ctrlY} ${s.endX} ${s.baseY}`);
        dom.sunArcPath.style.display = "";
      } else {
        dom.sunArcPath.style.display = "none";
      }
    }
  };

  HG.renderWindStreaks = function renderWindStreaks(dom, gustStrength) {
    if (!dom.windStreaks) return;
    const opacity = HG.clamp((gustStrength - 0.55) * 0.52, 0, 0.72);
    dom.windStreaks.style.opacity = opacity.toFixed(2);
    const speed = HG.clamp(1.6 - gustStrength * 0.45, 0.45, 1.5);
    dom.windStreaks.style.setProperty("--wind-duration", `${speed.toFixed(2)}s`);
  };

  HG.renderScene = function renderScene(dom, state, level, gustStrength, allAligned) {
    const mult = HG.computeLeverMultipliers(state);
    const cableSway = Math.sin(state.elapsed * 0.002) * level.cableSwayAmp * gustStrength;

    HG.renderSunAndArc(dom, state, level);
    HG.renderWindStreaks(dom, gustStrength);

    state.lanes.forEach((lane, index) => {
      dom.collectors[index].setAttribute("transform", `translate(${lane.x} ${lane.y}) scale(${lane.scale})`);
      const lookAheadTime = (state.elapsed * mult.brakeSpeedFactor) + level.lookAheadMs;
      const swayFactor = index === 0 ? mult.gateSwayFactor : 1;
      const predicted = HG.getLanePosition(lane, lookAheadTime, gustStrength, swayFactor);
      dom.predictionMarkers[index].setAttribute(
        "transform",
        `translate(${predicted.x} ${predicted.y - lane.targetOffsetY}) scale(${lane.scale})`
      );
    });

    dom.cablePaths.forEach(cable => {
      cable.element.setAttribute("d", `M-80 ${cable.startY} Q800 ${cable.middleY + cableSway} 1680 ${cable.endY}`);
    });

    for (let i = 0; i < level.laneCount; i += 1) {
      HG.setMirrorTransform(dom, state, i);
    }

    const phase = state.elapsed * level.gondolaSpeed;
    const gondola1X = 230 + ((phase * 12) % 1180);
    const gondola2X = 1390 - ((phase * 8) % 1160);
    dom.gondola1.setAttribute(
      "transform",
      `translate(${gondola1X} ${405 - (gondola1X - 230) * 0.127 + cableSway * 0.45})`
    );
    dom.gondola2.setAttribute(
      "transform",
      `translate(${gondola2X} ${555 - (gondola2X - 230) * 0.127 + cableSway * 0.45})`
    );

    if (dom.dualLockFlare) {
      const showFlare = allAligned && level.laneCount >= 2;
      dom.dualLockFlare.classList.toggle("active", showFlare);
    }
  };
})(window.HelioGame);
