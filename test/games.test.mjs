import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { grade, grayHintLetters } from "../src/games/wordle.js";
import { boxFor, fitScale, LAYOUT, ratioFromCornerDrag, scoreGuess } from "../src/games/size.js";
import { distanceKm, pickPlaces, scoreDistance } from "../src/games/location.js";
import { readScore, readStats, saveScore } from "../src/storage.js";

const file = path => new URL(`../${path}`, import.meta.url);
const json = path => JSON.parse(readFileSync(file(path), "utf8"));
const words = path => readFileSync(file(path), "utf8").trim().split("\n");

test("Ô Chữ: chấm đúng khi có chữ lặp", () => {
  assert.deepEqual(grade("ALLOY", "LOYAL"), ["present", "present", "present", "present", "present"]);
  assert.deepEqual(grade("EERIE", "ELDER"), ["correct", "present", "present", "absent", "absent"]);
  assert.ok(grayHintLetters("APPLE", []).every(letter => !"APPLE".includes(letter)));
});

test("Danh sách từ hợp lệ, không trùng", () => {
  const all = [...words("data/answers.txt"), ...words("data/allowed.txt")];
  assert.ok(all.every(word => /^[a-z]{5}$/.test(word)));
  assert.equal(new Set(all).size, all.length);
});

test("Tỉ Lệ: điểm theo log", () => {
  assert.equal(scoreGuess(5, 5), 100);
  assert.equal(scoreGuess(50, 5), 50);
  assert.equal(scoreGuess(0.05, 5), 0);
});

test("Tỉ Lệ: số đo nằm đúng chiều và hai hình vừa cảnh", () => {
  assert.deepEqual(boxFor("width", 2, 4), { width: 2, height: 0.5 });
  assert.deepEqual(boxFor("height", 2, 0.5), { width: 1, height: 2 });
  const a = boxFor("width", 12, 3), b = boxFor("height", 330, 0.4);
  const scale = fitScale(700, 360, a, [b]);
  assert.ok((a.width + b.width) * scale <= 700 - LAYOUT.left - LAYOUT.gap - LAYOUT.right + 1e-9);
  assert.ok(b.height * scale <= 360 - LAYOUT.top - LAYOUT.ground + 1e-9);
});

test("Tỉ Lệ: kéo góc", () => {
  assert.equal(ratioFromCornerDrag(1, 100, 50, 100, -50), 2);
  assert.equal(ratioFromCornerDrag(1, 100, 50, 100, -50, 2), 4);
  assert.equal(ratioFromCornerDrag(1, 100, 50, -999, 999), 0.001);
});

test("Vị trí: Haversine và điểm", () => {
  const km = distanceKm({ lat: 21.0278, lon: 105.8342 }, { lat: 10.7769, lon: 106.7009 });
  assert.ok(Math.abs(km - 1144) < 10, `${km}`);
  assert.ok(distanceKm({ lat: 0, lon: 179.5 }, { lat: 0, lon: -179.5 }) < 112);
  assert.deepEqual([0, 5000, 10000, 20000].map(scoreDistance), [1000, 500, 0, 0]);
  assert.equal(new Set(pickPlaces(json("data/places.json"), 5)).size, 5);
});

test("Dữ liệu vật thể và địa điểm đầy đủ", () => {
  for (const item of json("data/objects.json")) {
    assert.ok(existsSync(file(item.image)) && item.iconPath && item.axis, item.name);
    assert.ok(["width", "height"].includes(item.measure), item.name);
  }
  const places = json("data/places.json");
  assert.ok(places.length >= 30);
  for (const place of places) {
    assert.ok(existsSync(file(place.image)) && place.license && place.artist && place.imageSource, place.name);
    assert.ok(Math.abs(place.lat) <= 90 && Math.abs(place.lon) <= 180, place.name);
  }
});

test("Lưu điểm: dữ liệu hỏng không làm sập, kỷ lục và chuỗi đúng", () => {
  const data = { wordleStats: "{hỏng" };
  globalThis.localStorage = { getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
  assert.deepEqual(readStats("wordleStats", ["wins"]), { wins: 0 });
  assert.equal(saveScore("x", 700, 600).isRecord, true);
  assert.equal(saveScore("x", 500, 600).isRecord, false);
  assert.deepEqual(readScore("x"), { best: 700, played: 2, streak: 0 });
});
