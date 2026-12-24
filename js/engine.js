window.HelioGame = window.HelioGame || {};

(function (HG) {
  function boot() {
    const dom = HG.getElements();
    let activeLevelIndex = 0;
    let level = HG.LEVEL_CONFIGS[activeLevelIndex];
    let state = HG.createRuntimeState(activeLevelIndex);
    let rafId = null;

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function startLoop() {
      stopLoop();
      state.previousFrameTime = null;
      rafId = window.requestAnimationFrame(animate);
    }

    function setLevelSelectVisible(visible) {
      if (!dom.levelSelectOverlay) return;
      dom.levelSelectOverlay.hidden = !visible;
      if (visible) {
        HG.renderLevelCards(dom, idx => {
          HG.audio.unlock();
          loadLevel(idx, true);
        });
        const cleared = HG.storage.getCompletedCount();
        dom.startCampaignButton.textContent = cleared > 0 && cleared < HG.LEVEL_CONFIGS.length
          ? `CONTINUE (${cleared}/4 CLEARED)`
          : cleared === HG.LEVEL_CONFIGS.length
            ? "REPLAY CAMPAIGN"
            : "START LEVEL 1";
      }
    }

    function setPauseVisible(visible) {
      if (!dom.pauseOverlay) return;
      dom.pauseOverlay.hidden = !visible;
    }

    function initMirrorsToLevelOffset() {
      for (let i = 0; i < 2; i += 1) {
        const lane = state.lanes[Math.min(i, state.lanes.length - 1)];
        const required = HG.getReflectionAngle(state.mirrors[i], lane, state.sun);
        state.mirrors[i].angle = HG.normalizeMirrorAngle(required + level.initialMirrorOffset * (i === 0 ? 1 : -1));
        state.mirrors[i].adjusted = false;
        HG.setMirrorTransform(dom, state, i);
        HG.setSheaveRotation(dom, state, i);
      }
    }

    function loadLevel(index, autoStart) {
      activeLevelIndex = HG.clamp(index, 0, HG.LEVEL_CONFIGS.length - 1);
      level = HG.LEVEL_CONFIGS[activeLevelIndex];
      state = HG.createRuntimeState(activeLevelIndex);
      state.missionStarted = Boolean(autoStart);
      state.missionPaused = false;
      state.missionFinished = false;

      HG.applyLaneVisibility(dom, level);
      HG.updateMissionHeader(dom, level);
      HG.updateLevelDots(dom, activeLevelIndex);
      HG.updateSelectionVisuals(dom, state, level);

      const gust = HG.getGustStrength(0, level);
      HG.updateTramwayAndMirrors(state, level, gust);
      initMirrorsToLevelOffset();
      HG.renderScene(dom, state, level, gust, false);
      HG.renderWaterAndLevers(state, level, dom, performance.now());
      HG.updateTelemetry(dom, state, level, gust, [false, false]);

      dom.missionResult.hidden = true;
      setPauseVisible(false);
      setLevelSelectVisible(!autoStart);
      dom.pauseButton.disabled = !autoStart;
      dom.pauseButton.setAttribute("aria-pressed", "false");
      startLoop();
    }

    function finishMission() {
      if (state.missionFinished) return;
      state.missionFinished = true;
      state.heldKeys.clear();
      state.dragState = null;
      HG.audio.updateWind(0, false);

      const activeTimes = state.laneIlluminationMs.slice(0, level.laneCount);
      const lanePercentages = activeTimes.map(ms => Math.min(100, (ms / level.durationMs) * 100));
      const won = lanePercentages.every(pct => pct >= level.requiredIllumination);
      const score = Math.round(activeTimes.reduce((sum, ms) => sum + ms, 0) / 1000 * 10);
      const accuracy = Math.round(lanePercentages.reduce((sum, pct) => sum + pct, 0) / lanePercentages.length);
      const isFinalLevel = activeLevelIndex === HG.LEVEL_CONFIGS.length - 1;
      const isGrandVictory = won && isFinalLevel;

      HG.storage.saveLevelResult(level.id, score, accuracy, won);
      HG.updateLevelDots(dom, activeLevelIndex);
      HG.audio.playMissionResult(won, isGrandVictory);

      const summary = lanePercentages
        .map((pct, i) => `Lane ${i + 1}: ${Math.floor(pct)}%`)
        .join(" · ");

      dom.missionResultEyebrow.textContent = isGrandVictory
        ? "ALL 4 LEVELS COMPLETE · CAMPAIGN VICTORY"
        : won
          ? `LEVEL ${level.id} CLEARED`
          : `LEVEL ${level.id} RESULTS`;
      dom.missionResultTitle.textContent = isGrandVictory
        ? "Grand Victory!"
        : won
          ? `${level.shortTitle} complete`
          : "Mission incomplete";
      dom.missionResultMessage.textContent = won
        ? isGrandVictory
          ? `You mastered all four heliostat missions! Total best campaign score: ${HG.storage.getTotalBestScore()}.`
          : `Target met (${summary}). Proceed to Level ${level.id + 1}: ${HG.LEVEL_CONFIGS[activeLevelIndex + 1].shortTitle}.`
        : `${summary}. Required: ${level.requiredIllumination}%${level.laneCount > 1 ? " on each lane" : ""}.`;

      dom.resultScoreLabel.textContent = `SCORE / ${level.maxScore}`;
      dom.resultScore.textContent = String(score);
      dom.resultAccuracy.textContent = `${accuracy}%`;
      dom.resultTime.textContent = HG.formatMissionTime(state.missionElapsed);

      if (dom.resultSummaryGrid) {
        if (isGrandVictory) {
          const progress = HG.storage.load();
          dom.resultSummaryGrid.hidden = false;
          dom.resultSummaryGrid.innerHTML = HG.LEVEL_CONFIGS.map(cfg => {
            const rec = progress.levels[cfg.id];
            const text = rec ? `${rec.bestAccuracy}% · ${rec.bestScore}` : "—";
            return `<div><span>L${cfg.id}</span><strong>${text}</strong></div>`;
          }).join("");
        } else {
          dom.resultSummaryGrid.hidden = true;
          dom.resultSummaryGrid.innerHTML = "";
        }
      }

      dom.restartMissionButton.textContent = won ? "PLAY AGAIN" : "RETRY LEVEL";
      if (dom.nextLevelButton) {
        dom.nextLevelButton.hidden = !(won && !isFinalLevel);
        if (!dom.nextLevelButton.hidden) {
          dom.nextLevelButton.textContent = `LEVEL ${level.id + 1}`;
        }
      }

      dom.missionResult.classList.toggle("won", won);
      dom.missionResult.classList.toggle("failed", !won);
      dom.missionResult.hidden = false;
      dom.pauseButton.disabled = true;
      (won && !isFinalLevel ? dom.nextLevelButton : dom.restartMissionButton).focus();
    }

    const actions = {
      toggleSound() {
        const muted = HG.audio.toggleMute();
        dom.soundButton.classList.toggle("muted", muted);
        dom.soundButton.setAttribute("aria-pressed", String(muted));
      },
      togglePause() {
        if (!state.missionStarted || state.missionFinished) return;
        state.missionPaused = !state.missionPaused;
        state.heldKeys.clear();
        state.dragState = null;
        state.previousFrameTime = null;
        setPauseVisible(state.missionPaused);
        dom.pauseButton.setAttribute("aria-pressed", String(state.missionPaused));
        HG.audio.updateWind(0, !state.missionPaused);
      },
      openMenu() {
        state.missionStarted = false;
        state.missionPaused = false;
        state.missionFinished = false;
        state.heldKeys.clear();
        state.dragState = null;
        dom.missionResult.hidden = true;
        dom.pauseButton.disabled = true;
        dom.pauseButton.setAttribute("aria-pressed", "false");
        setPauseVisible(false);
        setLevelSelectVisible(true);
        HG.audio.updateWind(0, false);
      },
      restartLevel() {
        loadLevel(activeLevelIndex, true);
      },
      nextLevel() {
        if (activeLevelIndex < HG.LEVEL_CONFIGS.length - 1) {
          loadLevel(activeLevelIndex + 1, true);
        }
      }
    };

    function animate(time) {
      const delta = state.previousFrameTime === null ? 0 : Math.min(time - state.previousFrameTime, 100);
      state.previousFrameTime = time;

      const active = state.missionStarted && !state.missionPaused && !state.missionFinished;
      if (!state.missionPaused && !state.missionFinished) {
        state.elapsed += delta;
      }

      const gustStrength = HG.getGustStrength(state.elapsed, level);

      if (active) {
        HG.applyHeldRotation(dom, state, delta);
        const missionDelta = Math.min(delta, level.durationMs - state.missionElapsed);
        state.missionElapsed += missionDelta;
        state.sun = HG.getSunPosition(state, level);
        HG.updateWaterCycle(state, level, delta);
        HG.updateTramwayAndMirrors(state, level, gustStrength);

        const aligned = HG.updateBeams(state, level, dom);
        for (let i = 0; i < level.laneCount; i += 1) {
          if (aligned[i]) state.laneIlluminationMs[i] += missionDelta;
          if (aligned[i] && !state.prevAlignedLanes[i]) {
            HG.audio.playBeamLock(i);
          } else if (!aligned[i] && state.prevAlignedLanes[i]) {
            HG.audio.playBeamLost();
          }
          state.prevAlignedLanes[i] = aligned[i];
        }
        state.alignedLanes = aligned;
        const allAligned = aligned.slice(0, level.laneCount).every(Boolean);

        HG.renderScene(dom, state, level, gustStrength, allAligned);
        HG.renderWaterAndLevers(state, level, dom, time);
        HG.updateTelemetry(dom, state, level, gustStrength, aligned);
        HG.audio.updateWind(gustStrength, true);

        if (state.missionElapsed >= level.durationMs) {
          finishMission();
        }
      } else if (!state.missionStarted) {
        HG.updateTramwayAndMirrors(state, level, gustStrength);
        HG.renderScene(dom, state, level, gustStrength, false);
        HG.audio.updateWind(0, false);
      }

      if (!state.missionFinished) {
        rafId = window.requestAnimationFrame(animate);
      }
    }

    HG.bindControls(dom, () => ({ state, level, actions }));

    dom.soundButton.addEventListener("click", actions.toggleSound);
    dom.pauseButton.addEventListener("click", actions.togglePause);
    dom.menuButton.addEventListener("click", actions.openMenu);
    dom.startCampaignButton.addEventListener("click", () => {
      HG.audio.unlock();
      const progress = HG.storage.load();
      const nextIndex = HG.LEVEL_CONFIGS.findIndex(cfg => !(progress.levels[cfg.id] && progress.levels[cfg.id].won));
      loadLevel(nextIndex === -1 ? 0 : nextIndex, true);
    });
    dom.resumeButton.addEventListener("click", actions.togglePause);
    dom.pauseRestartButton.addEventListener("click", actions.restartLevel);
    dom.pauseMenuButton.addEventListener("click", actions.openMenu);
    dom.restartMissionButton.addEventListener("click", actions.restartLevel);
    dom.nextLevelButton.addEventListener("click", actions.nextLevel);
    dom.resultMenuButton.addEventListener("click", actions.openMenu);

    dom.levelDots.forEach((dot, idx) => {
      dot.addEventListener("click", () => {
        HG.audio.unlock();
        loadLevel(idx, true);
      });
    });

    loadLevel(0, false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window.HelioGame);
