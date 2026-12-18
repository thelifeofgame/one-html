// This function is also embedded verbatim in the downloadable card.
// All scenery uses a 600-unit vertical axis. The skyline extends to fit the viewport.
export function paintLandscape(canvas, theme, miniature = false) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;

  const scale = Math.min(devicePixelRatio, 2, 3000 / width);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const c = canvas.getContext("2d");
  const W = 600 * width / height;
  c.scale(canvas.width / W, canvas.height / 600);
  const tau = Math.PI * 2;
  const winter = theme === "xmas";
  const spring = theme === "spring";
  const compact = W < 950;
  // Repeatable placement keeps the same little details when a card is reopened.
  let seed = 250126;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function gradient(g, colors) {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }

  function vertical(top, bottom, ...colors) {
    return gradient(c.createLinearGradient(0, top, 0, bottom), colors);
  }

  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  function oval(x, y, rx, ry, color) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, tau);
    c.fillStyle = color;
    c.fill();
  }

  function stroke(color, thickness) {
    c.strokeStyle = color;
    c.lineWidth = thickness;
    c.stroke();
  }

  function path(color, points, thickness = 0) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    if (thickness) stroke(color, thickness);
    else {
      c.fillStyle = color;
      c.fill();
    }
  }

  // Reuse a small procedural light for thousands of bulbs and lit windows.
  const lights = new Map();
  function glow(x, y, radius, color, intensity = 1) {
    const edge = radius > 25 ? 128 : 32;
    const key = color + edge;
    if (!lights.has(key)) {
      const light = document.createElement("canvas");
      light.width = light.height = edge;
      const g = light.getContext("2d");
      const r = edge / 2;
      g.fillStyle = gradient(g.createRadialGradient(r, r, 0, r, r, r),
        [color, color + "40", color + "00"]);
      g.fillRect(0, 0, edge, edge);
      lights.set(key, light);
    }
    const alpha = c.globalAlpha;
    c.globalAlpha *= intensity;
    c.drawImage(lights.get(key), x - radius, y - radius, radius * 2, radius * 2);
    c.globalAlpha = alpha;
  }

  function lamp(x, y, size = 1.5, color = "#ff9c36") {
    glow(x, y, size * 6, color, .65);
    oval(x, y, size, size, "#fff5bc");
  }

  function star(x, y, r) {
    glow(x, y, r * 3.4, "#ffad31", .9);
    for (let i = 0; i < 8; i++) {
      const a = i * tau / 8;
      const dx = Math.cos(a), dy = Math.sin(a);
      const length = i % 2 ? r * .52 : r;
      path("#ffda7a", [x - dy * r * .17, y + dx * r * .17, x + dx * length,
        y + dy * length, x + dy * r * .17, y - dx * r * .17]);
    }
    glow(x, y, r * .6, "#ffffff");
  }

  function local(x, y, size, draw) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    draw();
    c.restore();
  }

  // Ridge contours are subdivided at successively smaller scales.
  function ridge(y, depth, base, light, snow) {
    const points = [0, y];
    function subdivide(x1, y1, x2, y2, d) {
      if (x2 - x1 < 5) {
        points.push(x2, y2);
        return;
      }
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2 + (random() - .5) * d;
      subdivide(x1, y1, mx, my, d * .56);
      subdivide(mx, my, x2, y2, d * .56);
    }
    for (let x = 0; x < W; x += 160) {
      subdivide(x, points.at(-1), x + 160, y + random() * depth * .4, depth);
    }
    path(vertical(y - depth * .35, y + 80, base, light), [...points, W, 620, 0, 620]);
    if (snow) {
      for (let j = 2; j < points.length; j += 2) {
        const x = points[j], top = points[j + 1];
        const len = 4 + random() ** 2 * 39;
        const tilt = Math.sin(x * .048) * .45 + .18;
        path(top < points[j - 1] ? "#c6e9ff77" : "#73acfe53",
          [x - 3, points[j - 1], x, top, x + len * tilt, top + len, x - 2, top + 5]);
      }
    }
    path(snow ? "#cbebffb0" : "#ff947247", points, 1);
  }

  function sky() {
    const tones = winter
      ? ["#020b25", "#051938", "#144f83", "#629fc7", "#ffd3a3"]
      : spring
        ? ["#1d040d", "#31091f", "#701323", "#d4402a", "#ffb659"]
        : ["#080420", "#140f42", "#44258c", "#ab489f", "#ffad88"];
    rect(0, 0, W, 600, vertical(60, 500, ...tones));

    if (winter && !miniature) {
      // Low-frequency light can be interpolated from a much smaller field.
      const haze = document.createElement("canvas");
      haze.width = 384;
      haze.height = 128;
      const brush = haze.getContext("2d");
      const curtain = brush.createImageData(haze.width, haze.height);
      for (let x = 0; x < haze.width; x++) {
        const u = x / haze.width;
        const edge = 81 + Math.sin(u * 9 - 1) * 14 + Math.sin(u * 18) * 9;
        const power = .22 + .14 * Math.cos(u * 22) + random() * .09;
        for (let y = 0; y < haze.height; y++) {
          const distance = y - edge;
          const w = distance > 0 ? 13 : 46;
          const index = (y * haze.width + x) * 4;
          curtain.data[index] = 49;
          curtain.data[index + 1] = 247;
          curtain.data[index + 2] = 218;
          curtain.data[index + 3] = 255 * power * Math.exp(-((distance / w) ** 2));
        }
      }
      brush.putImageData(curtain, 0, 0);
      c.drawImage(haze, 0, 96, W, 354);
    }
    for (let i = 0; i < W * .9; i++) {
      const x = random() * W, y = random() * 435;
      const r = random() ** 4;
      rect(x, y, .5 + r, .5 + r, i % 4 ? "#d8e5ff7a" : "#fff2bf96");
      if (r > .987) star(x, y, 2 + random() * 3);
    }
  }

  // Snow-loaded boughs in overlapping tiers. The same tree doubles as a thumbnail.
  function fir(x, base, height, decorated = false) {
    local(x, base - height, height / 300, () => {
      rect(-6, 260, 12, 40, "#19182b");
      const layers = decorated ? 18 : 9;
      for (let i = 0; i < layers; i++) {
        const t = i / (layers - 1);
        const y = 6 + t * 236, b = (12 + 84 * t) * (.9 + .15 * random());
        const branches = decorated ? 32 : 10;
        path("#05192b", [0, y - 21, b, y + 31, 0, y + 50, -b, y + 31]);
        for (let j = 0; j < branches; j++) {
          const u = (j % 2 ? 1 : -1) * (1 - Math.floor(j / 2) * 2 / branches);
          const tx = u * b, ty = y + 30 + (1 - u * u) * 13 + random() * 10;
          const color = j % 3 ? "#123849" : "#235265";
          path(color, [tx * .5, y - 10, tx + 7, ty - 11, tx + 10, ty,
            tx + 1, ty - 6, tx - 5, ty + 1, tx - 6, ty - 11]);
          if (random() < .59) {
            path(j % 2 ? "#73a1c6" : "#4678a2", [tx * .56, y - 5,
              tx + 9, ty - 9, tx, ty - 13, tx - 7, ty - 9]);
            path("#bedbfa", [tx * .63, y, tx + 6, ty - 12, tx - 3, ty - 15]);
          }
        }
      }
      if (!decorated) return;
      for (let i = 0; i < 7; i++) {
        const half = 11 + 12 * i;
        const rope = [];
        for (let j = 0; j <= half * 2; j += 4) {
          const u = j / half - 1;
          rope.push(half * u, 22 + i * 34 + (8 + i * 2) * (1 - u * u) + 6 * u);
        }
        path("#ffae4099", rope, 1.3);
        for (let j = 0; j < rope.length; j += 2) lamp(rope[j], rope[j + 1], 1.1 + random() * 1.1);
      }
      for (let i = 0; i < 205; i++) {
        const y = 15 + 260 * Math.sqrt(random());
        const x = (random() - .5) * y * .62;
        if (i % 5) lamp(x, y, .5 + random());
        else {
          oval(x, y, 3, 3.5, i % 2 ? "#cf2434" : "#ffb639");
          oval(x - 1, y - 1, .95, .9, "#fff6e1");
        }
      }
      star(0, -6, 22);
    });
  }

  function pane(x, y, width, height) {
    glow(x, y, width * 2.4, "#ff811c", .54);
    rect(x - width / 2, y - height / 2, width, height,
      vertical(y - height / 2, y + height / 2, "#ff8a26", "#fff6b9"));
    rect(x - .55, y - height / 2, 1.1, height, "#7f3925");
    rect(x - width / 2, y - 1, width, 1, "#7f3925");
  }

  function chalet(x, y, size) {
    local(x, y, size, () => {
      rect(-33, -39, 66, 39, "#372535");
      rect(-33, -34, 45, 34, "#794133");
      for (let j = -28; j < 0; j += 4) rect(-33, j, 65, 1, "#2d172675");
      rect(20, -64, 7, 26, "#423245");
      rect(18, -65, 11, 3, "#cde5ff");
      for (let i = 0; i < 18; i++) {
        oval(24 + Math.sin(i * .38) * 4 - i, -71 - i * 3, 2 + i * .45, 5, "#e5f1ff12");
      }
      path("#422337", [-40, -33, -11, -72, 40, -33]);
      path("#0e203a", [-12, -74, 17, -74, 43, -32, 12, -32]);
      path("#829dc9", [-10, -74, 18, -74, 44, -36, 14, -36]);
      path("#d8edff", [-40, -34, -11, -74, 15, -34, 42, -34], 5);
      path("#9abddc", [-40, -30, -11, -70, 15, -30, 42, -30], 2);
      path("#133157", [-33, -36, -11, -64, 12, -36], 1.5);
      for (let k = 0; k < 5; k++) rect(16 + k * 6, -32, 2, 4 + k % 3 * 2, "#a7d4ff");
      oval(-1, -1, 39, 3, "#b7dfff");
      pane(-11, -48, 9, 12);
      for (let k = 0; k < 3; k++) pane(-23 + k * 23, -19, 10, 15);
      for (let k = 0; k < 8; k++) lamp(-31 + k * 9, -30, 1.25);
    });
  }

  function clocktower(x, y, size) {
    local(x, y, size, () => {
      rect(-16, -93, 32, 93, "#495173");
      rect(-16, -93, 21, 93, "#937265");
      rect(-19, -92, 38, 4, "#d2ebff");
      rect(-18, -53, 36, 4, "#191f35");
      path("#172746", [-22, -94, 0, -165, 22, -94]);
      path("#6686ad", [-22, -94, 0, -165, 2, -94]);
      path("#e3f6ff", [-22, -94, 0, -165, 22, -94], 1.8);
      rect(-.8, -180, 1.6, 18, "#ffc25e");
      lamp(0, -180, 2);
      lamp(-4, -72, 9);
      path("#6e2f17", [-4, -79, -4, -72, 0, -70], 1.5);
      pane(-5, -30, 9, 23);
      pane(10, -30, 5, 23);
    });
  }

  // Mirror the painted bank, then displace individual scanlines like ripples.
  function water(y, color) {
    const buffer = document.createElement("canvas");
    buffer.width = canvas.width;
    buffer.height = Math.round(canvas.height * (600 - y) / 600);
    const mirror = buffer.getContext("2d");
    mirror.translate(0, buffer.height);
    mirror.scale(1, -1);
    const edge = canvas.height - buffer.height;
    mirror.drawImage(canvas, 0, edge - buffer.height, buffer.width, buffer.height, 0, 0, buffer.width, buffer.height);
    for (let row = 0; row < buffer.height; row++) {
      const shift = (random() - .5) * (6 + 32 * row / buffer.height);
      c.drawImage(buffer, 0, row, buffer.width, 1, shift - 20,
        y + row * 600 / canvas.height, W + 40, 600 / canvas.height + .25);
    }
    rect(0, y, W, 600 - y, vertical(y, 600, color + "40", color + "cc"));
    for (let i = 0; i < W * .8; i++) {
      rect(random() * W, y + random() * (600 - y), 1 + random() * 14,
        .4 + random(), i % 2 ? "#ffffff2c" : "#ffbc572d");
    }
  }

  function village() {
    ridge(356, 88, "#2d4b82", "#82b2e1", true);
    ridge(396, 56, "#153565", "#497bb1", true);
    for (let layer = 0; layer < 2; layer++) {
      for (let x = 0; x < W; x += 5) {
        const y = 457 + layer * 32 - Math.sin(x * .016 + layer) * 14;
        const h = 8 + random() * 38;
        path(layer ? "#0b2245" : "#1d4070", [x - h * .23, 505, x, y - h, x + h * .25, 505]);
      }
    }
    for (let x = 0; x < W; x += 13) lamp(x, 455 + random() * 20, random() * 2);
    rect(0, 485, W, 20, "#83a6d0");
    for (let x = 0; x < W; x += 38) chalet(x, 483 + random() * 11, .38 + random() * .33);
    const town = W * (compact ? .66 : .42);
    clocktower(town, 490, compact ? .78 : .87);
    chalet(town + 37, 494, .84);
    chalet(town - 42, 496, .75);
    // Only a narrow stream is visible here. Paint streaks of reflected
    // window light directly instead of reading back the entire village.
    rect(0, 499, W, 102, vertical(499, 600, "#162441", "#5483ad", "#1e3c72"));
    for (let i = 0; i < 1050; i++) {
      const y = random() * 100;
      const x = W * .53 + (random() - .5) * Math.min(W * .4, 300);
      const shine = Math.sin(x * .08 + Math.sin(y * .71) * .7);
      const gold = shine > .74 && random() > y / 130;
      rect(x, 500 + y, 1 + random() * (4 + y / 6), .45 + random(),
        gold ? "#ffc673bb" : i % 2 ? "#bde8ff5e" : "#0e2d6899");
    }
    for (const right of [false, true]) {
      c.save();
      if (right) {
        c.translate(W, 0);
        c.scale(-1, 1);
      }
      const reach = W * (right ? .435 : .544);
      c.beginPath();
      c.moveTo(0, 475);
      c.lineTo(reach * .91, 492);
      if (right) {
        c.bezierCurveTo(reach * 1.19, 512, reach * .65, 544, reach * .91, 563);
        c.quadraticCurveTo(reach * 1.04, 574, reach * .99, 607);
      } else {
        c.bezierCurveTo(reach * 1.17, 515, reach * .73, 526, reach * .86, 549);
        c.quadraticCurveTo(reach * .965, 570, reach * .59, 607);
      }
      c.lineTo(0, 602);
      c.fillStyle = vertical(478, 616, "#96bde9", "#4571a6", "#c5e5ff");
      c.fill();
      stroke("#2f5381", 5);
      stroke("#d3e7ff", 2.5);
      c.save();
      c.clip();
      for (let j = 0; j < 20; j++) {
        const x = random() * reach, y = 500 + random() * 113;
        oval(x, y, 35 + random() * 84, 5 + random() * 9,
          vertical(y - 9, y + 7, "#b1d4ff80", "#5383b400"));
      }
      c.restore();
      for (let x = 5; x < reach * .76; x += 77) {
        const size = (1.52 - x / reach) * (.68 + random() * .42);
        chalet(x, 529 - 28 * x / reach, size);
        fir(x + 34, 527, 35 + random() * 80);
        glow(x - 8, 531 - 28 * x / reach, 40, "#ffd483", .35);
      }
      // Split rail fence receding towards the stream.
      const fence = reach * (right ? .768 : .81);
      for (let k = 0; k < 2; k++) {
        const y = 559 - k * 10;
        path("#263258", [0, y, fence, y - 33 + k * 6], 5 - k);
        path("#ddedff", [0, y - 2, fence, y - 35 + k * 6], 2.5);
      }
      for (let i = 0; i <= 16; i++) {
        const u = 1 - (1 - i / 16) ** 1.6;
        const x = u * fence, y = 541 - u * 21;
        rect(x - 3, y, 7 - u * 4, 28 - u * 15, "#233251");
        oval(x, y, 5 - u * 2, 2, "#e0f4ff");
      }
      const post = reach * .63;
      rect(post - 2.5, 475, 5, 74, "#141c36");
      path("#14243e", [post - 12, 472, post, 458, post + 12, 472]);
      rect(post - 8, 472, 16, 20, "#132442");
      rect(post - 6, 473, 12, 15, "#fff6a9");
      glow(post, 480, 50, "#ff9128", .8);
      glow(post, 480, 16, "#fff6bf");
      glow(post, 550, 43, "#ffb133", .51);
      fir(0, 580, 221);
      c.restore();
    }
    const treeX = W * .148;
    const treeH = Math.min(311, W * .36);
    oval(treeX, 581, treeH * .37, 11, "#25396055");
    fir(treeX, 588, treeH, true);
    for (let i = 0; i < 700; i++) {
      rect(random() * W, 332 + random() * 268, random() * 2, 1.6, "#e1f5ff99");
    }
  }

  function tower(x, y, width, height, near) {
    const color = near ? "#130e32" : "#39225d";
    const top = y - height;
    rect(x, top, width, height, vertical(top, y, "#694090", color, "#20154c"));
    rect(x, top, width * .24, height, color);
    rect(x, top, width, 1.4, "#ffad92");
    if (random() > .6) {
      rect(x + width * .35, top - 10, width * .5, 10, color);
      rect(x + width * .5, top - 25, 1, 25, color);
      lamp(x + width * .5, top - 25, 1.3, "#ff3064");
    }
    const accent = random() > .5 ? "#f280cc" : "#7dd9ff";
    if (near) rect(x + width * .26, top, 1.4, height, accent);
    const gap = near ? 6 : 5;
    for (let j = 5; j < height - 3; j += gap) {
      for (let i = 2; i < width - 3; i += gap) {
        const pick = random();
        if (pick > .57) rect(x + i, top + j, gap * .56, gap * .42, pick > .84 ? "#ffe19e" : accent);
      }
    }
  }

  function beacon(x, base, size) {
    local(x, base, size, () => {
      glow(0, -250, 94, "#ff8e91", .32);
      rect(-1, -303, 2, 85, "#ffe5a2");
      lamp(0, -304, 2);
      for (let i = 0; i < 5; i++) {
        const b = 9 + i * 8, y = -249 + i * 35;
        path("#321745", [-b, 0, -b, y, 0, y - 27, b, y, b, 0]);
        path("#ffb764", [-b, 0, -b, y, 0, y - 27, b, y, b, 0], 2);
        for (let j = -b + 4; j < b; j += 5) {
          rect(j, y - 20 + 22 * Math.abs(j / b), 2.2, 30, "#fff1be");
          rect(j, y + 14, 2, -y - 14, "#e16e78");
          for (let row = y + 20; row < 0; row += 9) {
            if (random() > .48) rect(j, row, 2.2, 5, "#ffe180");
          }
        }
      }
      for (let i = 1; i < 6; i++) glow(0, -280 + i * 34, 55, "#ff911c", .33);
    });
  }

  function wheel(x, y, radius) {
    local(x, y, radius / 60, () => {
      glow(0, 0, 120, "#f878be", .3);
      for (let i = 0; i < 40; i++) {
        c.rotate(tau / 40);
        path("#ffc1acb0", [0, 0, 55, 0, 60, 0, 59.3, 9.4], 1);
        path("#ffcf93", [55, 0, 54.3, 8.6], 1);
        lamp(60, 0, 1.7);
      }
      path("#ffb679", [-30, 72, 0, 0, 30, 72], 4);
      lamp(0, 0, 5);
    });
  }

  function city() {
    for (let layer = 0; layer < 3; layer++) {
      c.globalAlpha = [.45, .76, 1][layer];
      for (let x = -3; x < W;) {
        const b = 12 + random() * 15 + 10 * layer;
        const h = 28 + (1 - layer * .24) * (55 + random() * 95);
        tower(x, 485, b, h, layer === 2);
        x += b + random() * 7;
      }
    }
    beacon(W * .15, 483, Math.min(1, W / 780));
    wheel(W * (compact ? .5 : .39), 415, 65);
    const span = W * .37;
    for (let i = 1; i <= 12; i++) {
      const x = W * (.56 - .008 * i);
      const y = 305 + 11 * i;
      rect(x, y, 1, 439 - y, "#ffb689a0");
      lamp(x, y, 1.7);
    }
    for (let k = 0; k < 2; k++) {
      const x = W * .56 + span * k;
      rect(x - 6, 288, 12, 198, "#211134");
      for (const side of [-6, 5]) rect(x + side, 288, 1.6, 190, "#ffce80");
      lamp(x, 288, 3);
      for (let i = 0; i <= 56; i++) {
        const u = i / 56;
        const y = 305 + u * (1 - u) * 388;
        rect(x + u * span, y, 1, 439 - y, "#ffb689a0");
        lamp(x + u * span, y, 1.7);
      }
    }
    rect(W * .46, 438, W, 9, "#130d32");
    rect(W * .46, 438, W, 2.3, "#ffd399");
    rect(0, 476, W, 16, "#1d0d36");
    rect(0, 484, W, 1, "#ffba67");
    for (let x = 0; x < W; x += 5) lamp(x, 474 + random() * 7, random() * 2);
    water(490, "#170e3a");
    for (let i = 0; i < 600; i++) {
      const x = W * .15 + (random() - .5) * 109;
      rect(x, 490 + random() * 110, random() * 12, 1.3, "#ffbe695e");
    }
  }

  function lantern(x, y, r) {
    local(x, y, r / 50, () => {
      glow(0, 0, 124, "#ff3e06", .46);
      rect(-1, -80, 2, 40, "#f8a038");
      const silk = c.createRadialGradient(-4, 16, 2, 0, 0, 50);
      oval(0, 0, 50, 42, gradient(silk, ["#ffdb69", "#ff7620", "#fa2913", "#81051d"]));
      for (const a of [13, 29, 41, 49]) {
        c.beginPath();
        c.ellipse(0, 0, a, 42, 0, 0, tau);
        stroke("#ffbe626e", 1.25);
      }
      for (const edge of [-44, 37]) {
        rect(-18, edge, 36, 8, "#6d1731");
        rect(-18, edge + 1, 36, 2, "#ffc457");
        rect(-17, edge + 6, 34, 1.3, "#fff1a6");
      }
      rect(-1, 45, 2, 24, "#ffda68");
      lamp(0, 56, 3);
      for (let i = -6; i <= 6; i++) {
        path(i % 3 ? "#f44912" : "#ffb43d", [i * .5, 66, i, 102 + 6 * random()], 1.3);
      }
    });
  }

  function pavilion(x, base, size, levels) {
    local(x, base, size, () => {
      for (let i = 0; i < levels; i++) {
        const b = 59 - 6 * i, y = -i * 35;
        rect(-b * .68, y - 32, b * 1.36, 33, "#491127");
        rect(-b * .67, y - 25, b * 1.34, 20, vertical(y - 25, y, "#ff6314", "#ffef91", "#ed5718"));
        for (let j = -6; j <= 6; j++) rect(j * b / 10 - 2, y - 25, 4, 25, "#8f2220");
        rect(-b * .83, y - 5, b * 1.66, 5, "#4b0d21");
        for (let j = -8; j <= 8; j++) rect(j * b / 10, y - 11, 2, 8, "#59102b");
        rect(-b * .83, y - 11, b * 1.66, 1, "#ffb94b");
        const crown = y - (i === levels - 1 ? 61 : 48);
        c.beginPath();
        c.moveTo(-b, y - 44);
        c.quadraticCurveTo(-b * .58, y - 31, 0, crown);
        c.quadraticCurveTo(b * .58, y - 31, b, y - 44);
        c.quadraticCurveTo(b * .9, y - 28, 0, y - 28);
        c.quadraticCurveTo(-b * .9, y - 28, -b, y - 44);
        c.fillStyle = "#240e25";
        c.fill();
        stroke("#ffae44", 1.5);
        for (let j = -7; j <= 7; j++) lamp(j * b / 8, y - 28 - j * j * .12, .9);
        for (const side of [-1, 1]) {
          const edge = side * b * .86;
          glow(edge, y - 26, 12, "#ff1d04");
          oval(edge, y - 26, 3, 4, "#ff961e");
        }
      }
      const tip = -levels * 35 - 24;
      rect(-1, tip - 31, 2, 30, "#f8b447");
      lamp(0, tip - 16, 3);
    });
  }

  function blossoms(x, y, angle, length, depth) {
    const tx = x + length * Math.cos(angle), ty = y + length * Math.sin(angle);
    path("#28091b", [x, y, tx, ty], depth * depth * .6);
    if (depth > 1) {
      blossoms(tx, ty, angle - .36, length * .79, depth - 1);
      blossoms(tx, ty, angle + .65, length * .68, depth - 1);
    }
    if (depth > 3) return;
    for (let j = 0; j < 4; j++) {
      const u = random(), r = 1.6 + 3.8 * random();
      const px = x + (tx - x) * u, py = y + (ty - y) * u + (random() - .5) * 24;
      for (let i = 0; i < 5; i++) {
        const a = i * tau / 5;
        oval(px + Math.sin(a) * r, py + Math.cos(a) * r, r, r, i % 2 ? "#bf0d33" : "#ed3044");
      }
      oval(px, py, 1.6, 1.6, "#ffbc63");
    }
  }

  function riverTown() {
    ridge(340, 85, "#811939", "#fb6841");
    ridge(385, 71, "#531133", "#d03c2c");
    for (let x = 0; x < W; x += 35) pavilion(x, 460, .35 + random() * .25, 1 + Math.floor(random() * 2));
    const bridge = W * .475;
    for (let x = -10; x < W; x += 70) {
      if (Math.abs(x - bridge) > 95) pavilion(x, 488, .67 + random() * .42, random() > .7 ? 2 : 1);
    }
    pavilion(W * (compact ? .78 : .245), 485, .9, 5);
    c.beginPath();
    c.moveTo(bridge - 129, 482);
    c.quadraticCurveTo(bridge, 379, bridge + 129, 482);
    c.lineTo(bridge + 129, 495);
    c.lineTo(bridge + 54, 495);
    c.bezierCurveTo(bridge + 49, 432, bridge - 49, 432, bridge - 54, 495);
    c.lineTo(bridge - 129, 495);
    c.fillStyle = "#32102a";
    c.fill();
    stroke("#ffbe71", 3);
    for (let j = -12; j <= 12; j++) {
      const x = bridge + j * 10.6, y = 431 + j * j * .35;
      rect(x - 1.5, y - 11, 3, 12, "#601620");
      lamp(x, y - 11, 2);
    }
    water(491, "#360b2a");
    const s = Math.min(1, W / 1150);
    local(0, 222, s, () => {
      blossoms(-50, 54, -.27, 97, 5);
      path("#2a0e19", [0, 47, 59, 31, 150, 36], 6);
      lantern(59, 122, 57);
      lantern(150, 92, 35);
    });
    blossoms(-34, 586, -.61, compact ? 48 : 78, 5);
    blossoms(W + 45, 585, -2.35, compact ? 54 : 93, 5);
  }

  sky();
  if (miniature) {
    if (winter) fir(W / 2, 571, 455, true);
    else if (spring) {
      lantern(W * .44, 244, 160);
      lantern(W * .8, 140, 66);
    } else {
      for (let i = 0; i < 56; i++) {
        const a = i / 56 * tau;
        const r = 85 + random() * 138;
        const x = W / 2 + Math.cos(a) * r, y = 246 + Math.sin(a) * r;
        path("#ffd999", [W / 2, 246, x, y], 2);
        lamp(x, y, 5);
      }
      beacon(W * .43, 550, 1.16);
    }
  } else if (winter) village();
  else if (spring) riverTown();
  else city();
}
