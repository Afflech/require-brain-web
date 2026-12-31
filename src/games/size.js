import { recordLine, saveScore } from "../storage.js";

const ROUNDS = 10;
const GOAL = 600;
const units = { mm: 0.001, cm: 0.01, m: 1, km: 1000 };
const metres = item => item.size * units[item.unit];
const format = number => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 }).format(number);
const formatLength = value => {
  if (value < 0.001) return `${format(value * 1_000_000)} µm`;
  if (value < 0.01) return `${format(value * 1000)} mm`;
  if (value < 1) return `${format(value * 100)} cm`;
  if (value >= 1000) return `${format(value / 1000)} km`;
  return `${format(value)} m`;
};
const iconFor = item => item.path
  ? `<svg viewBox="0 0 ${item.width} ${item.height}" aria-hidden="true"><path d="${item.path}"/></svg>`
  : `<svg aria-hidden="true"><path ${item.evenodd ? 'fill-rule="evenodd" ' : ""}${item.rotate ? `transform="rotate(${item.rotate})" ` : ""}d="${item.iconPath}"/></svg>`;
const formatPercent = value => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(value);
const formatMeters = value => `${formatLength(Number(value.toPrecision(3)))}`;

export function scoreGuess(guess, actual) {
  return Math.round(Math.max(0, 100 * (1 - Math.abs(Math.log10(guess / actual)) / 2)));
}

// Khung hình theo mét khi số đo đã biết nằm theo chiều ngang hoặc chiều cao.
export function boxFor(measure, size, aspect) {
  return measure === "width" ? { width: size, height: size / aspect } : { width: size * aspect, height: size };
}

// Số pixel cho một đơn vị để hình tham chiếu và hình đoán nằm cạnh nhau, không tràn cảnh.
export const LAYOUT = { left: 28, gap: 44, right: 84, top: 34, ground: 42 };
export function fitScale(sceneWidth, sceneHeight, reference, targets) {
  const height = Math.max(reference.height, ...targets.map(box => box.height));
  const width = reference.width + Math.max(...targets.map(box => box.width));
  return Math.min((sceneHeight - LAYOUT.top - LAYOUT.ground) / height,
    (sceneWidth - LAYOUT.left - LAYOUT.gap - LAYOUT.right) / width);
}

// Chiếu quãng kéo lên đường chéo của hình, nên hình dẹt và hình cao đều kéo mượt như nhau.
export function ratioFromCornerDrag(ratio, width, height, dx, dy, power = 1) {
  const scale = Math.max(0, 1 + (dx * width - dy * height) / (width ** 2 + height ** 2));
  return Math.max(0.001, Math.min(1000, ratio * scale ** power));
}

// getBBox bỏ qua góc xoay, nên lấy mẫu các điểm trên đường vẽ rồi tự xoay.
function fitIcon(svg, rotate = 0) {
  const path = svg.querySelector("path");
  const angle = rotate * Math.PI / 180;
  const length = path.getTotalLength();
  const xs = [], ys = [];
  for (let i = 0; i <= 400; i++) {
    const { x, y } = path.getPointAtLength(length * i / 400);
    xs.push(x * Math.cos(angle) - y * Math.sin(angle));
    ys.push(x * Math.sin(angle) + y * Math.cos(angle));
  }
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  svg.setAttribute("viewBox", `${left} ${top} ${width} ${height}`);
  return width / height;
}

