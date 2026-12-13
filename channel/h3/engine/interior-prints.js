// Printed material, in canvas pixels. Shared inks tie a call slip to the board
// across the room. No fonts, external assets or clock-dependent drawing.
const navy = "#244359", paper = "#ede8d9", amber = "#d69a42";
const teams = ["#347994", "#b35140", "#388379", amber];

function line(g, color, width, points) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.stroke();
}

function dot(g, color, x, y, r) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 2 * Math.PI);
  g.fill();
}

function header(g, w, h) {
  g.fillStyle = paper;
  g.fillRect(0, 0, w, h);
  g.fillStyle = navy;
  g.fillRect(0, 0, w, 40);
  g.fillStyle = amber;
  g.beginPath();
  g.moveTo(14, 8); g.lineTo(38, 8); g.lineTo(36, 24);
  g.quadraticCurveTo(34, 30, 26, 34); g.quadraticCurveTo(18, 30, 16, 24);
  g.fill();
  line(g, navy, 3, [[20, 17], [26, 22], [32, 17]]);
  g.fillStyle = "#dae3dd";
  g.fillRect(51, 12, w * 0.21, 6);
  g.fillRect(51, 23, w * 0.12, 4);
  for (const [i, c] of teams.entries()) {
    g.fillStyle = c;
    g.fillRect(w - 79 + 17 * i, 14, 12, 12);
  }
}

function dispatchMap(g, R, w, h) {
  header(g, w, h);
  g.save();
  g.beginPath(); g.rect(10, 50, w - 20, h - 60); g.clip();
  g.fillStyle = "#c5c7b9";
  g.fillRect(10, 50, w, h);
  for (let x = -100; x < w; x += 19 + R() * 16) line(g, paper, 3, [[x, 50], [x + 93, h]]);
  for (let y = 50; y < h + 100; y += 17 + R() * 11) line(g, paper, 3, [[0, y], [w, y - 95]]);
  const river = [[-10, 264], [127, 214], [225, 230], [340, 186], [390, 104], [520, 72], [610, 90]];
  line(g, "#83a9b5", 27, river);
  for (const road of [[[136, 40], [180, 165], [184, 270], [243, 410]],
    [[0, 181], [339, 119], [496, 193], [610, 175]], [[350, 400], [300, 236], [435, 46]]]) {
    line(g, "#998e76", 10, road);
    line(g, "#f2dba7", 6, road);
  }
  line(g, navy, 4, [[48, 323], [182, 291], [300, 236], [427, 266], [536, 227]]);
  for (const [i, [x, y]] of [[182, 291], [314, 122], [427, 266], [126, 158], [494, 192]].entries()) {
    dot(g, paper, x, y, 12); dot(g, teams[i % 4], x, y, 9); dot(g, navy, x, y, 3);
  }
  g.restore();
}

function dispatchRoster(g, R, w, h) {
  header(g, w, h);
  for (let row = 0; row < 6; row++) {
    const y = 53 + row * 49;
    g.fillStyle = row % 2 ? "#d6dbd2" : "#f6f2e5";
    g.fillRect(12, y, w - 24, 46);
    g.fillStyle = teams[row % 4];
    g.fillRect(12, y, 10, 46);
    g.fillStyle = navy;
    g.fillRect(35, y + 14, 42 + R() * 28, 5);
    g.fillRect(35, y + 26, 25 + R() * 16, 3);
    for (let col = 0; col < 7; col++) {
      const x = 120 + col * 72;
      g.fillStyle = "#adb6ae";
      g.fillRect(x, y, 2, 46);
      if (R() < 0.35) continue;
      const c = teams[(row + col) % 4];
      dot(g, c, x + 15, y + 22, 6);
      line(g, navy, 3, [[x + 26, y + 26], [x + 36, y + 17], [x + 44, y + 24], [x + 58, y + 19]]);
    }
  }
}

function callSlip(g, R, w, h, tint, variant) {
  header(g, w, h);
  for (let i = 0; i < 7; i++) {
    const y = 54 + i * 28;
    g.strokeStyle = "#989d94";
    g.lineWidth = 2;
    g.strokeRect(12, y, 12, 12);
    line(g, "#a6a99a", 2, [[33, y + 13], [w - 13, y + 13]]);
    if (i > 4) continue;
    line(g, teams[variant], 3, [[12, y + 4], [18, y + 10], [29, y - 5]]);
    const notes = Array.from({ length: 9 + Math.floor(R() * 8) }, (_, j) => [35 + j * 8, y + 8 - R() * 13]);
    line(g, navy, 2, notes);
  }
  if (variant & 1) {
    g.strokeStyle = "rgba(133,77,28,0.24)";
    g.lineWidth = 4;
    g.beginPath(); g.arc(155, 218, 33, 0.2, 5.7); g.stroke();
  }
}

export const INTERIOR_PRINTS = {
  dispatchMap: { size: [600, 400], paint: dispatchMap },
  dispatchRoster: { size: [640, 360], paint: dispatchRoster },
  callSlip: { size: [192, 260], paint: callSlip },
};
