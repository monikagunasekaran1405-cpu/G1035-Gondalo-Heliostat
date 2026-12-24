window.HelioGame = window.HelioGame || {};

(function (HG) {
  HG.updateLevelDots = function updateLevelDots(dom, activeLevelIndex) {
    const progress = HG.storage.load();
    dom.levelDots.forEach((dot, idx) => {
      if (!dot) return;
      const lvl = HG.LEVEL_CONFIGS[idx];
      const done = Boolean(progress.levels[lvl.id] && progress.levels[lvl.id].won);
      dot.classList.toggle("active", idx === activeLevelIndex);
      dot.classList.toggle("complete", done && idx !== activeLevelIndex);
      dot.classList.toggle("done-active", done && idx === activeLevelIndex);
      dot.setAttribute(
        "aria-label",
        `Level ${lvl.id}: ${lvl.shortTitle}${done ? " (complete)" : idx === activeLevelIndex ? " (active)" : ""}`
      );
      dot.setAttribute("aria-current", idx === activeLevelIndex ? "step" : "false");
    });
  };

  HG.updateMissionHeader = function updateMissionHeader(dom, level) {
    dom.missionNumber.textContent = level.badge;
    dom.missionPhase.textContent = level.phaseLabel;
    dom.missionTitle.textContent = level.title;
    dom.missionObjective.textContent = level.objectiveText;
    dom.missionTargetTag.textContent = level.laneCount === 1
      ? `MISSION TIME · ${level.requiredIllumination}% TARGET`
      : `MISSION TIME · ${level.requiredIllumination}% EACH`;
    dom.missionTimer.textContent = HG.formatMissionTime(level.durationMs);
    dom.windLabel.textContent = level.wind.label;
    dom.windHint.textContent = level.wind.hint;
    dom.windGauge.setAttribute("aria-valuemax", String(level.wind.gaugeMax));
    level.lanes.forEach((laneCfg, idx) => {
      if (dom.laneLabels[idx]) dom.laneLabels[idx].textContent = laneCfg.label;
    });
    if (dom.shell) {
      dom.shell.dataset.level = String(level.id);
    }
  };

  HG.updateSelectionVisuals = function updateSelectionVisuals(dom, state, level) {
    const idx = state.selectedIndex;
    dom.mirrors.forEach((mirrorEl, mirrorIndex) => {
      mirrorEl.mount.classList.toggle("selected", mirrorIndex === idx);
    });
    dom.sheaves.forEach((sheaveEl, sheaveIndex) => {
      sheaveEl.element.classList.toggle("selected", sheaveIndex === idx);
    });
    dom.collectors.forEach((collectorEl, laneIndex) => {
      collectorEl.classList.toggle("selected-lane", laneIndex === idx);
    });
    dom.laneButtons.forEach((btn, laneIndex) => {
      btn.classList.toggle("selected", laneIndex === idx);
      btn.setAttribute("aria-pressed", String(laneIndex === idx));
    });

    dom.tutorialIcon.textContent = String(idx + 1);
    if (level.laneCount === 1) {
      dom.tutorialTitle.textContent = "Lock onto lane 1";
      dom.tutorialText.textContent = `Hold Q / E or drag mirror 1 · ${level.lookAheadLabel} reticle`;
    } else if (level.sunArc && level.sunArc.enabled) {
      dom.tutorialTitle.textContent = `Zenith track · Lane ${idx + 1}`;
      dom.tutorialText.textContent = "Sun is moving! Use Q / E or drag + Shift for fast slew";
    } else {
      dom.tutorialTitle.textContent = `Track lane ${idx + 1}`;
      dom.tutorialText.textContent = `Use the ${level.lookAheadLabel} reticle; correct drift with Q / E`;
    }
  };

  HG.updateTelemetry = function updateTelemetry(dom, state, level, gustStrength, alignedLanes) {
    const timerText = HG.formatMissionTime(level.durationMs - state.missionElapsed);
    if (dom.missionTimer.textContent !== timerText) {
      dom.missionTimer.textContent = timerText;
    }

    for (let i = 0; i < level.laneCount; i += 1) {
      const aligned = alignedLanes[i];
      const pct = Math.floor((state.laneIlluminationMs[i] / level.durationMs) * 100);
      dom.laneStatusLabels[i].textContent = `${aligned ? "LIT" : "OFF"} · ${pct}%`;
      dom.laneButtons[i].classList.toggle("lit", aligned);
      dom.laneButtons[i].setAttribute(
        "aria-label",
        `Select lane ${i + 1}; currently ${aligned ? "illuminated" : "off"}, ${pct}% mission illumination`
      );
    }

    const activeAligned = alignedLanes.slice(0, level.laneCount);
    const allAligned = activeAligned.every(Boolean);
    dom.beamStatus.classList.toggle("aligned", allAligned);

    let msg;
    if (level.laneCount === 1) {
      msg = allAligned
        ? "Solar beam locked! Keep tracking lane 1 to build illumination."
        : "Adjust mirror 1 with Q / E or drag to hit the collector.";
    } else if (allAligned) {
      msg = level.sunArc.enabled
        ? "Both collectors locked! Follow the moving sun arc."
        : "Both collectors illuminated. Keep switching to correct sway.";
    } else if (alignedLanes[0]) {
      msg = "Lane 1 lit. Switch to lane 2 (press 2) and adjust mirror 2.";
    } else if (alignedLanes[1]) {
      msg = "Lane 2 lit. Switch to lane 1 (press 1) and adjust mirror 1.";
    } else {
      msg = `Lane ${state.selectedIndex + 1} is off. Re-aim its mirror with Q / E or drag.`;
    }
    if (dom.beamStatus.textContent !== msg) {
      dom.beamStatus.textContent = msg;
    }

    const windPercent = Math.round(gustStrength * 100);
    dom.windReading.textContent = `${windPercent}%`;
    dom.windGaugeFill.style.width = `${HG.clamp((windPercent / level.wind.gaugeMax) * 100, 0, 100)}%`;
    dom.windGauge.setAttribute("aria-valuenow", String(windPercent));
  };

  HG.renderLevelCards = function renderLevelCards(dom, onSelectLevel) {
    if (!dom.levelCardsContainer) return;
    const progress = HG.storage.load();
    dom.levelCardsContainer.innerHTML = "";

    HG.LEVEL_CONFIGS.forEach((level, idx) => {
      const record = progress.levels[level.id];
      const won = Boolean(record && record.won);
      const card = document.createElement("button");
      card.type = "button";
      card.className = `level-card${won ? " completed" : ""}`;
      card.dataset.levelIndex = String(idx);
      const bestLine = record
        ? `Best: ${record.bestScore} · ${record.bestAccuracy}%`
        : `${level.laneCount} lane${level.laneCount > 1 ? "s" : ""} · ${Math.round(level.durationMs / 1000)}s`;
      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-badge">L${level.id}</span>
          <span class="level-state-pill">${won ? "CLEARED" : `${level.requiredIllumination}% GOAL`}</span>
        </div>
        <h3>${level.shortTitle}</h3>
        <p>${level.description}</p>
        <small>${bestLine}</small>
      `;
      card.addEventListener("click", () => onSelectLevel(idx));
      dom.levelCardsContainer.appendChild(card);
    });
  };
})(window.HelioGame);
