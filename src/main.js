import { mount as mountWord } from "./games/wordle.js";
import { mount as mountSize } from "./games/size.js";
import { mount as mountLocation } from "./games/location.js";
import { readScore, readStats } from "./storage.js";

const app = document.querySelector("#app");
let cleanup = () => {};

function wordRecord() {
  const { wins, losses, streak } = readStats("wordleStats", ["wins", "losses", "streak"]);
  return wins + losses ? `Thắng ${wins}/${wins + losses} · Chuỗi ${streak}` : "";
}

function sizeRecord() {
  return [["size-objects", "Vật thể"], ["size-countries", "Địa lý"]]
    .map(([game, label]) => [readScore(game), label])
    .filter(([score]) => score.played)
    .map(([score, label]) => `${label} ${score.best}/1000`).join(" · ");
}

function locationRecord() {
  const { best, played } = readScore("location");
  return played ? `Cao nhất ${best}/5000` : "";
}

const games = [
  { mount: mountWord, icon: 'A<span class="accent">B</span>C', name: "Ô Chữ 5", about: "Đoán từ trong 6 lượt", record: wordRecord },
  { mount: mountSize, icon: "×10", name: "Tỉ Lệ Vạn Vật", about: "Ước lượng vật thể và diện tích quốc gia", record: sizeRecord },
  { mount: mountLocation, icon: 'N<span class="accent">°</span>E', name: "Ở Đâu Đây?", about: "Xem ảnh, ghim vị trí trên bản đồ", record: locationRecord }
];

function showHome() {
  cleanup();
  cleanup = () => {};
  app.innerHTML = `
    <section class="hero">
      <p class="eyebrow">CHỌN MỘT TRÒ</p>
      <h1>Đoán một chút,<br>vui một lúc.</h1>
      <p>Ba thử thách ngắn để khởi động trí óc.</p>
    </section>
    <div class="cards">${games.map(game => `
      <button class="card"><span class="card-icon">${game.icon}</span><strong>${game.name}</strong><small>${game.about}</small><span class="card-record">${game.record()}</span><span class="arrow">Chơi ngay →</span></button>`).join("")}
    </div>`;
  app.querySelectorAll(".card").forEach((card, i) => card.onclick = () => showGame(games[i].mount));
}

function showGame(mount) {
  cleanup();
  app.innerHTML = '<div id="game"></div>';
  cleanup = mount(app.querySelector("#game")) || (() => {});
}

document.querySelector("#homeButton").onclick = showHome;
showHome();
