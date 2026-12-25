import { birds, bush, clouds, greens, hills, house, mist, palm, person, pine, ripples, sky, someone, sun, tree, volcano, type Stage } from "../drawing/landscape.ts";
import { at, circle, clipped, curveThrough, darker, ellipse, glow, lighter, mix, part, path, polygon, rect, repeat, stroke, vertical } from "../drawing/svg.ts";

/** Sky, sun, clouds and one or two volcanoes: the back of most landscapes. */
const horizon = (s: Stage, y: number): string => {
  const { w, h, random, mood } = s;
  const left = random.chance(0.5);
  const sunX = w * (left ? random.between(0.62, 0.85) : random.between(0.15, 0.38));
  const peak = w * (left ? random.between(0.24, 0.4) : random.between(0.6, 0.76));
  return sky(s) + sun(s, sunX, h * random.between(0.16, 0.26), 46) + clouds(s, 3)
    + volcano(Math.round(peak + (left ? 1 : -1) * w * 0.36), Math.round(y + 20), Math.round(w * 0.34), Math.round(h * 0.2), mix(mood.far, mood.sky[1], 0.35))
    + volcano(Math.round(peak), Math.round(y + 30), Math.round(w * 0.46), Math.round(h * random.between(0.32, 0.38)), mood.far);
};

export const riceTerraces = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const start = h * 0.47;
  const count = 8;
  const phase = random.between(0, 6);
  const terrace = (i: number): string => {
    const y = start + (h - start) * ((i + 0.35) / count) ** 1.35;
    const wave = (12 + i * 7) * (h / 900);
    const points = Array.from({ length: 6 }, (_, k) => [(k / 5) * w, y + Math.sin(phase + k * 1.25 + i * 0.55) * wave] as const);
    const line = `M0 ${Math.round(points[0][1])}${curveThrough(points)}`;
    const fill = greens(mood, i, count);
    return path(`${line}L${w} ${h}L0 ${h}Z`, fill) + stroke(line, lighter(fill, 0.38), 3 + i * 0.9)
      + at(0, 9 + i * 3, stroke(line, darker(fill, 0.3), 2 + i * 0.6, 'opacity=".5"'))
      + (i > 2 ? at(0, 24 + i * 8, stroke(line, lighter(fill, 0.25), 5 + i, `stroke-dasharray="2 ${16 + i * 3}" opacity=".8"`)) : "");
  };
  const hut = w * random.between(0.6, 0.8);
  const hutBase = start + (h - start) * 0.33;
  return horizon(s, start) + hills(s, start + 4, h * 0.07, mood.mid, 5) + repeat(5, terrace)
    + palm(Math.round(hut + 86), Math.round(hutBase), 190 * (h / 900) + 40, 26, mood.deep) + palm(Math.round(hut + 130), Math.round(hutBase + 8), 140 * (h / 900) + 40, 20, mood.deep)
    + at(hut, hutBase + 6, rect(-40, -44, 8, 44, "#6b4c3b") + rect(32, -44, 8, 44, "#6b4c3b") + rect(-46, -30, 92, 9, "#8d6748") + polygon([[-66, -42], [0, -96], [66, -42]], "#b98a55") + polygon([[0, -96], [66, -42], [16, -42]], "#94693f"), h / 900)
    + repeat(3, (i) => terrace(i + 5))
    + (h > 600 ? person(Math.round(w * random.between(0.2, 0.36)), Math.round(h * 0.82), 0.62, { ...someone(random), pants: "#5c4d3c" }) : "");
};

