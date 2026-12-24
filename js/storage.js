window.HelioGame = window.HelioGame || {};

(function (HG) {
  const STORAGE_KEY = "gondola_heliostat_progress_v1";

  function defaultData() {
    return {
      levels: {}
    };
  }

  HG.storage = {
    load() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultData();
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || !parsed.levels) return defaultData();
        return parsed;
      } catch (err) {
        return defaultData();
      }
    },
    saveLevelResult(levelId, score, accuracy, won) {
      const data = this.load();
      const prev = data.levels[levelId] || { bestScore: 0, bestAccuracy: 0, won: false };
      data.levels[levelId] = {
        bestScore: Math.max(prev.bestScore, score),
        bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
        won: Boolean(prev.won || won)
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (err) {
        // Ignore storage quota or private-browsing errors
      }
      return data;
    },
    getTotalBestScore() {
      const data = this.load();
      return Object.values(data.levels).reduce((sum, rec) => sum + (rec.bestScore || 0), 0);
    },
    getCompletedCount() {
      const data = this.load();
      return HG.LEVEL_CONFIGS.filter(lvl => data.levels[lvl.id] && data.levels[lvl.id].won).length;
    }
  };
})(window.HelioGame);
