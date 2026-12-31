import { readFileSync, writeFileSync } from "node:fs";

const source = new URL("../data/objects.json", import.meta.url);
const objects = JSON.parse(readFileSync(source, "utf8"));
const mdi = {
  "Con bướm": "butterfly",
  "Cục tẩy": "eraser", "Chìa khóa": "key", "Quả trứng gà": "egg",
  "Thẻ ngân hàng": "credit-card", "Điện thoại": "cellphone", "Bút chì": "pencil",
  "Bàn tay người lớn": "hand-front-right", "Quyển sách": "book",
  "Chai nước nhỏ": "bottle-soda-classic", "Quả bóng đá": "soccer",
  "Thước kẻ": "ruler", "Bàn phím máy tính": "keyboard",
  "Cây đàn guitar": "guitar-acoustic", "Bàn học": "table-furniture",
  "Xe đạp": "bicycle", "Người trưởng thành": "human-male",
  "Cửa ra vào": "door", "Giường đôi": "bed", "Ô tô con": "car-side",
  "Xe buýt": "bus-side", "Máy bay chở khách": "airplane",
  "Sân bóng đá": "soccer-field", "Tháp Eiffel": "eiffel-tower",
  "Đèn pin": "flashlight", "Bàn chải đánh răng": "toothbrush",
  "Cái kéo": "content-cut", "Thìa ăn": "silverware-spoon",
  "Đồng hồ đeo tay": "watch", "Máy ảnh": "camera",
  "Quả bóng rổ": "basketball", "Va li": "bag-suitcase",
  "Máy tính xách tay": "laptop", "Tủ lạnh": "fridge",
  "Cây thông": "pine-tree", "Xe máy": "motorbike", "Ô gấp": "umbrella"
};
// Hình tự vẽ, có lỗ rỗng (tô theo evenodd).
const drawn = {
  "Hạt cà phê": "M52 10 C92 13 96 60 69 85 C44 106 7 85 9 49 C12 23 29 9 52 10Z M56 18 C43 37 66 54 41 82 C51 73 55 61 53 52 C50 39 43 33 56 18Z",
  "Đồng xu": "M50 4 A46 46 0 1 0 50 96 A46 46 0 1 0 50 4Z M50 13 A37 37 0 1 1 50 87 A37 37 0 1 1 50 13Z M50 24 A26 26 0 1 0 50 76 A26 26 0 1 0 50 24Z",
  "Viên bi": "M50 5 A45 45 0 1 0 50 95 A45 45 0 1 0 50 5Z M29 38 C41 14 68 14 78 33 C62 20 41 25 29 38Z M23 59 C33 75 57 83 75 69 C59 88 32 83 23 59Z",
  "Nút áo": "M50 4 A46 46 0 1 0 50 96 A46 46 0 1 0 50 4Z M35 30 A6 6 0 1 0 35 42 A6 6 0 1 0 35 30Z M65 30 A6 6 0 1 0 65 42 A6 6 0 1 0 65 30Z M35 58 A6 6 0 1 0 35 70 A6 6 0 1 0 35 58Z M65 58 A6 6 0 1 0 65 70 A6 6 0 1 0 65 58Z",
  "Gối ngủ": "M6 10 Q3 2 12 4 Q50 9 88 4 Q97 2 94 10 Q89 34 94 58 Q97 66 88 64 Q50 59 12 64 Q3 66 6 58 Q11 34 6 10Z M15 13 Q19 34 15 55 Q50 51 85 55 Q81 34 85 13 Q50 17 15 13Z M18 16 Q50 20 82 16 Q78 34 82 52 Q50 48 18 52 Q22 34 18 16Z",
  "Hồ bơi thi đấu": "M0 0 H100 V50 H0Z M4 4 V46 H96 V4Z M8 11 H92 V12.5 H8Z M8 18 H92 V19.5 H8Z M8 24.5 H92 V26 H8Z M8 31 H92 V32.5 H8Z M8 38 H92 V39.5 H8Z",
  "Cốc thủy tinh": "M16 2 H84 L75 92 Q74 98 68 98 H32 Q26 98 25 92Z M23 8 L25.5 34 H74.5 L77 8Z",
  "Cột đèn đường": "M44 98 V93 H47 V14 Q47 4 57 4 H74 V2 H92 Q95 8 92 10 H74 V8 H57 Q51 8 51 14 V93 H54 V98Z"
};