export const beach = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const sea = h * 0.44;
  const shore = h * 0.72;
  const right = random.chance(0.5);
  const sunX = w * (right ? 0.32 : 0.68);
  const edge = (dy: number) => `M0 ${Math.round(shore + dy)}${curveThrough([[0, shore + dy], [w * 0.3, shore - h * 0.05 + dy], [w * 0.62, shore + h * 0.05 + dy], [w, shore - h * 0.04 + dy]])}`;
  const land = (d: string, fill: string) => path(`${d}L${w} ${h}L0 ${h}Z`, fill);
  const boat = at(w * (right ? 0.26 : 0.72), sea + h * 0.09, path("M-74 -8Q0 26 76 -14L58 18Q0 34 -54 18Z", "#d1495b") + stroke("M-88 26L92 22M-50 6L-60 26M46 4L56 24", "#f6e7cb", 4) + stroke("M0 6L0 -104", "#6b4c3b", 5) + path("M5 -102Q74 -54 62 -12L5 -12Z", "#fff7e6") + path("M-5 -92Q-46 -48 -42 -12L-5 -12Z", "#f2a541"), h / 900);
  const umbrella = at(w * (right ? 0.34 : 0.6), h * 0.9, ellipse(20, 6, 130, 14, darker(mood.sand, 0.3), 'opacity=".35"') + stroke("M0 0L-22 -210", "#f6efe2", 8)
    + at(-22, -206, path("M-130 30A132 104 0 0 1 130 30Z", "#e4572e") + path("M-78 30A80 104 0 0 1 -26 -74L0 -74A110 110 0 0 0 -26 30ZM26 30A110 110 0 0 0 0 -74L26 -74A80 104 0 0 1 78 30Z", "#fff3dc"), 1, -6)
    + polygon([[40, -4], [150, -12], [176, 6], [56, 14]], "#2f8f9d") + polygon([[62, -3], [82, -5], [100, 11], [80, 12]], "#fff3dc"), h / 1000);
  const trees = palm(Math.round(w * (right ? 0.94 : 0.06)), Math.round(h * 0.96), h * 0.62, (right ? -1 : 1) * w * 0.13, mood.deep) + palm(Math.round(w * (right ? 1.0 : 0)), Math.round(h * 0.9), h * 0.44, (right ? -1 : 1) * w * 0.09, mood.near);
  return sky(s) + sun(s, sunX, h * 0.25, 52) + clouds(s, 3) + birds(w * 0.5, h * 0.18, mood.deep)
    + volcano(Math.round(w * (right ? 0.78 : 0.2)), Math.round(sea + 4), Math.round(w * 0.24), Math.round(h * 0.12), mood.far)
    + vertical("sea", [lighter(mood.water, 0.25), mood.water, darker(mood.water, 0.12)]) + rect(0, sea, w, h - sea, "url(#sea)")
    + repeat(9, (i) => rect(sunX - 70 + random.between(-18, 18) - i * 5, sea + 10 + i * h * 0.024, 140 + i * 10, 4 + i * 0.4, mood.sun, 4, 'opacity=".5"'))
    + ripples(s, sea + 14, shore) + boat + land(edge(-22), lighter(mood.water, 0.55)) + land(edge(-8), "#ffffff") + land(edge(10), darker(mood.sand, 0.08)) + land(edge(40), mood.sand)
    + umbrella + trees + repeat(3, (i) => bush(w * (right ? 0.98 : 0.02) + (right ? -1 : 1) * i * 60, h + 14, 1 - i * 0.2, i % 2 ? mood.near : mood.deep));
};

export const mountainCamp = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const peak = Math.round(w * random.between(0.36, 0.64));
  const tent = w * random.between(0.32, 0.6);
  const pines = (y: number, size: number, fill: string, count: number) => repeat(count, (i) => {
    const x = ((i + random.between(0.1, 0.9)) / count) * w;
    return pine(x, y + random.between(-8, 18), size * random.between(0.75, 1.2), fill);
  });
  return sky(s) + sun(s, w * (peak > w / 2 ? 0.2 : 0.8), h * 0.2, 44) + clouds(s, 3)
    + volcano(Math.round(peak - w * 0.34), Math.round(h * 0.6), Math.round(w * 0.4), Math.round(h * 0.26), mix(mood.far, mood.sky[1], 0.35)) + volcano(Math.round(peak + w * 0.36), Math.round(h * 0.6), Math.round(w * 0.42), Math.round(h * 0.22), mix(mood.far, mood.sky[1], 0.25))
    + volcano(peak, Math.round(h * 0.63), Math.round(w * 0.5), Math.round(h * 0.42), mood.far) + mist(s, h * 0.42, h * 0.2, 0.75)
    + hills(s, h * 0.6, h * 0.08, mood.mid, 5) + pines(h * 0.68, h / 1300, mix(mood.mid, mood.near, 0.6), 13) + hills(s, h * 0.7, h * 0.05, mood.near, 4) + pines(h * 0.8, h / 850, mood.deep, 6)
    + hills(s, h * 0.84, h * 0.04, darker(mood.deep, 0.1), 3)
    + at(tent, h * 0.92, glow("camp", "#ffd98a", 0.7) + ellipse(0, -40, 260, 130, "url(#camp)") + ellipse(0, 4, 170, 16, darker(mood.deep, 0.5), 'opacity=".5"')
      + polygon([[-150, 0], [-30, -150], [130, 0]], "#f2a541") + polygon([[-30, -150], [60, -150], [170, 0], [130, 0]], "#d17a22") + polygon([[-86, 0], [-30, -112], [36, 0]], "#6b3e26") + polygon([[-86, 0], [-30, -112], [-52, 0]], "#ffdf9e"), h / 1000)
    + (h > 600 ? person(tent + 200 * (h / 1000), h * 0.925, 0.55, someone(random)) + person(tent + 260 * (h / 1000), h * 0.93, 0.58, someone(random)) : "");
};

