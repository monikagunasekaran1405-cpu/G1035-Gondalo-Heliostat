window.HelioGame = window.HelioGame || {};

(function (HG) {
  function rotateMirror(dom, state, index, deltaDegrees) {
    const mirror = state.mirrors[index];
    mirror.angle = HG.normalizeMirrorAngle(mirror.angle + deltaDegrees);
    mirror.adjusted = true;
    state.sheaveRotations[index] += deltaDegrees;
    HG.setSheaveRotation(dom, state, index);
    HG.setMirrorTransform(dom, state, index);
    HG.audio.playGearTick();
  }

  HG.applyHeldRotation = function applyHeldRotation(dom, state, deltaMs) {
    if (!state.missionStarted || state.missionPaused || state.missionFinished) return;
    const left = state.heldKeys.has("arrowleft") || state.heldKeys.has("q");
    const right = state.heldKeys.has("arrowright") || state.heldKeys.has("e");
    if (left === right) return;
    const fast = state.heldKeys.has("shift");
    const degreesPerSec = fast ? 110 : 48;
    const step = (right ? 1 : -1) * degreesPerSec * (deltaMs / 1000);
    rotateMirror(dom, state, state.selectedIndex, step);
  };

  HG.bindControls = function bindControls(dom, getContext) {
    function selectMirror(index, silent) {
      const { state, level } = getContext();
      if (index < 0 || index >= level.laneCount) return;
      state.selectedIndex = index;
      HG.updateSelectionVisuals(dom, state, level);
      if (!silent) HG.audio.playSelect();
    }

    dom.laneButtons.forEach((btn, index) => {
      btn.addEventListener("click", () => {
        HG.audio.unlock();
        selectMirror(index);
      });
    });

    dom.mirrors.forEach((mirrorEl, index) => {
      mirrorEl.mount.addEventListener("pointerdown", event => {
        HG.audio.unlock();
        const { state, level } = getContext();
        if (index >= level.laneCount) return;
        selectMirror(index, true);
        if (!state.missionStarted || state.missionPaused || state.missionFinished) return;
        state.dragState = {
          index,
          startX: event.clientX,
          startY: event.clientY,
          startAngle: state.mirrors[index].angle,
          pointerId: event.pointerId
        };
        try {
          mirrorEl.mount.setPointerCapture(event.pointerId);
        } catch (err) {
          // Ignore synthetic pointer events
        }
      });

      mirrorEl.mount.addEventListener("pointermove", event => {
        const { state } = getContext();
        if (!state.dragState || state.dragState.pointerId !== event.pointerId) return;
        const dx = event.clientX - state.dragState.startX;
        const dy = event.clientY - state.dragState.startY;
        const targetAngle = state.dragState.startAngle + dx * 0.42 - dy * 0.28;
        const rawDelta = targetAngle - state.mirrors[state.dragState.index].angle;
        const delta = ((rawDelta + 90) % 180 + 180) % 180 - 90;
        if (Math.abs(delta) > 0.05) {
          rotateMirror(dom, state, state.dragState.index, delta);
        }
      });

      const endDrag = event => {
        const { state } = getContext();
        if (state.dragState && state.dragState.pointerId === event.pointerId) {
          state.dragState = null;
        }
      };
      mirrorEl.mount.addEventListener("pointerup", endDrag);
      mirrorEl.mount.addEventListener("pointercancel", endDrag);

      mirrorEl.mount.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectMirror(index);
        }
      });
    });

    dom.sheaves.forEach((sheaveEl, index) => {
      sheaveEl.element.addEventListener("click", () => {
        HG.audio.unlock();
        selectMirror(index);
      });
      sheaveEl.element.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectMirror(index);
        }
      });
    });

    dom.controlLevers.forEach(row => {
      const button = row.querySelector(".lever-button");
      const leverId = row.dataset.leverId;
      button.addEventListener("click", () => {
        HG.audio.unlock();
        const { state, level } = getContext();
        if (button.disabled || !leverId) return;
        const nextVal = !state.levers[leverId];
        state.levers[leverId] = nextVal;
        if (leverId === "pump" && nextVal) {
          HG.applyDrainPumpImpulse(state, level);
        }
        HG.audio.playLeverToggle(nextVal);
        HG.renderWaterAndLevers(state, level, dom, performance.now());
      });
    });

    window.addEventListener("keydown", event => {
      const { state, level, actions } = getContext();
      const key = event.key.toLowerCase();

      if (key === "m") {
        actions.toggleSound();
        return;
      }

      if (key === "escape" || key === "p") {
        if (state.missionStarted && !state.missionFinished) {
          event.preventDefault();
          actions.togglePause();
        }
        return;
      }

      if (!state.missionStarted || state.missionPaused || state.missionFinished) return;

      if (key === "1" || key === "2") {
        selectMirror(Number(key) - 1);
        return;
      }

      if (["arrowleft", "arrowright", "q", "e", "shift"].includes(key)) {
        if (key !== "shift") {
          event.preventDefault();
          HG.audio.unlock();
          if (!state.heldKeys.has(key)) {
            const tapStep = key === "arrowleft" || key === "q" ? -1.5 : 1.5;
            rotateMirror(dom, state, state.selectedIndex, event.shiftKey ? tapStep * 2 : tapStep);
          }
        }
        state.heldKeys.add(key);
      }
    });

    window.addEventListener("keyup", event => {
      const { state } = getContext();
      state.heldKeys.delete(event.key.toLowerCase());
    });

    window.addEventListener("blur", () => {
      const { state } = getContext();
      state.heldKeys.clear();
      state.dragState = null;
    });
  };
})(window.HelioGame);