export function mount(root) {
  let active = true;
  let objects = [];
  let countries = [];
  let mode = "objects";
  let used = new Set();
  let pair = null;
  let round = 0;
  let total = 0;
  let resizeWatcher = null;
  root.innerHTML = `
    <section class="game-head"><p class="eyebrow">TRÒ 02 / TỈ LỆ VẠN VẬT</p><h1>Lớn gấp mấy lần?</h1><p>Ước lượng tỉ lệ qua 10 vòng: vật thể hoặc diện tích quốc gia.</p></section>
    <div class="size-area"><div class="mode-switch"><button type="button" data-mode="objects" class="selected">Vật thể</button><button type="button" data-mode="countries">Địa lý</button></div><div id="sizeStatus" class="message">Đang tải dữ liệu...</div><div id="sizePlay"></div></div>`;
  const status = root.querySelector("#sizeStatus");
  const play = root.querySelector("#sizePlay");

  function nextPair() {
    const items = mode === "countries" ? countries : objects;
    const choices = [];
    for (let i = 0; i < items.length; i++) for (let j = 0; j < items.length; j++) {
      if (i === j || used.has(`${i}-${j}`)) continue;
      const ratio = mode === "countries" ? items[j].areaKm2 / items[i].areaKm2 : metres(items[j]) / metres(items[i]);
      if (ratio >= 0.001 && ratio <= 1000) choices.push({ i, j, ratio });
    }
    pair = choices[Math.floor(Math.random() * choices.length)];
    used.add(`${pair.i}-${pair.j}`);
  }

  function showRound() {
    nextPair();
    const geography = mode === "countries";
    const items = geography ? countries : objects;
    let logRatio = 0;
    let locked = false;
    status.textContent = `Vòng ${round + 1}/${ROUNDS} · Tổng điểm: ${total}`;
    const reference = items[pair.i];
    const target = items[pair.j];
    const referenceInfo = geography
      ? `<span>Tham chiếu: <strong>${reference.name}</strong> (diện tích)<small>${format(reference.areaKm2)} km²</small></span>`
      : `<img src="${reference.image}" alt=""><span>Tham chiếu: <strong>${reference.name}</strong> (${reference.axis})<small>${format(reference.size)} ${reference.unit} · <a href="${reference.imageSource}" target="_blank" rel="noopener noreferrer">Nguồn ảnh</a></small></span>`;
    const targetInfo = geography
      ? `<span><strong>${target.name}</strong> (kéo để chỉnh diện tích)</span>`
      : `<img src="${target.image}" alt=""><span><strong>${target.name}</strong> (kéo để chỉnh ${target.axis})<small><a href="${target.imageSource}" target="_blank" rel="noopener noreferrer">Nguồn ảnh</a></small></span>`;
    play.innerHTML = `
      <p class="scene-hint">Kéo mũi tên ở góc để chỉnh ${geography ? "diện tích" : "kích thước"}; kéo thân hình đỏ để di chuyển tự do.</p>
      <div id="sizeScene" class="size-scene">
        <div class="scene-grid"></div><div class="scene-ground"></div>
        <div class="zoom-controls"><button id="zoomIn" type="button" aria-label="Phóng to cảnh">+</button><button id="zoomOut" type="button" aria-label="Thu nhỏ cảnh">−</button><button id="autoFit" type="button" title="Tự khớp cảnh" aria-label="Tự khớp cảnh">⤢</button></div>
        <div id="referenceShape" class="scene-object scene-reference ${geography ? "" : `by-${reference.measure}`}" aria-label="Tham chiếu: ${reference.name}"><div class="silhouette">${iconFor(reference)}</div></div>
        <div id="targetShape" class="scene-object scene-target" aria-label="Cần đoán: ${target.name}"><div class="silhouette">${iconFor(target)}</div><div id="resizeHandle" class="resize-handle" role="slider" tabindex="0" aria-label="Kéo góc trên phải để đổi tỉ lệ" aria-valuemin="0.001" aria-valuemax="1000" aria-valuenow="1">↗</div></div>
        <div id="answerShape" class="scene-object scene-answer" hidden><div class="silhouette">${iconFor(target)}</div></div>
        <span id="referenceDot" class="tiny-marker reference-marker" hidden>↗ rất nhỏ</span><span id="targetDot" class="tiny-marker target-marker" hidden>↗ rất nhỏ</span>
        <div id="scaleBar" class="scale-bar"><span></span><b></b></div>
      </div>
      <div class="scene-legend">
        <div>${referenceInfo}</div>
        <div>${targetInfo}</div>
      </div>
      <div class="scene-actions"><p id="ratioReadout" class="ratio-readout" aria-live="polite">${geography ? "Diện tích gấp" : "Bạn đoán:"} <strong>1 lần</strong></p><div id="scorePanel" class="score-panel" hidden><p><strong>0</strong> / 100</p><div id="scoreDetails"></div></div><button id="submitSize" class="primary">Chốt đáp án</button></div>`;
    const scene = play.querySelector("#sizeScene");
    const referenceShape = play.querySelector("#referenceShape");
    const frame = play.querySelector("#targetShape");
    const answerShape = play.querySelector("#answerShape");
    const handle = play.querySelector("#resizeHandle");
    const readout = play.querySelector("#ratioReadout strong");
    const referenceAspect = geography ? 0 : fitIcon(referenceShape.querySelector("svg"), reference.rotate);
    const targetAspect = geography ? 0 : fitIcon(frame.querySelector("svg"), target.rotate);
    if (!geography) fitIcon(answerShape.querySelector("svg"), target.rotate);
    const referenceBox = geography ? reference : boxFor(reference.measure, metres(reference), referenceAspect);
    const answerBox = geography ? target : boxFor(target.measure, metres(target), targetAspect);
    const guessBox = ratio => {
      const scale = geography ? Math.sqrt(ratio / pair.ratio) : ratio / pair.ratio;
      return { width: answerBox.width * scale, height: answerBox.height * scale };
    };
    const fitCamera = ratio => fitScale(scene.clientWidth, scene.clientHeight, referenceBox,
      revealed ? [guessBox(ratio), answerBox] : [guessBox(ratio)]);
    const clamp = value => Math.max(-3, Math.min(3, value));
    let moved = null; // Vị trí người chơi tự kéo tới; null thì hình nằm cạnh vật tham chiếu.
    let targetX = 0;
    let targetBottom = LAYOUT.ground;
    let cameraPx = null;
    let currentPxPerMet = 0;
    let drag = null;
    let move = null;
    let revealed = false;
    function updateScene() {
      const ratio = 10 ** logRatio;
      const pxPerMet = cameraPx || fitCamera(ratio);
      currentPxPerMet = pxPerMet;
      const place = (shape, box) => {
        const longest = Math.max(box.width, box.height) * pxPerMet;
        const scale = pxPerMet * Math.max(1, 6 / longest);
        shape.style.width = `${box.width * scale}px`;
        shape.style.height = `${box.height * scale}px`;
        return { width: box.width * scale, tiny: longest < 6 };
      };
      const shownReference = place(referenceShape, referenceBox);
      const shownTarget = place(frame, guessBox(ratio));
      targetX = moved ? moved.x : LAYOUT.left + shownReference.width + LAYOUT.gap;
      targetBottom = moved ? moved.bottom : LAYOUT.ground;
      const shapes = [frame];
      const shownAnswer = revealed ? place(answerShape, answerBox) : null;
      if (shownAnswer) shapes.push(answerShape);
      for (const shape of shapes) {
        shape.style.left = `${targetX}px`;
        shape.style.bottom = `${targetBottom}px`;
      }
      const referenceDot = play.querySelector("#referenceDot");
      const targetDot = play.querySelector("#targetDot");
      referenceDot.hidden = !shownReference.tiny;
      targetDot.hidden = !(shownAnswer || shownTarget).tiny;
      if (shownAnswer) targetDot.textContent = "↙ đáp án";
      referenceDot.style.left = `${LAYOUT.left + shownReference.width / 2}px`;
      targetDot.style.left = `${targetX + (shownAnswer || shownTarget).width / 2}px`;
      targetDot.style.bottom = `${targetBottom + 26}px`;
      const desiredStep = 65 / pxPerMet;
      const decade = 10 ** Math.floor(Math.log10(desiredStep));
      const steps = [1, 2, 5, 10].map(multiplier => multiplier * decade);
      const gridStep = steps.reduce((best, step) =>
        Math.abs(step * pxPerMet - 65) < Math.abs(best * pxPerMet - 65) ? step : best
      );
      const bar = play.querySelector("#scaleBar");
      bar.querySelector("span").style.width = `${gridStep * pxPerMet}px`;
      bar.querySelector("b").textContent = formatLength(gridStep * (geography ? 1000 : 1));
      scene.style.setProperty("--grid-size", `${gridStep * pxPerMet}px`);
      handle.setAttribute("aria-valuenow", Number(ratio.toPrecision(3)));
      handle.setAttribute("aria-valuetext", `${format(ratio)} lần`);
      readout.textContent = `${format(ratio)} lần`;
    }
    play.querySelector("#zoomIn").onclick = () => { cameraPx = currentPxPerMet * 2; updateScene(); };
    play.querySelector("#zoomOut").onclick = () => { cameraPx = currentPxPerMet / 2; updateScene(); };
    play.querySelector("#autoFit").onclick = () => {
      cameraPx = null;
      moved = null;
      updateScene();
    };
    handle.onpointerdown = event => {
      if (locked) return;
      event.stopPropagation();
      drag = { x: event.clientX, y: event.clientY, width: frame.offsetWidth,
        height: frame.offsetHeight, ratio: 10 ** logRatio };
      cameraPx = currentPxPerMet;
      scene.classList.add("dragging");
      handle.setPointerCapture(event.pointerId);
    };
    handle.onpointermove = event => {
      if (locked || !drag || !handle.hasPointerCapture(event.pointerId)) return;
      const ratio = ratioFromCornerDrag(drag.ratio, drag.width, drag.height,
        event.clientX - drag.x, event.clientY - drag.y, geography ? 2 : 1);
      logRatio = Math.log10(ratio);
      updateScene();
    };
    handle.onpointerup = handle.onpointercancel = event => {
      if (!drag) return;
      if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      drag = null;
      scene.classList.remove("dragging");
      // Kéo quá mép hoặc quá nhỏ thì tự khớp lại để mũi tên luôn với tới được.
      const right = targetX + frame.offsetWidth;
      const top = targetBottom + frame.offsetHeight;
      if (right > scene.clientWidth - 70 || top > scene.clientHeight - 20
        || Math.max(frame.offsetWidth, frame.offsetHeight) < 24) {
        cameraPx = null;
        moved = null;
        updateScene();
      }
    };
    frame.onpointerdown = event => {
      if (locked || event.target === handle) return;
      move = { x: event.clientX, y: event.clientY, left: targetX, bottom: targetBottom };
      scene.classList.add("dragging");
      frame.setPointerCapture(event.pointerId);
    };
    frame.onpointermove = event => {
      if (!move || !frame.hasPointerCapture(event.pointerId)) return;
      moved = {
        x: Math.max(0, Math.min(scene.clientWidth - Math.min(frame.offsetWidth, scene.clientWidth - 30),
          move.left + event.clientX - move.x)),
        bottom: Math.max(0, Math.min(scene.clientHeight - 30, move.bottom + move.y - event.clientY))
      };
      updateScene();
    };
    frame.onpointerup = frame.onpointercancel = event => {
      if (!move) return;
      if (frame.hasPointerCapture(event.pointerId)) frame.releasePointerCapture(event.pointerId);
      move = null;
      scene.classList.remove("dragging");
    };
    handle.onkeydown = event => {
      if (locked || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      logRatio = clamp(logRatio + (event.key === "ArrowUp" ? 0.05 : -0.05));
      updateScene();
    };
    updateScene();
    // Xoay điện thoại hoặc đổi cỡ cửa sổ thì sắp lại cảnh.
    let sceneWidth = scene.clientWidth;
    resizeWatcher?.disconnect();
    resizeWatcher = new ResizeObserver(() => {
      if (!scene.clientWidth || scene.clientWidth === sceneWidth) return;
      sceneWidth = scene.clientWidth;
      cameraPx = null;
      moved = null;
      updateScene();
    });
    resizeWatcher.observe(scene);
    const submitButton = play.querySelector("#submitSize");
    submitButton.onclick = () => {
      const guess = 10 ** logRatio;
      const points = scoreGuess(guess, pair.ratio);
      total += points;
      locked = true;
      submitButton.disabled = true;
      submitButton.textContent = "Vòng tiếp →";
      play.querySelector("#zoomIn").hidden = true;
      play.querySelector("#zoomOut").hidden = true;
      play.querySelector(".zoom-controls").classList.add("fit-only");
      const fitButton = play.querySelector("#autoFit");
      fitButton.textContent = "Khớp cả hai";
      fitButton.setAttribute("aria-label", "Khớp cả hai hình");
      frame.classList.add("revealed");
      handle.hidden = true;
      handle.setAttribute("tabindex", "-1");
      revealed = true;
      answerShape.hidden = false;
      frame.style.zIndex = guess < pair.ratio ? 4 : 2; // Hình nhỏ hơn nằm trên để không bị che.
      scene.classList.add("show-result");
      cameraPx = null;
      moved = null;
      updateScene();
      status.textContent = `Vòng ${round + 1}/${ROUNDS} · Tổng điểm: ${total}`;
      play.querySelector("#ratioReadout").hidden = true;
      const score = play.querySelector("#scorePanel");
      score.hidden = false;
      const details = play.querySelector("#scoreDetails");
      const guessedSize = (geography ? reference.areaKm2 : metres(reference)) * guess;
      const trueSize = geography ? target.areaKm2 : metres(target);
      const showSize = geography ? value => `${format(Math.round(value))} km²` : formatMeters;
      details.innerHTML = `<p>Bạn đoán: ${showSize(guessedSize)}</p><p>Đáp án: ${showSize(trueSize)}</p><p>Lệch ${formatPercent(Math.abs(guessedSize - trueSize) / trueSize * 100)}%</p>`;
      let started;
      function animateScore(now) {
        if (!active || !scene.isConnected) return;
        started ??= now;
        const progress = Math.min(1, (now - started) / 1000);
        score.querySelector("strong").textContent = Math.round(points * progress);
        if (progress < 1) requestAnimationFrame(animateScore);
        else submitButton.disabled = false;
      }
      requestAnimationFrame(animateScore);
      submitButton.onclick = () => {
        round++;
        if (round === ROUNDS) showSummary(); else showRound();
      };
    };
  }

  function showSummary() {
    const record = saveScore(`size-${mode}`, total, GOAL);
    status.textContent = "Hoàn thành 10 vòng";
    play.innerHTML = `<div class="summary"><p class="eyebrow">KẾT QUẢ</p><h2>${total}/1000 điểm</h2><p>Bạn đã đoán ${mode === "countries" ? "diện tích của 10 cặp quốc gia" : "kích thước của 10 cặp vật"}. Mục tiêu: ${GOAL} điểm.</p><p>${recordLine(record, 1000)}</p><button id="sizeAgain" class="primary">Chơi lại</button></div>`;
    play.querySelector("#sizeAgain").onclick = () => { round = 0; total = 0; used = new Set(); showRound(); };
  }

  const load = file => fetch(`./data/${file}.json`).then(response => {
    if (!response.ok) throw new Error("Không tải được dữ liệu.");
    return response.json();
  });
  Promise.all([load("objects"), load("countries")]).then(([objectData, countryData]) => {
    if (!active) return;
    objects = objectData;
    countries = countryData;
    root.querySelectorAll("[data-mode]").forEach(button => button.onclick = () => {
      mode = button.dataset.mode;
      root.querySelectorAll("[data-mode]").forEach(choice => choice.classList.toggle("selected", choice === button));
      round = 0;
      total = 0;
      used = new Set();
      showRound();
    });
    showRound();
  })
    .catch(() => { if (active) status.textContent = "Không tải được dữ liệu. Hãy chạy bằng máy chủ tĩnh."; });
  return () => { active = false; resizeWatcher?.disconnect(); };
}