export const lake = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const shore = Math.round(h * 0.52);
  const back = horizon({ ...s }, shore);
  const land = hills(s, shore - h * 0.03, h * 0.07, mood.mid, 6) + repeat(9, (i) => tree(((i + random.between(0.2, 0.8)) / 9) * w, shore + 6, random.between(0.4, 0.75) * (h / 900), i % 2 ? mood.near : mood.deep));
  const boatX = w * random.between(0.3, 0.68);
  return back + land + vertical("lake", [lighter(mood.water, 0.3), mood.water, darker(mood.water, 0.25)]) + rect(0, shore, w, h - shore, "url(#lake)")
    + repeat(7, (i) => ellipse(((i + 0.5) / 7) * w, shore + 12, w * 0.1, h * random.between(0.03, 0.08), mood.near, 'opacity=".35"')) + rect(0, shore - 2, w, 5, lighter(mood.sand, 0.2), 0, 'opacity=".7"')
    + ripples(s, shore + 14, h, 20)
    + at(boatX, h * 0.76, ellipse(0, 22, 170, 14, darker(mood.water, 0.45), 'opacity=".4"') + person(-20, 4, 0.6, someone(random)) + stroke("M6 -76L92 34", "#6b4c3b", 6) + path("M-160 -20Q0 26 160 -24Q130 26 90 28L-90 28Q-132 24 -160 -20Z", "#9a5b34") + path("M-160 -20Q0 26 160 -24L154 -14Q0 38 -153 -10Z", "#c98650"), h / 900)
    + repeat(9, (i) => stroke(`M${Math.round(w * 0.02 + i * 24)} ${h}q${random.int(-14, 14)} -90 ${random.int(-26, 26)} -${random.int(110, 210)}`, i % 2 ? mood.deep : mood.near, 7));
};

export const waterfall = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const x = w * random.between(0.42, 0.58);
  const width = w * 0.13;
  const rock = mix("#6f7f7c", mood.deep, 0.3);
  const leaves = (side: number) => repeat(7, (i) => {
    const y = h * (0.02 + i * 0.13);
    return circle(side < 0 ? w * 0.06 : w * 0.94, y, h * random.between(0.09, 0.15), i % 2 ? mood.near : mix(mood.near, mood.deep, 0.5)) + circle(side < 0 ? w * 0.18 : w * 0.82, y + 30, h * random.between(0.05, 0.09), i % 2 ? mood.mid : mood.near);
  });
  return sky(s) + hills(s, h * 0.16, h * 0.1, mood.mid, 5)
    + path(`M0 ${h * 0.12}L${x - width} ${h * 0.2}L${x + width} ${h * 0.19}L${w} ${h * 0.1}L${w} ${h}L0 ${h}Z`, rock)
    + polygon([[0, h * 0.4], [x - width * 1.6, h * 0.3], [x - width * 1.1, h * 0.72], [0, h * 0.8]], lighter(rock, 0.12)) + polygon([[w, h * 0.3], [x + width * 1.4, h * 0.36], [x + width * 1.2, h * 0.72], [w, h * 0.8]], darker(rock, 0.15))
    + vertical("fall", ["#ffffff", "#d7eff2", "#ffffff"]) + path(`M${x - width * 0.5} ${h * 0.185}Q${x} ${h * 0.17} ${x + width * 0.5} ${h * 0.185}L${x + width * 0.8} ${h * 0.75}L${x - width * 0.8} ${h * 0.75}Z`, "url(#fall)")
    + repeat(7, (i) => stroke(`M${Math.round(x - width * 0.4 + i * width * 0.13)} ${Math.round(h * random.between(0.2, 0.4))}l${Math.round((i - 3) * 5)} ${Math.round(h * random.between(0.15, 0.3))}`, "#a9d6de", 4, 'opacity=".8"'))
    + ellipse(w / 2, h * 0.86, w * 0.62, h * 0.16, mood.water) + ellipse(x, h * 0.77, width * 1.9, h * 0.035, "#ffffff", 'opacity=".9"') + ellipse(x, h * 0.8, width * 2.6, h * 0.03, "#ffffff", 'opacity=".45"')
    + ripples(s, h * 0.82, h * 0.98, 10) + [[0.2, 0.9, 80], [0.34, 0.96, 60], [0.78, 0.92, 96], [0.66, 0.98, 56]].map(([rx, ry, size]) => ellipse(w * rx, h * ry, size, size * 0.5, rock) + ellipse(w * rx - 10, h * ry - 12, size * 0.6, size * 0.22, lighter(rock, 0.25))).join("")
    + leaves(-1) + leaves(1) + person(w * 0.8, h * 0.9, h / 1300, someone(random, true));
};

