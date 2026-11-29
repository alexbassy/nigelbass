const vertexShader = `#version 300 es
in vec2 corner;
out vec2 place;

void main() {
  place = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}
`;

// Two layers of colour are blended across a slowly turning field, and a sine
// wave folds the coordinates before they are coloured. With `fromTop` the wave
// hangs from the top edge and fades into the page below it. Settings the hero
// and footer share are constants; only what differs between them is a uniform.
const fragmentShader = `#version 300 es
precision highp float;

uniform vec3 palette[4];
uniform vec2 size;
uniform float time;
uniform float frequency;
uniform float swell;
uniform float edge;
uniform float mixAmount;
uniform bool fromTop;

const float speed = 0.51;
const float crossFrequency = 0.9;
const float heading = 105.0;
// How much of the wave shows through the fade, and the page colour it fades to.
const float reach = 0.32;
const vec3 backdrop = vec3(0.988235);

in vec2 place;
out vec4 pixel;

// Turns p anticlockwise by a radians.
vec2 spin(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

vec2 scatter(vec2 cell) {
  vec2 p = vec2(dot(cell, vec2(2554.94, 315.09)), dot(cell, vec2(1625.66, 468.65)));
  return fract(sin(p) * 43810.3213);
}

float gradientNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  vec2 w = f * f * (3.0 - 2.0 * f);
  float bottomLeft = dot(scatter(cell) * 2.0 - 1.0, f);
  float bottomRight = dot(scatter(cell + vec2(1.0, 0.0)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float topLeft = dot(scatter(cell + vec2(0.0, 1.0)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float topRight = dot(scatter(cell + 1.0) * 2.0 - 1.0, f - 1.0);
  return 0.5 + 0.5 * mix(mix(bottomLeft, bottomRight, w.x), mix(topLeft, topRight, w.x), w.y);
}

vec2 fold(vec2 p, float t) {
  vec2 q = spin(p, -radians(heading - 17.05285));
  vec2 f = vec2(crossFrequency, frequency);
  f *= 1.0 + 0.5 * sin(101.44 + f);
  float bend = f.y * q.y - sin(q.x * f.x + q.y - t + 4.64842);
  bend += 0.497972 * sin(q.x * f.x * 2.0 + q.y * 0.5 + t * 0.7 + 3.766574);
  bend = smoothstep(cos(bend) * edge, sin(bend) * edge + 3.0, cos(bend - f.y * q.y) - sin(bend - f.x * q.x));
  return spin(p, bend * swell);
}

void main() {
  vec2 uv = fromTop ? vec2(place.x, 1.0 - place.y) : place;
  float aspect = size.x / size.y;
  float t = time * speed;

  // Noise sets how far each point turns about the centre, in an unstretched square.
  vec2 field = uv - 0.5;
  float turn = gradientNoise(vec2(t * 0.1, field.x * field.y) + vec2(99.923464, 81.129019));
  field.y /= aspect;
  field = spin(field, radians((turn - 0.5) * 720.0 + 180.0));
  field.y *= aspect;

  vec2 p = spin((uv * 2.0 - 1.0) * size / (size.x + size.y) * 2.0, 2.633175);
  vec2 blended = mix(field, fold(p, t) * 0.5, mixAmount);

  vec3 lower = mix(palette[0], palette[2], smoothstep(-0.3, 0.3, spin(blended, 0.228472).x));
  vec3 upper = mix(palette[3], palette[1], smoothstep(-0.3, 0.3, spin(blended, -0.13177).x));
  vec3 color = mix(lower, upper, 1.0 - smoothstep(-0.3, 0.3, blended.y));

  if (fromTop) {
    color = mix(backdrop, color, smoothstep(0.08, 0.92, place.y) * reach);
  } else {
    color = mix(color, color * color + 0.5 * sqrt(color), 0.3);
  }

  pixel = vec4(color, 1.0);
}
`;

// Navy into deep navy, for the footer. The last colour fills the unused slots.
const defaultPalette = [
  [12 / 255, 48 / 255, 92 / 255],
  [6 / 255, 38 / 255, 76 / 255],
];

const parseColor = (value: string) => {
  const channels = Number.parseInt(value.trim().replace("#", ""), 16);
  return [
    ((channels >> 16) & 255) / 255,
    ((channels >> 8) & 255) / 255,
    (channels & 255) / 255,
  ];
};

const readPalette = (canvas: HTMLCanvasElement) => {
  const listed = canvas.dataset.waveColors
    ?.split(",")
    .filter(Boolean)
    .map(parseColor);
  const colors = listed?.length ? listed.slice(0, 4) : defaultPalette;
  return new Float32Array(
    [0, 1, 2, 3].flatMap((index) => colors[Math.min(index, colors.length - 1)])
  );
};

const readNumber = (
  canvas: HTMLCanvasElement,
  name: string,
  fallback: number
) => {
  const value = canvas.dataset[name];
  if (value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const frameInterval = 1000 / 24;

const mounted = new WeakSet<HTMLCanvasElement>();

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

const mountWaveGradient = (canvas: HTMLCanvasElement) => {
  if (mounted.has(canvas)) return;
  mounted.add(canvas);

  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    premultipliedAlpha: false,
  });
  if (!gl) return;

  const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader);
  if (!vertex || !fragment) return;

  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const size = uniform("size");
  const time = uniform("time");

  const palette = readPalette(canvas);
  const fromTop = canvas.dataset.waveFlip !== undefined;
  const wave = {
    frequency: readNumber(canvas, "waveFrequency", 5.6),
    swell: readNumber(canvas, "waveAmplitude", 2.1),
    edge: readNumber(canvas, "waveSoftness", 0.74),
    mixAmount: readNumber(canvas, "waveBlend", 0.54),
  };

  const applyUniforms = () => {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(uniform("palette"), palette);
    gl.uniform1f(uniform("frequency"), wave.frequency);
    gl.uniform1f(uniform("swell"), wave.swell);
    gl.uniform1f(uniform("edge"), wave.edge);
    gl.uniform1f(uniform("mixAmount"), wave.mixAmount);
    gl.uniform1i(uniform("fromTop"), fromTop ? 1 : 0);
  };

  applyUniforms();

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  let lastDraw = 0;
  let ready = false;
  const started = performance.now();

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width * ratio));
    const height = Math.max(1, Math.floor(rect.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      applyUniforms();
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
  };

  const draw = (now: number) => {
    resize();
    gl.uniform1f(time, (now - started) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (ready || canvas.width < 2 || canvas.height < 2) return;
    ready = true;
    requestAnimationFrame(() => {
      canvas.parentElement?.classList.add("is-ready");
    });
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (now - lastDraw < frameInterval) return;
    lastDraw = now;
    draw(now);
  };

  const start = () => {
    if (frame || reduced) return;
    lastDraw = 0;
    frame = requestAnimationFrame(loop);
  };

  const stop = () => {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const resizeObserver = new ResizeObserver(() => {
    draw(performance.now());
  });
  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) start();
    else stop();
  });
  intersectionObserver.observe(canvas);
  draw(performance.now());
  if (!reduced) start();
};

export const mountWaveGradients = () => {
  document
    .querySelectorAll<HTMLCanvasElement>("[data-js-wave-gradient]")
    .forEach(mountWaveGradient);
};
