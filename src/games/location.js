import { recordLine, saveScore } from "../storage.js";

const ROUNDS = 5;
const GOAL = 3000;
const EARTH_RADIUS_KM = 6371;
const format = number => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: number < 10 ? 1 : 0 }).format(number);

// Công thức Haversine: khoảng cách trên mặt cầu giữa hai cặp vĩ độ, kinh độ.
export function distanceKm(a, b) {
  const rad = degrees => degrees * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function scoreDistance(km) {
  return Math.round(1000 * Math.max(0, 1 - km / 10000));
}

export function pickPlaces(places, count) {
  const pool = [...places];
  const picked = [];
  while (picked.length < count && pool.length) {
    picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return picked;
}

let leafletLoading = null;
function loadLeaflet() {
  leafletLoading ??= new Promise((resolve, reject) => {
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "./vendor/leaflet/leaflet.css";
    const script = document.createElement("script");
    script.src = "./vendor/leaflet/leaflet.js";
    script.onload = () => resolve(window.L);
    script.onerror = () => { leafletLoading = null; reject(new Error("Không tải được bản đồ.")); };
    document.head.append(style, script);
  });
  return leafletLoading;
}

export function mount(root) {
  let active = true;
  let L = null;
  let map = null;
  let places = [];
  let chosen = [];
  let round = 0;
  let total = 0;
  root.innerHTML = `
    <section class="game-head"><p class="eyebrow">TRÒ 03 / Ở ĐÂU ĐÂY?</p><h1>Ảnh này chụp ở đâu?</h1><p>Xem ảnh rồi ghim vị trí trên bản đồ. 5 vòng, càng gần càng nhiều điểm.</p></section>
    <div class="place-area"><div id="placeStatus" class="message" role="status">Đang tải dữ liệu...</div><div id="placePlay"></div></div>`;
  const status = root.querySelector("#placeStatus");
  const play = root.querySelector("#placePlay");

  function removeMap() {
    map?.remove();
    map = null;
  }

  function start() {
    round = 0;
    total = 0;
    chosen = pickPlaces(places, ROUNDS);
    showRound();
  }

  function showRound() {
    removeMap();
    const place = chosen[round];
    let guess = null;
    let marker = null;
    let locked = false;
    status.textContent = `Vòng ${round + 1}/${ROUNDS} · Tổng điểm: ${total}`;
    play.innerHTML = `
      <div class="place-play">
        <figure class="place-photo"><img src="${place.image}" alt="Ảnh địa điểm cần đoán"></figure>
        <div id="placeMap" class="place-map" aria-label="Bản đồ: bấm để ghim, hoặc dùng phím mũi tên và Enter để ghim giữa bản đồ"></div>
      </div>
      <div class="place-actions"><div id="placeInfo" aria-live="polite"><p>Bấm lên bản đồ để đặt ghim. Bấm chỗ khác để đổi.</p></div><button id="placeSubmit" class="primary" disabled>Chốt vị trí</button></div>`;
    const info = play.querySelector("#placeInfo");
    const submit = play.querySelector("#placeSubmit");
    play.querySelector("img").onerror = event => { event.target.parentElement.textContent = "Không tải được ảnh này."; };

    map = L.map(play.querySelector("#placeMap"), {
      worldCopyJump: true, minZoom: 1,
      zoomAnimation: false // Leaflet báo lỗi nếu bản đồ bị gỡ giữa lúc đang phóng.
    }).setView([20, 20], 1);
    let tileFailed = false;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).on("tileerror", () => {
      if (tileFailed || locked) return;
      tileFailed = true;
      info.innerHTML = "<p>Không tải được nền bản đồ. Trò này cần kết nối mạng.</p>";
    }).addTo(map);
    const pin = kind => L.divIcon({ className: `pin-${kind}`, html: '<div class="pin-body"></div>', iconSize: [24, 24], iconAnchor: [12, 29] });

    function setGuess(latlng) {
      if (locked) return;
      const wrapped = latlng.wrap();
      guess = { lat: wrapped.lat, lon: wrapped.lng };
      if (marker) marker.setLatLng(latlng);
      else marker = L.marker(latlng, { icon: pin("guess"), interactive: false, keyboard: false }).addTo(map);
      submit.disabled = false;
    }
    map.on("click", event => setGuess(event.latlng));
    map.getContainer().addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target === map.getContainer()) setGuess(map.getCenter());
    });

    submit.onclick = () => {
      locked = true;
      const km = distanceKm(guess, place);
      const points = scoreDistance(km);
      total += points;
      status.textContent = `Vòng ${round + 1}/${ROUNDS} · Tổng điểm: ${total}`;
      // Chọn bản sao gần nhất của đáp án để đường nối không vòng ngược quả đất.
      const from = [guess.lat, guess.lon];
      const to = [place.lat, place.lon + 360 * Math.round((guess.lon - place.lon) / 360)];
      marker.setLatLng(from);
      L.marker(to, { icon: pin("answer"), interactive: false, keyboard: false }).addTo(map);
      L.polyline([from, to], { color: "#123a4e", weight: 3, dashArray: "6 7", interactive: false }).addTo(map);
      map.fitBounds([from, to], { padding: [45, 45], maxZoom: 12, animate: false });
      info.innerHTML = `<p><strong>${place.name}</strong>, ${place.region}</p><p>Cách ${format(km)} km · <strong>+${points} điểm</strong></p><small>Ảnh: ${place.artist}, ${place.license} · <a href="${place.imageSource}" target="_blank" rel="noopener noreferrer">Nguồn ảnh</a></small>`;
      submit.textContent = round + 1 === ROUNDS ? "Xem kết quả →" : "Vòng tiếp →";
      submit.onclick = () => {
        round++;
        if (round === ROUNDS) showSummary(); else showRound();
      };
    };
  }

  function showSummary() {
    removeMap();
    const record = saveScore("location", total, GOAL);
    status.textContent = `Hoàn thành ${ROUNDS} vòng`;
    play.innerHTML = `<div class="summary"><p class="eyebrow">KẾT QUẢ</p><h2>${total}/${ROUNDS * 1000} điểm</h2><p>Mục tiêu: ${GOAL} điểm.</p><p>${recordLine(record, ROUNDS * 1000)}</p><button id="placeAgain" class="primary">Chơi lại</button></div>`;
    play.querySelector("#placeAgain").onclick = start;
  }

  const loadPlaces = fetch("./data/places.json").then(response => {
    if (!response.ok) throw new Error("Không tải được dữ liệu.");
    return response.json();
  });
  Promise.all([loadPlaces, loadLeaflet()]).then(([placeData, leaflet]) => {
    if (!active) return;
    places = placeData;
    L = leaflet;
    start();
  }).catch(() => { if (active) status.textContent = "Không tải được dữ liệu. Hãy chạy bằng máy chủ tĩnh."; });
  return () => { active = false; removeMap(); };
}