export const windingRoad = (s: Stage): string => {
  const { w, h, mood } = s;
  const y = h * 0.5;
  const road = (dx: number) => `M${w * 0.55 + dx * 0.05} ${y + 6}C${w * 0.75 + dx * 0.1} ${h * 0.58} ${w * 0.2 + dx * 0.3} ${h * 0.62} ${w * 0.42 + dx * 0.45} ${h * 0.74}S${w * 0.72 + dx * 0.8} ${h * 0.86} ${w * 0.52 + dx} ${h}`;
  const back = `C${w * 0.72} ${h * 0.86} ${w * 0.3} ${h * 0.82} ${w * 0.38} ${h * 0.74}C${w * 0.18} ${h * 0.62} ${w * 0.74} ${h * 0.58} ${w * 0.54} ${y + 6}Z`;
  return horizon(s, y) + hills(s, y + 6, h * 0.08, mood.mid, 5) + hills(s, h * 0.6, h * 0.05, mix(mood.mid, mood.near, 0.6), 4) + rect(0, h * 0.64, w, h * 0.36, mood.near)
    + path(`${road(w * 0.3)}L${w * 0.2} ${h}${back}`, "#5d6172") + stroke(`M${w * 0.545} ${y + 10}C${w * 0.745} ${h * 0.58} ${w * 0.22} ${h * 0.63} ${w * 0.45} ${h * 0.74}S${w * 0.62} ${h * 0.88} ${w * 0.52} ${h}`, "#fdf3d8", 6, 'stroke-dasharray="26 24"')
    + repeat(6, (i) => (i % 2 ? tree : pine)(w * (i < 3 ? 0.04 + i * 0.09 : 0.78 + (i - 3) * 0.09), h * (0.68 + (i % 3) * 0.09), (0.7 + (i % 3) * 0.3) * (h / 900), i % 2 ? mood.near : mood.deep))
    + at(w * 0.55, h * 0.9, ellipse(0, 4, 40, 8, "#2b2a3a", 'opacity=".35"') + rect(-9, -52, 18, 52, "#2b2a3a", 8) + rect(-24, -48, 48, 26, "#d1303c", 9) + rect(-9, -42, 18, 9, "#ffb08a", 4) + stroke("M-28 -74L-46 -58M28 -74L46 -58", "#2b2a3a", 9) + rect(-26, -96, 52, 56, "#e4572e", 16) + rect(-20, -92, 40, 56, "#2f6690", 14) + circle(0, -112, 22, "#f2a541") + rect(-22, -112, 44, 10, "#ffffff", 4), h / 820);
};

