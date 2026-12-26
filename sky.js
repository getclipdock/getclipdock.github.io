/* The sky behind the page: one slow, flowing light instead of a coloured box per section.
   It is drawn on the graphics card, at half size because it is soft anyway. */

export const sky = (() => {
  const canvas = document.getElementById("sky");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = canvas?.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });

  // What the page asks for, and where the light is right now on its way there.
  const wanted = { glow: 1, warm: 1, calm: 0, hush: 0, fill: 0, filled: 0, awake: 1, x: 0, y: 0 };
  const now = { ...wanted, glow: 0 };
  const PALETTES = {
    night: ["#05061a", "#1322b8", "#2a1fd6", "#ff5c8a", "#ffb482"],
    glass: ["#040918", "#0c3690", "#2160c8", "#74bbfa", "#e2f1ff"],
    midnight: ["#050507", "#1c2030", "#323a55", "#7f8bb0", "#e3e9ff"],
    aurora: ["#030e18", "#07485e", "#0b7f86", "#35e0aa", "#b7f2c8"],
    dawn: ["#13061a", "#5a1f63", "#a8386f", "#ff8f8f", "#ffd6b0"],
    dusk: ["#0e0518", "#3f1766", "#7a2580", "#ff7059", "#ffbd6b"],
    paper: ["#100a07", "#4a2d1a", "#7d4a2a", "#d98a4e", "#f6d9a4"],
    matcha: ["#050f0b", "#164a32", "#2c7047", "#93c47a", "#e9f2b4"],
    mocha: ["#0c0706", "#3b2217", "#6d4027", "#e09a5c", "#ffdcae"],
    pop: ["#070424", "#2b18b8", "#5a35f2", "#ff5fc0", "#ffd84a"],
  };
  const numbers = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  let palette = PALETTES.night.map(numbers);
  const colours = palette.map((colour) => [...colour]);

  const sky = {
    want: (values) => {
      Object.assign(wanted, values);
      if (still && gl) draw(0, true);
    },
    wear: (name) => { palette = (PALETTES[name] ?? PALETTES.night).map(numbers); if (still && gl) draw(0, true); },
  };
  if (!gl) {
    document.documentElement.classList.add("no-sky");
    return sky;
  }

  const FRAGMENT = `
    precision highp float;
    uniform vec2 size, pointer;
    uniform float time, glow, warm, calm, hush, fill, filled, awake;
    uniform vec3 colours[5];

    float grain(vec2 p) {
      p = fract(p * vec2(123.34, 345.45));
      p += dot(p, p + 34.345);
      return fract(p.x * p.y);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / size;
      float wide = size.x / size.y;
      vec2 p = (uv - .5) * vec2(min(wide, 2.1), 1.) * 1.55;
      p += pointer * vec2(.10, .07) * (1. - length(uv - .5));

      // Folding the plane over itself a few times is what makes it flow like silk.
      vec2 q = p;
      float t = time * .145;
      for (int fold = 1; fold < 5; fold++) {
        float k = float(fold);
        q.x += .50 / k * sin(k * 1.25 * q.y + t * 1.10 + k * 1.9);
        q.y += .40 / k * cos(k * 1.05 * q.x - t * .85 + k * 2.6);
      }

      // The body of the sky: deep, with folds that catch the light.
      float broad = .5 + .5 * sin(q.x * 1.35 + q.y * 1.05 - t * .6);
      float slow = .5 + .5 * sin(q.y * 1.7 - q.x * .75 + t * .5 + 1.2);
      float silk = .5 + .5 * sin(q.x * 2.6 - q.y * 1.4 + t * .7 + 2.4);
      float shade = .5 + .5 * sin(q.x * .9 + q.y * 1.5 + t * .35 + .6);
      vec3 light = mix(vec3(0.), colours[1], broad * broad * (3. - 2. * broad));
      light = mix(light, colours[2], slow * slow * slow * .92);
      light += colours[2] * silk * silk * silk * silk * .34;
      light *= mix(.34, 1.18, shade * shade * (3. - 2. * shade));

      // One warm curtain that leans over the page and sways: sharp on one side, long on the other.
      float lean = p.x * .94 - p.y * .60 - .50 + .15 * sin(p.y * 2.0 + t * 1.5) + .09 * (q.y - p.y) + .05 * sin(p.y * 4.3 - t * 2.1);
      float trail = max(lean, 0.);
      float curtain = smoothstep(-.25, .07, lean) * exp(-trail * 2.1);
      float folds = .84 + .16 * sin(trail * 17. - t * 1.3 + sin(p.y * 2.6 + t) * 1.4);
      float along = .52 + .48 * smoothstep(-1., .5, .55 * sin(p.y * 1.5 - t * .9) - p.y * .35);
      // From the blue it goes through pink to the bright middle, never straight, or it turns grey.
      vec3 cloth = mix(mix(colours[2], colours[3], .72), colours[3], smoothstep(.15, .60, curtain));
      cloth = mix(cloth, colours[4], smoothstep(.66, 1., curtain) * .86);
      cloth = mix(cloth, mix(colours[3], colours[2], .58), smoothstep(.16, 1.0, trail));
      light = mix(light, cloth, clamp(curtain * folds * along * warm, 0., 1.) * .90);

      // A second, fainter one far away.
      float far = p.x * .8 + p.y * .7 + .95 + .22 * sin(p.y * 1.7 - t * 1.1);
      light += warm * mix(colours[2], colours[3], .16) * exp(-far * far * 6.) * .22;

      // Dark where people read, light at the sides.
      float edge = smoothstep(.10, .78, abs(uv.x - .5) * 1.7 + abs(uv.y - .5) * .35);
      light *= mix(1., .16 + .84 * edge, calm);
      light *= glow;

      // The download that fills the page from the left.
      float front = fill + .012 * sin(uv.y * 9. + time * 1.4) + .008 * sin(uv.y * 23. - time * 2.1);
      float done = 1. - smoothstep(front - .10, front + .015, uv.x);
      float rim = exp(-abs(uv.x - front) * 34.);
      vec3 poured = mix(colours[2], colours[3], smoothstep(front - .5, front, uv.x)) * done * .34 + mix(colours[3], colours[4], .5) * rim * .42;
      poured = mix(vec3(dot(poured, vec3(.3, .5, .2))) * .75, poured, awake);
      light += poured * filled;

      vec3 seen = colours[0] + light * (1. - .82 * hush);
      seen = seen / (1. + max(max(seen.r, seen.g), seen.b) * .12);
      // Nothing glares: the brighter it gets, the more it is held back.
      seen /= 1. + max(0., dot(seen, vec3(.30, .55, .15)) - .36) * 1.5;
      seen += (grain(gl_FragCoord.xy) - .5) * .022;
      gl_FragColor = vec4(seen, 1.);
    }`;

  const program = gl.createProgram();
  for (const [kind, words] of [[gl.VERTEX_SHADER, "attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }"], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, words);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    document.documentElement.classList.add("no-sky");
    return sky;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "at"));
  gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
  const place = Object.fromEntries(["size", "pointer", "time", "glow", "warm", "calm", "hush", "fill", "filled", "awake", "colours"].map((name) => [name, gl.getUniformLocation(program, name)]));

  // A slow computer gets a coarser sky. It is soft, so hardly anybody will see that.
  let detail = 1;
  let struggles = 0;

  function fit() {
    const box = canvas.getBoundingClientRect();
    const share = Math.min(.5 * Math.min(devicePixelRatio, 2), 960 / box.width) * detail;
    const [wide, high] = [Math.max(2, Math.round(box.width * share)), Math.max(2, Math.round(box.height * share))];
    if (canvas.width === wide && canvas.height === high) return;
    canvas.width = wide;
    canvas.height = high;
    gl.viewport(0, 0, wide, high);
    if (still) draw(0, true);
  }

  let last = 0;
  let before = 0;
  let clock = 40 + Math.random() * 60;

  function draw(passed, atOnce = false) {
    // The same easing on a slow and on a fast screen.
    const pace = (seconds) => (atOnce ? 1 : 1 - Math.exp(-passed / seconds));
    for (const name in wanted) now[name] += (wanted[name] - now[name]) * pace(name === "fill" ? .10 : name === "awake" ? .25 : .7);
    colours.forEach((colour, number) => colour.forEach((value, part) => { colour[part] += (palette[number][part] - value) * pace(1.1); }));
    clock += passed;
    gl.uniform2f(place.size, canvas.width, canvas.height);
    gl.uniform2f(place.pointer, now.x, now.y);
    for (const name of ["glow", "warm", "calm", "hush", "fill", "filled", "awake"]) gl.uniform1f(place[name], now[name]);
    gl.uniform1f(place.time, clock);
    gl.uniform3fv(place.colours, colours.flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function step(moment) {
    requestAnimationFrame(step);
    const gap = moment - before;
    before = moment;
    struggles = gap > 34 && gap < 250 ? struggles + 1 : Math.max(0, struggles - 1);
    if (struggles > 45 && detail > .3) {
      detail *= .6;
      struggles = 0;
      fit();
    }
    const passed = (moment - last) / 1000;
    if (passed < 1 / 45) return;  // half of a usual screen's pictures are plenty for something this slow
    last = moment;
    draw(Math.min(.1, passed));
  }

  new ResizeObserver(fit).observe(canvas);
  canvas.addEventListener("webglcontextlost", () => document.documentElement.classList.add("no-sky"));
  fit();
  if (still) draw(0, true);
  else {
    addEventListener("pointermove", ({ clientX, clientY, pointerType }) => {
      if (pointerType === "mouse") sky.want({ x: clientX / innerWidth * 2 - 1, y: 1 - clientY / innerHeight * 2 });
    }, { passive: true });
    requestAnimationFrame(step);
  }
  return sky;
})();