// Hình ghép từ nhiều mảnh chồng lên nhau (tô theo nonzero, cùng chiều vẽ).
const ellipse = (x, y, rx, ry, angle = 0) => {
  const dx = +(rx * Math.cos(angle * Math.PI / 180)).toFixed(2);
  const dy = +(rx * Math.sin(angle * Math.PI / 180)).toFixed(2);
  const arc = `A${rx} ${ry} ${angle} 1 1`;
  return `M${x - dx} ${y - dy} ${arc} ${x + dx} ${y + dy} ${arc} ${x - dx} ${y - dy}Z`;
};
const limb = (points, width) => points.slice(1).map(([x2, y2], i) => {
  const [x1, y1] = points[i];
  const length = Math.hypot(x2 - x1, y2 - y1);
  const nx = (y2 - y1) / length * width / 2;
  const ny = -(x2 - x1) / length * width / 2;
  const at = (x, y) => `${+x.toFixed(2)} ${+y.toFixed(2)}`;
  return `M${at(x1 + nx, y1 + ny)} L${at(x2 + nx, y2 + ny)} L${at(x2 - nx, y2 - ny)} L${at(x1 - nx, y1 - ny)}Z ${ellipse(x2, y2, width / 2, width / 2)}`;
}).join(" ");
const mirrored = (points, width, axis) => [points, points.map(([x, y]) => [x, 2 * axis - y])]
  .map(line => limb(line, width)).join(" ");
const composed = {
  "Hạt gạo": "M2 17 Q12 2 50 2 Q88 2 98 17 Q88 32 50 32 Q12 32 2 17Z",
  "Hạt đậu xanh": `${ellipse(50, 36, 48, 34)} M40 9 V15 H60 V9Z`,
  "Con kiến": [
    ellipse(24, 40, 22, 14), ellipse(47, 40, 5, 4), ellipse(62, 40, 13, 8), ellipse(83, 40, 11, 10),
    mirrored([[67, 38], [76, 20], [90, 10]], 2.6, 40), mirrored([[61, 38], [59, 18], [66, 4]], 2.6, 40),
    mirrored([[55, 38], [42, 20], [26, 8]], 2.6, 40), mirrored([[90, 35], [99, 26], [108, 30]], 2, 40)
  ].join(" "),
  "Con ong mật": [
    ellipse(32, 45, 30, 16), ellipse(70, 45, 15, 15), ellipse(90, 45, 9, 11),
    // Vẽ ngược chiều để tạo sọc rỗng.
    "M18 33 V57 H23 V33Z", "M31 31 V59 H36 V31Z", "M44 32 V58 H49 V32Z",
    ellipse(50, 16, 25, 9, 35), ellipse(50, 74, 25, 9, -35),
    mirrored([[95, 38], [102, 30], [109, 32]], 2, 45)
  ].join(" "),
  "Ghế gỗ": [
    limb([[24, 3], [30, 55], [24, 98]], 7), limb([[72, 57], [78, 98]], 7),
    limb([[28, 56], [76, 56]], 9), limb([[29, 78], [74, 78]], 4)
  ].join(" ")
};

// Số đo của mỗi vật nằm theo chiều cao hay chiều ngang của hình bóng.
const measuredByHeight = {
  "chiều cao": ["Quả trứng gà", "Điện thoại", "Quyển sách", "Chai nước nhỏ", "Người trưởng thành",
    "Cửa ra vào", "Cột đèn đường", "Tháp Eiffel", "Cốc thủy tinh", "Va li", "Ghế gỗ", "Tủ lạnh", "Cây thông"],
  "chiều dài": ["Bàn tay người lớn", "Đèn pin", "Đồng hồ đeo tay"]
};
const widthAxis = {
  "Con bướm": "sải cánh", "Đồng xu": "đường kính", "Viên bi": "đường kính", "Nút áo": "đường kính",
  "Quả bóng đá": "đường kính", "Quả bóng rổ": "đường kính", "Ô gấp": "đường kính"
};
// Biểu tượng MDI vẽ chéo 45°, xoay lại để chiều dài nằm ngang.
const diagonal = new Set(["Cục tẩy", "Bút chì", "Thước kẻ", "Cây đàn guitar",
  "Máy bay chở khách", "Bàn chải đánh răng", "Thìa ăn"]);

for (const item of objects) {
  const icon = mdi[item.name];
  delete item.evenodd;
  delete item.rotate;
  if (icon) {
    const svg = readFileSync(new URL(`../node_modules/@mdi/svg/svg/${icon}.svg`, import.meta.url), "utf8");
    item.iconPath = svg.match(/<path d="([^"]+)"/)[1];
    item.iconSize = 24;
  } else if (drawn[item.name] || composed[item.name]) {
    item.iconPath = drawn[item.name] || composed[item.name];
    item.iconSize = 100;
    if (drawn[item.name]) item.evenodd = true;
  } else throw new Error(`Chưa có hình cho ${item.name}`);
  const heightAxis = Object.keys(measuredByHeight).find(axis => measuredByHeight[axis].includes(item.name));
  item.axis = heightAxis || widthAxis[item.name] || "chiều dài";
  item.measure = heightAxis ? "height" : "width";
  if (diagonal.has(item.name)) item.rotate = 45;
}

writeFileSync(source, `${JSON.stringify(objects, null, 2)}\n`);
console.log(`Đã cập nhật hình bóng cho ${objects.length} vật thể.`);