export const kites = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const colors = random.shuffle(["#e4572e", "#f2a541", "#2f8f9d", "#8d5a97", "#3a7d44"]);
  const ground = h * 0.8;
  const kite = (x: number, y: number, size: number, i: number, hand: number): string =>
    stroke(`M${Math.round(x)} ${Math.round(y)}Q${Math.round((x + hand) / 2 + 60)} ${Math.round((y + ground) / 2 + 80)} ${Math.round(hand)} ${Math.round(ground - 84)}`, "#ffffff", 2, 'opacity=".8"')
    + at(x, y, stroke("M0 74Q26 110 -4 140T6 206", darker(colors[i], 0.1), 5) + path("M0 -80L62 -10L0 76L-62 -10Z", colors[i]) + path("M0 -80L62 -10L0 -10Z", lighter(colors[i], 0.35)) + path("M0 76L-62 -10L0 -10Z", darker(colors[i], 0.18)) + stroke("M0 -80L0 76M-62 -10L62 -10", "#fff6e0", 3), size, random.between(-24, 24));
  const hands = [0.24, 0.5, 0.74].map((x) => w * x);
  return sky(s) + sun(s, w * 0.82, h * 0.18, 44) + clouds(s, 4) + hills(s, h * 0.72, h * 0.07, mood.mid, 5) + repeat(6, (i) => tree(w * (i / 5.2), h * 0.76, 0.55 + (i % 3) * 0.12, mood.near)) + hills(s, h * 0.78, h * 0.03, mix(mood.near, "#9bc25a", 0.45), 3)
    + kite(w * 0.2, h * 0.3, 1.05, 0, hands[0]) + kite(w * 0.52, h * 0.17, 0.85, 1, hands[1]) + kite(w * 0.76, h * 0.38, 1.2, 2, hands[2])
    + hands.map((x, i) => person(x, ground + 24 + i * 14, 0.62 + i * 0.05, someone(random, true))).join("") + repeat(10, (i) => stroke(`M${Math.round((i / 9) * w)} ${h}q4 -30 ${random.int(-12, 12)} -${random.int(36, 64)}`, mood.deep, 5));
};

export const village = (s: Stage, flooded = false): string => {
  const { w, h, random, mood } = s;
  const base = h * 0.72;
  const walls = random.shuffle(["#f7dfb4", "#f2b8a0", "#a9d2c8", "#f4efe0", "#c9d7ee", "#f3cf7a"]);
  const roofs = ["#b5533c", "#8f4a3a", "#c76b47"];
  const count = w > h ? 4 : 3;
  const width = (w / count) * 0.86;
  const road = flooded
    ? vertical("flood", ["#c2a47c", "#a98b66"]) + rect(0, base - h * 0.055, w, h, "url(#flood)") + repeat(11, (i) => rect(random.between(-0.05, 0.95) * w, base - h * 0.04 + (i / 11) * h * 0.32, random.between(50, 150), 5, "#dcc6a2", 3, 'opacity=".7"'))
      + at(w * 0.56, h * 0.88, person(-50, -2, 0.62, someone(random)) + person(34, -2, 0.62, someone(random)) + path("M-170 -26L170 -26L132 30L-132 30Z", "#e4572e") + rect(-170, -32, 340, 12, "#fff3dc", 5) + ellipse(0, 34, 170, 9, "#8a6f4e", 'opacity=".5"'))
    : rect(0, base, w, h - base, "#8f8a94") + rect(0, base, w, h * 0.035, "#d8cfc0") + repeat(6, (i) => rect(w * (i / 5.5), h * 0.87, w * 0.09, 10, "#f7edd5", 4)) + person(w * 0.24, h * 0.8, 0.75, someone(random)) + person(w * 0.33, h * 0.81, 0.62, someone(random));
  const pole = w * 0.62;
  return sky(s) + (flooded ? clouds(s, 5) + clouds(s, 4) : sun(s, w * 0.8, h * 0.2, 46) + clouds(s, 3)) + hills(s, h * 0.5, h * 0.08, mood.far, 4) + repeat(5, (i) => palm(w * (0.06 + i * 0.22), base - 40, h * random.between(0.28, 0.38), random.int(-30, 30), i % 2 ? mood.near : mood.deep))
    + repeat(count, (i) => house(((i + 0.5) / count) * w, base + 2, width, walls[i], roofs[i % 3])) + repeat(count + 1, (i) => bush((i / count) * w, base + 4, 0.55, i % 2 ? "#d1495b" : mood.near) + bush((i / count) * w + 34, base + 6, 0.45, mood.deep))
    + stroke(`M${pole} ${base}L${pole} ${h * 0.22}M${pole - 40} ${h * 0.26}L${pole + 40} ${h * 0.26}`, "#6a6472", 9) + stroke(`M0 ${h * 0.24}Q${pole / 2} ${h * 0.33} ${pole - 30} ${h * 0.255}Q${(pole + w) / 2} ${h * 0.34} ${w} ${h * 0.27}`, "#5c5766", 3) + road
    + (flooded ? repeat(18, (i) => stroke(`M${Math.round(random.next() * w)} ${Math.round((i / 18) * h * 0.95)}l-10 44`, "#ffffff", 3, 'opacity=".5"')) : "");
};
export const floodedVillage = (s: Stage): string => village(s, true);

