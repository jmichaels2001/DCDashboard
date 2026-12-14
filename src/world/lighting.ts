// Time of day, done with two small GLSL filters.
//   grade: colour grade for the hour, drifting cloud shadows by day, and a soft vignette.
//   glow:  the scene's night mirror (lit windows, lamps) with a bloom, added on top after dark.
// "live" follows the clock in Washington; the other phases pin one look.

import { Filter, GlProgram, type Container } from 'pixi.js';

export type Phase = 'live' | 'day' | 'sunset' | 'night';

type Look = { tint: number[]; lift: number[]; sat: number; clouds: number; night: number };
const LOOKS: Record<Exclude<Phase, 'live'>, Look> = {
  day:    { tint: [1.03, 1.01, 0.97], lift: [0, 0, 0],          sat: 1.12, clouds: 1,   night: 0 },
  sunset: { tint: [1.06, 0.88, 0.8],  lift: [0.03, 0, 0.03],    sat: 1.1,  clouds: 0.4, night: 0.55 },
  night:  { tint: [0.34, 0.42, 0.7],  lift: [0.01, 0.02, 0.06], sat: 0.75, clouds: 0,   night: 1 },
};
// Washington hour -> look, blended in between.
const DAY: [number, keyof typeof LOOKS][] = [[0, 'night'], [6, 'night'], [7.2, 'sunset'], [8.3, 'day'], [15.8, 'day'], [16.9, 'sunset'], [18, 'night'], [24, 'night']];

const mix = (a: Look, b: Look, t: number): Look => {
  const l = (x: number, y: number) => x + (y - x) * t;
  return { tint: a.tint.map((v, i) => l(v, b.tint[i])), lift: a.lift.map((v, i) => l(v, b.lift[i])), sat: l(a.sat, b.sat), clouds: l(a.clouds, b.clouds), night: l(a.night, b.night) };
};

function hourInDC() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return get('hour') + get('minute') / 60;
}

export function lookFor(phase: Phase): Look {
  if (phase !== 'live') return LOOKS[phase];
  const h = hourInDC();
  const i = DAY.findIndex(([at]) => at > h);
  const [a, la] = DAY[i - 1], [b, lb] = DAY[i];
  return mix(LOOKS[la], LOOKS[lb], (h - a) / (b - a));
}

// Pixi's standard filter vertex shader.
const vertex = /* glsl */ `
in vec2 aPosition;
out vec2 vTextureCoord;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform vec4 uOutputTexture;
void main(void) {
  vec2 p = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  p.x = p.x * (2.0 / uOutputTexture.x) - 1.0;
  p.y = p.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  gl_Position = vec4(p, 0.0, 1.0);
  vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);
}`;

const gradeFragment = /* glsl */ `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform vec3 uTint;
uniform vec3 uLift;
uniform float uSat;
uniform float uClouds;
uniform float uTime;
uniform vec3 uCam;        // world offset (x, y) and zoom

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

void main(void) {
  vec4 c = texture(uTexture, vTextureCoord);
  vec2 uv = vTextureCoord / (uOutputFrame.zw * uInputSize.zw);          // 0..1 across the screen
  vec2 world = (uv * uOutputFrame.zw + uOutputFrame.xy - uCam.xy) / uCam.z;
  float cloud = smoothstep(0.52, 0.72, fbm(world / 220.0 + vec2(uTime * 0.0012, uTime * 0.0005)));
  c.rgb *= 1.0 - cloud * 0.18 * uClouds;
  float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  c.rgb = mix(vec3(lum), c.rgb, uSat) * uTint + uLift * c.a;
  float d = distance(uv, vec2(0.5));
  c.rgb *= 1.0 - smoothstep(0.42, 0.9, d) * 0.38;
  finalColor = c;
}`;

const glowFragment = /* glsl */ `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform highp vec4 uInputSize;
uniform float uStrength;

void main(void) {
  vec4 c = texture(uTexture, vTextureCoord);
  vec3 bloom = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 0.5236;
    for (float r = 2.0; r <= 8.0; r += 3.0) bloom += texture(uTexture, vTextureCoord + vec2(cos(a), sin(a)) * r * uInputSize.zw).rgb;
  }
  finalColor = vec4((c.rgb + bloom / 36.0 * 1.6) * uStrength, 0.0);
}`;

export function lighting() {
  const grade = new Filter({
    glProgram: GlProgram.from({ vertex, fragment: gradeFragment, name: 'grade' }),
    resources: { u: {
      uTint: { value: new Float32Array(3), type: 'vec3<f32>' }, uLift: { value: new Float32Array(3), type: 'vec3<f32>' },
      uSat: { value: 1, type: 'f32' }, uClouds: { value: 1, type: 'f32' }, uTime: { value: 0, type: 'f32' },
      uCam: { value: new Float32Array([0, 0, 1]), type: 'vec3<f32>' },
    } },
    resolution: 'inherit',
  });
  const glow = new Filter({
    glProgram: GlProgram.from({ vertex, fragment: glowFragment, name: 'glow' }),
    resources: { u: { uStrength: { value: 0, type: 'f32' } } },
    resolution: 'inherit',
    blendMode: 'add',
  });

  let phase: Phase = 'live', look = lookFor(phase), sinceCheck = 0;
  return {
    grade, glow,
    get phase() { return phase; },
    set phase(p: Phase) { phase = p; look = lookFor(p); },
    // Call every frame with the world container, so clouds stick to the ground as you pan.
    tick(dt: number, t: number, world: Container, night: Container) {
      if ((sinceCheck += dt) > 600) { sinceCheck = 0; look = lookFor(phase); }   // re-read the clock every ~10 s
      const u = grade.resources.u.uniforms;
      u.uTint.set(look.tint); u.uLift.set(look.lift);
      u.uSat = look.sat; u.uClouds = look.clouds; u.uTime = t;
      u.uCam.set([world.x, world.y, world.scale.x]);
      glow.resources.u.uniforms.uStrength = look.night;
      night.visible = look.night > 0.02;
      night.position.copyFrom(world.position); night.scale.copyFrom(world.scale);
    },
  };
}
