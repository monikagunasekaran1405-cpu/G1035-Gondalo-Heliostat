window.HelioGame = window.HelioGame || {};

(function (HG) {
  HG.updateWaterCycle = function updateWaterCycle(state, level, delta) {
    const cfg = level.water;
    if (!cfg.oscillate || cfg.step <= 0) {
      state.waterLevel = cfg.initial;
      state.waterCycleElapsed = 0;
      state.waterDirection = 1;
      return;
    }

    const effectiveInterval = state.levers.pump && state.waterDirection > 0
      ? cfg.intervalMs * 1.45
      : cfg.intervalMs;

    state.waterCycleElapsed += delta;
    if (state.waterCycleElapsed >= effectiveInterval) {
      state.waterCycleElapsed -= effectiveInterval;
      state.waterLevel += state.waterDirection * cfg.step;
      if (state.waterLevel >= cfg.max) {
        state.waterLevel = cfg.max;
        state.waterDirection = -1;
      } else if (state.waterLevel <= cfg.min) {
        state.waterLevel = cfg.min;
        state.waterDirection = 1;
      }
    }
    state.waterLevel = HG.clamp(state.waterLevel, cfg.min, cfg.max);
  };

  HG.applyDrainPumpImpulse = function applyDrainPumpImpulse(state, level) {
    if (!level.water.oscillate) return;
    state.waterLevel = HG.clamp(state.waterLevel - 10, level.water.min, level.water.max);
  };

  HG.getWaterMessage = function getWaterMessage(state, level) {
    const cfg = level.water;
    if (!cfg.oscillate || cfg.step <= 0) {
      return { stage: 0, message: cfg.note };
    }
    const waterLevel = state.waterLevel;
    const dir = state.waterDirection;
    let stage = 0;
    let message = dir > 0
      ? cfg.note
      : "Water is receding. All lower controls recover as flood lines clear.";

    if (dir > 0) {
      if (waterLevel >= 80) {
        stage = 3;
        message = "CRITICAL: All lower levers are submerged. Mirror controls remain available.";
      } else if (waterLevel >= 74) {
        stage = 3;
        message = "CRITICAL: Drain pump floods at 80%. Engage it now to shed water!";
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
        message = "WARNING: Water rising toward lower levers. Transfer gate floods at 44%.";
      }
    } else if (waterLevel >= 80) {
      stage = 3;
      message = "CRITICAL: Water is receding. Lower levers return as each flood line clears.";
    } else if (waterLevel >= 62) {
      stage = 2;
      message = "Water is receding. Drain pump is clear; cable brake and gate remain flooded.";
    } else if (waterLevel >= 44) {
      stage = 1;
      message = "Cable brake and drain pump are online. Transfer gate remains submerged.";
    }
    return { stage, message };
  };

  HG.renderWaterAndLevers = function renderWaterAndLevers(state, level, dom, time) {
    const surfaceY = HG.STATION_FLOOR - state.waterLevel * 2.2;
    const wave = Math.sin(time * 0.002) * 5;
    const surfacePath = `M1068 ${surfaceY} Q1185 ${surfaceY - 8 + wave} 1303 ${surfaceY} T1538 ${surfaceY}`;
    dom.waterBody.setAttribute("d", `${surfacePath} V890 H1068Z`);
    dom.waterline.setAttribute("d", surfacePath);
    dom.waterPercentLabel.textContent = `${String(Math.floor(state.waterLevel)).padStart(2, "0")}%`;
    dom.waterGaugeFill.style.width = `${state.waterLevel}%`;
    dom.waterGauge.setAttribute("aria-valuenow", String(Math.floor(state.waterLevel)));

    if (!level.water.oscillate || level.water.step <= 0) {
      dom.waterCountdownLabel.textContent = "RESERVOIR";
      dom.waterCountdown.textContent = "CALM";
    } else {
      const effectiveInterval = state.levers.pump && state.waterDirection > 0
        ? level.water.intervalMs * 1.45
        : level.water.intervalMs;
      dom.waterCountdownLabel.textContent = state.waterDirection > 0 ? "NEXT WATER RISE" : "NEXT WATER DROP";
      dom.waterCountdown.textContent = `${Math.max(1, Math.ceil((effectiveInterval - state.waterCycleElapsed) / 1000))}s`;
    }

    const { stage, message } = HG.getWaterMessage(state, level);
    const nextWarningKey = `${state.waterDirection}:${stage}`;
    if (nextWarningKey !== state.warningKey || dom.waterWarning.textContent !== message) {
      dom.waterWarning.textContent = message;
      dom.waterWarning.className = `water-warning stage-${stage}`;
      if (stage > state.prevWaterStage && state.missionStarted && !state.missionFinished) {
        HG.audio.playWaterWarning(stage);
      }
      state.prevWaterStage = stage;
      state.warningKey = nextWarningKey;
    }

    let availableCount = 0;
    dom.controlLevers.forEach(row => {
      const leverId = row.dataset.leverId;
      const button = row.querySelector(".lever-button");
      const label = row.querySelector(".lever-state");
      const submerged = state.waterLevel >= Number(row.dataset.floodLevel);
      button.disabled = submerged;
      row.classList.toggle("submerged", submerged);
      if (submerged) {
        if (leverId && state.levers[leverId]) state.levers[leverId] = false;
        button.textContent = "FLOODED";
        button.setAttribute("aria-pressed", "false");
        row.classList.remove("engaged");
        label.textContent = "SUBMERGED";
      } else {
        availableCount += 1;
        const engaged = leverId ? Boolean(state.levers[leverId]) : false;
        button.setAttribute("aria-pressed", String(engaged));
        button.textContent = engaged ? "RELEASE" : "ENGAGE";
        row.classList.toggle("engaged", engaged);
        label.textContent = engaged ? "ENGAGED" : "READY";
      }
    });
    dom.leverAvailability.textContent = `${availableCount} / ${dom.controlLevers.length} ONLINE`;
  };
})(window.HelioGame);