/** Big garden flowers in front of soft leaves. */
export const flowers = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const petals = random.pick([["#fff7ec", "#f6c945"], ["#f08aa8", "#fbd7e0"], ["#e4572e", "#f7a072"], ["#b794d8", "#e7d7f5"]]);
  const flower = (x: number, y: number, size: number): string => at(x, y,
    repeat(5, (i) => at(0, 0, path("M0 0C-52 -30 -50 -112 6 -124C56 -104 44 -30 0 0Z", petals[0]) + path("M0 0C-18 -22 -18 -58 2 -70C18 -54 14 -20 0 0Z", petals[1]), 1, i * 72)) + circle(0, 0, 13, "#e9a23b"), size, random.between(0, 70));
  const leaf = (x: number, y: number, size: number, angle: number, fill: string): string => at(x, y, path("M0 0C-60 -60 -50 -170 0 -230C50 -170 60 -60 0 0Z", fill) + stroke("M0 -10L0 -200", lighter(fill, 0.25), 4), size, angle);
  const spots = random.shuffle([[0.24, 0.3], [0.62, 0.22], [0.44, 0.55], [0.8, 0.52], [0.18, 0.74], [0.66, 0.82]]);
  return vertical("sky", [lighter(mood.near, 0.35), mood.near, mood.deep]) + rect(0, 0, w, h, "url(#sky)") + repeat(12, (i) => circle(random.next() * w, random.next() * h, random.between(20, 70), i % 2 ? "#ffffff" : mood.sky[1], 'opacity=".12"'))
    + repeat(22, (i) => leaf(random.between(0, 1) * w, random.between(0.15, 1.15) * h, random.between(0.7, 1.4), random.between(-80, 80), [mood.deep, mood.near, lighter(mood.near, 0.18)][i % 3]))
    + spots.map(([x, y], i) => flower(x * w, y * h, 1.05 + (i % 3) * 0.25)).join("");
};

const windowCells = (random: Stage["random"], fill: string): string => repeat(6, (i) => rect(8 + (i % 2) * 22, 8 + Math.floor(i / 2) * 26, 12, 15, random.chance(0.55) ? random.pick(["#ffd98a", "#ffe9b8", "#ffc46b"]) : lighter(fill, 0.1), 1));
export const cityNight = (s: Stage): string => {
  const { w, h, random } = s;
  const warm = random.chance(0.5);
  const back = warm ? "#6a4f86" : "#33527f";
  const front = warm ? "#2d2450" : "#16264a";
  const patterns = repeat(3, (i) => `<pattern id="win${i}" width="44" height="78" patternUnits="userSpaceOnUse">${windowCells(random, front)}</pattern>`);
  const ground = Math.round(h * 0.8);
  const row = (count: number, min: number, max: number, fill: string, lit: boolean) => {
    let x = -20;
    return repeat(count, (i) => {
      const bw = (w / count) * random.between(0.86, 1.2);
      const bh = h * random.between(min, max);
      const left = Math.round(x / 44) * 44;
      const width = Math.round(bw / 44) * 44 + 4;
      x += w / count;
      const top = Math.round(ground - bh);
      return rect(left, top, width, bh + 4, fill, 4) + (random.chance(0.4) ? rect(left + width * 0.3, top - 26, width * 0.4, 28, fill) + stroke(`M${left + width / 2} ${top - 24}l0 -46`, fill, 5) + circle(left + width / 2, top - 72, 5, "#ff6b5e") : "")
        + (lit ? rect(left + 2, top + 16, width - 4, bh - 40, `url(#win${i % 3})`) : "");
    });
  };
  return vertical("sky", warm ? ["#1d1b46", "#6b3f7c", "#f0956f"] : ["#0f1738", "#2a4377", "#7fa3bd"]) + rect(0, 0, w, h, "url(#sky)") + patterns
    + repeat(26, () => circle(random.next() * w, random.next() * h * 0.36, random.between(1.2, 3), "#ffffff", 'opacity=".8"')) + glow("sun", "#fff6d8", 0.5) + circle(w * 0.78, h * 0.17, 130, "url(#sun)") + circle(w * 0.78, h * 0.17, 42, "#fff3cf") + circle(w * 0.795, h * 0.16, 36, warm ? "#4a3065" : "#22386a", 'opacity=".25"')
    + row(9, 0.28, 0.5, back, false) + row(7, 0.2, 0.46, mix(back, front, 0.6), true) + row(6, 0.1, 0.26, front, true)
    + rect(0, ground, w, h - ground, "#1b1a30") + rect(0, ground, w, 8, "#4a4766") + repeat(5, (i) => rect(w * (i / 4.6), h * 0.905, w * 0.1, 6, "#f7e6b0", 3, 'opacity=".7"'))
    + repeat(5, (i) => rect(random.next() * w - 60, h * (0.845 + i * 0.006), random.between(160, 340), 4, "#ff6b5e", 3, 'opacity=".75"') + rect(random.next() * w - 60, h * (0.94 + i * 0.008), random.between(160, 340), 5, "#ffe2a0", 3, 'opacity=".8"'))
    + repeat(4, (i) => at(w * (0.1 + i * 0.27), ground + 6, stroke("M0 0L0 -128Q0 -148 24 -148", "#0f0e20", 7) + circle(30, -144, 46, "url(#sun)") + circle(30, -144, 9, "#ffedbd")));
};

