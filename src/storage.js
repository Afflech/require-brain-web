function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === "object" ? value : {};
  } catch { return {}; } // Dữ liệu hỏng hoặc trình duyệt chặn localStorage.
}

export function readStats(key, fields) {
  const saved = read(key);
  return Object.fromEntries(fields.map(field =>
    [field, Number.isFinite(saved[field]) && saved[field] >= 0 ? saved[field] : 0]));
}

export function writeStats(key, stats) {
  try { localStorage.setItem(key, JSON.stringify(stats)); } catch { /* Vẫn chơi được, chỉ không lưu. */ }
}

const scoreFields = ["best", "played", "streak"];
export const readScore = game => readStats(`score:${game}`, scoreFields);

export function saveScore(game, points, goal) {
  const old = readScore(game);
  const stats = {
    best: Math.max(old.best, points),
    played: old.played + 1,
    streak: points >= goal ? old.streak + 1 : 0
  };
  writeStats(`score:${game}`, stats);
  return { ...stats, isRecord: points > old.best };
}

export const recordLine = ({ best, streak, isRecord }, max) =>
  `${isRecord ? "Kỷ lục mới! · " : ""}Cao nhất ${best}/${max} · Chuỗi đạt mục tiêu ${streak}`;
