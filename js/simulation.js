window.HelioGame = window.HelioGame || {};

(function (HG) {
  HG.computeLeverMultipliers = function computeLeverMultipliers(state) {
    return {
      gateSwayFactor: state.levers.gate ? 0.72 : 1,
      brakeSpeedFactor: state.levers.brake ? 0.8 : 1,
      pumpActive: Boolean(state.levers.pump)
    };
  };

  HG.getGustStrength = function getGustStrength(elapsed, level) {
    const wind = level.wind;
    const wave = 0.5 + 0.5 * Math.sin(elapsed * wind.freq);
    let strength = wind.base + wind.amplitude * wave;
    if (wind.surgeAmp && wind.surgeFreq) {
      const surge = Math.max(0, Math.sin(elapsed * wind.surgeFreq));
      strength += wind.surgeAmp * surge * surge;
    }
    return Math.max(0.05, strength);
  };

  HG.getLanePosition = function getLanePosition(lane, time, gustStrength, swayFactor) {
    const span = HG.ROUTE_END_X - HG.ROUTE_START_X;
    const laneTime = (time + lane.phaseOffset) % (lane.routeDuration * 2);
    const lanePhase = laneTime / lane.routeDuration;
    const routeFraction = lanePhase <= 1 ? lanePhase : 2 - lanePhase;
    const routeX = HG.ROUTE_START_X + span * routeFraction;
    const swayMult = gustStrength * (swayFactor !== undefined ? swayFactor : 1);
    return {
      x: routeX + Math.sin(time * 0.0024 + lane.swayOffset) * lane.swayX * swayMult,
      y: lane.baseY + routeX * 0.117 + Math.sin(time * 0.003 + 0.6 + lane.swayOffset) * lane.swayY * swayMult
    };
  };

  HG.updateTramwayAndMirrors = function updateTramwayAndMirrors(state, level, gustStrength) {
    const mult = HG.computeLeverMultipliers(state);
    const laneElapsed = state.elapsed * mult.brakeSpeedFactor;

    state.lanes.forEach((lane, index) => {
      const swayFactor = index === 0 ? mult.gateSwayFactor : 1;
      const position = HG.getLanePosition(lane, laneElapsed, gustStrength, swayFactor);
      lane.x = position.x;
      lane.y = position.y;
    });

    state.mirrors.forEach((mirror, index) => {
      const phaseOffset = index * 1.15;
      const driftX = level.mirrorDrift.x;
      const driftY = level.mirrorDrift.y;
      mirror.x = mirror.homeX + Math.sin(state.elapsed * 0.0022 + phaseOffset) * driftX * gustStrength;
      mirror.y = mirror.homeY + Math.cos(state.elapsed * 0.0026 + phaseOffset) * driftY * gustStrength;
    });
  };
})(window.HelioGame);