export const footballField = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const top = h * 0.5;
  const field = `<path d="M0 ${top}H${w}V${h}H0Z"/>`;
  const grass = mix("#6bb04f", mood.near, 0.3);
  // Net first, then the posts.
  const goal = (x: number) => at(x, top + 26, repeat(8, (i) => stroke(`M${-150 + i * 43} -128L${-150 + i * 43} 0`, "#ffffff", 1.5, 'opacity=".6"')) + repeat(5, (i) => stroke(`M-150 ${-126 + i * 30}L150 ${-126 + i * 30}`, "#ffffff", 1.5, 'opacity=".6"')) + stroke("M-152 0L-152 -130L152 -130L152 0", "#ffffff", 8), h / 900);
  const [home, away] = random.sample(["#e4572e", "#2f6690", "#f2a541", "#8d5a97", "#fff7e6"], 2);
  const ballX = w * random.between(0.4, 0.62);
  return sky(s) + sun(s, w * 0.2, h * 0.2, 48) + clouds(s, 3) + hills(s, h * 0.4, h * 0.07, mood.far, 5) + repeat(10, (i) => tree((i / 9) * w, top + 4, random.between(0.6, 0.95), i % 2 ? mood.near : mood.deep)) + rect(0, top - 26, w, 28, "#f4ead2") + repeat(14, (i) => rect((i / 14) * w, top - 24, w / 14 - 8, 24, ["#e4572e", "#2f8f9d", "#f2a541"][i % 3], 2, 'opacity=".75"'))
    + clipped("field", field, rect(0, top, w, h, grass) + repeat(6, (i) => polygon([[w * (0.5 + (i - 3) * 0.13), top], [w * (0.5 + (i - 2.5) * 0.13), top], [w * (0.5 + (i - 2.5) * 0.46), h], [w * (0.5 + (i - 3) * 0.46), h]], lighter(grass, 0.12)))
      + stroke(`M${w * 0.22} ${top + 26}L${w * 0.1} ${h * 0.7}L${w * 0.9} ${h * 0.7}L${w * 0.78} ${top + 26}M0 ${top + 26}L${w} ${top + 26}`, "#ffffff", 5, 'opacity=".9"') + ellipse(w / 2, h * 1.02, w * 0.34, h * 0.14, "none", 'stroke="#fff" stroke-width="7" opacity=".9"'))
    + goal(w / 2) + person(w * 0.5, top + 32, 0.5, { shirt: "#3a7d44", pants: "#33303c", skin: "#c08457", hair: "#231f28", armsUp: true })
    + [[0.2, 0.68, home], [0.74, 0.7, away], [0.34, 0.8, away], [0.86, 0.84, home]].map(([x, y, shirt]) => ellipse(w * (x as number), h * (y as number), 44, 8, mood.deep, 'opacity=".35"') + person(w * (x as number), h * (y as number), 0.55 + (y as number) * 0.4, { ...someone(random), veiled: false, hair: "#231f28", shirt: shirt as string, pants: "#fff7e6" })).join("")
    + ellipse(ballX, h * 0.9, 44, 9, mood.deep, 'opacity=".35"') + at(ballX, h * 0.865, football, 0.42);
};
/** Ball of radius 90 around the origin. */
export const football = circle(0, 0, 90, "#fffdf6") + path("M0 -34L32 -10L20 28L-20 28L-32 -10Z", "#2b2a3a") + stroke("M0 -34L0 -66M32 -10L62 -22M20 28L40 56M-20 28L-40 56M-32 -10L-62 -22", "#2b2a3a", 5)
  + path("M-26 -86Q0 -96 26 -86L0 -64ZM60 -26L84 -34Q92 -6 84 18L66 4ZM42 54L68 58Q50 80 26 86L30 62ZM-42 54L-68 58Q-50 80 -26 86L-30 62ZM-60 -26L-84 -34Q-92 -6 -84 18L-66 4Z", "#2b2a3a") + path("M90 0A90 90 0 0 1 -60 67A100 100 0 0 0 66 -61A90 90 0 0 1 90 0Z", "#1d1a2e", 'opacity=".12"');

export const train = (s: Stage): string => {
  const { w, h, random, mood } = s;
  const y = h * 0.6;
  const color = random.pick(["#e4572e", "#2f6690", "#2f8f9d", "#d1495b"]);
  const wagon = (x: number) => at(x, y, rect(-196, -128, 392, 118, "#fbf4e4", 16) + rect(-196, -52, 392, 26, color) + rect(-196, -128, 392, 14, "#b9bcc6", 7) + repeat(6, (i) => at(-176 + i * 60, -104, part(rect(0, 0, 46, 42, "#4b6d86", 7) + polygon([[4, 4], [26, 4], [4, 32]], "#a9cfdd")))) + rect(-196, -14, 392, 10, "#44424f") + repeat(4, (i) => circle([-150, -110, 110, 150][i], -2, 15, "#33303c") + circle([-150, -110, 110, 150][i], -2, 6, "#8c8a99")));
  const engine = at(w * 0.76, y, path("M-150 -10L-150 -128L20 -128Q110 -122 150 -44Q156 -10 130 -10Z", color) + path("M34 -112Q88 -104 116 -58L34 -58Z", "#4b6d86") + path("M34 -112Q60 -108 80 -96L44 -58L34 -58Z", "#a9cfdd") + rect(-150, -52, 176, 24, "#fbf4e4") + circle(128, -32, 9, "#ffe9a8") + rect(-120, -104, 50, 40, "#4b6d86", 7) + rect(-50, -104, 50, 40, "#4b6d86", 7) + repeat(4, (i) => circle([-120, -80, 60, 100][i], -2, 15, "#33303c") + circle([-120, -80, 60, 100][i], -2, 6, "#8c8a99")));
  const pillar = (x: number) => path(`M${x - 34} ${h}L${x - 22} ${y + 34}L${x + 22} ${y + 34}L${x + 34} ${h}Z`, "#b9ab9b") + path(`M${x + 6} ${h}L${x + 4} ${y + 34}L${x + 22} ${y + 34}L${x + 34} ${h}Z`, "#94877a");
  const gap = w / (w > h ? 4 : 3);
  return horizon(s, h * 0.52) + hills(s, h * 0.56, h * 0.08, mood.mid, 5) + hills(s, h * 0.74, h * 0.05, mood.near, 4) + repeat(8, (i) => tree((i / 7) * w, h * 0.82, random.between(0.6, 0.95), i % 2 ? mood.deep : mood.near))
    + repeat(5, (i) => pillar(Math.round(i * gap + gap * 0.3))) + rect(0, y + 14, w, 28, "#cfc1ae") + rect(0, y + 36, w, 9, "#94877a") + rect(0, y + 8, w, 7, "#5b5566")
    + repeat(Math.ceil((w * 0.76) / 400) + 1, (i) => wagon(w * 0.76 - 352 - i * 402)) + engine + hills(s, h * 0.93, h * 0.04, mood.deep, 4) + repeat(4, (i) => bush(w * (0.06 + i * 0.3), h + 6, 1.1, i % 2 ? mood.near : mood.deep));
};
