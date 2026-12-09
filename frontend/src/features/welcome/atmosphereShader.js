/* Módulo de shader exportado de Figma ("Inbest · Atmospheres"); se conserva tal cual */
// Property metadata is only used in Figma Design, so this is a no-op.
function defineProperties(
  _component,
  _properties,
) {}

export default function Atmospheres() { }
export function setup(device, frame) {
    var code = `diagnostic(off,derivative_uniformity);
struct Uniforms {
  base: vec4f,
  mid: vec4f,
  light: vec4f,
  controls: vec4f,
  geometry: vec4f,
};
@group(0) @binding(0) var<uniform> u: Uniforms;
struct VertexIn { @location(0) pos: vec2f, @location(1) uv: vec2f };
struct VertexOut { @builtin(position) position: vec4f, @location(0) uv: vec2f };
@vertex fn vs_main(v: VertexIn) -> VertexOut {
  var o: VertexOut;
  o.position = vec4f(v.pos, 0.0, 1.0);
  o.uv = v.uv;
  return o;
}
fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
fn noise(p: vec2f) -> f32 {
  let cell = floor(p);
  let local = fract(p);
  let ease = local * local * (3.0 - 2.0 * local);
  return mix(mix(hash(cell), hash(cell + vec2f(1.0,0.0)), ease.x),
             mix(hash(cell + vec2f(0.0,1.0)), hash(cell + vec2f(1.0,1.0)), ease.x), ease.y);
}
fn fbm(p: vec2f) -> f32 {
  var q = p;
  var value = 0.0;
  var weight = 0.53;
  for (var i = 0; i < 4; i = i + 1) {
    value += noise(q) * weight;
    q = vec2f(q.x * 1.62 - q.y * 1.17, q.x * 1.17 + q.y * 1.62) + vec2f(8.3,2.7);
    weight *= 0.48;
  }
  return value;
}
@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let style = u.controls.x;
  let scale = u.controls.y;
  let warp = u.controls.z;
  let grain = u.controls.w;
  let phase = u.geometry.z;
  let aspect = u.geometry.x / max(u.geometry.y, 1.0);
  let p = vec2f((uv.x - 0.5) * aspect, uv.y - 0.5);
  let q = p * scale + vec2f(phase * 0.47, phase * 0.23);
  let fog = fbm(q * 2.1 + vec2f(3.4, 7.9));
  var c = u.base.rgb;
  if (style < 0.5) {
    let flow = fbm(q * 1.5 + vec2f(fog * warp * 1.7, fog * warp * 2.5));
    let curtain = 0.5 + 0.5 * sin((q.x * 1.6 + q.y * 0.8 + flow * warp * 2.5) * 4.0);
    let bloom = exp(-dot((p - vec2f(0.34,0.14)) * vec2f(0.85,1.1), (p - vec2f(0.34,0.14)) * vec2f(0.85,1.1)) * 2.6);
    c = mix(u.base.rgb, u.mid.rgb, clamp(flow * 1.25 + curtain * bloom * 0.3,0.0,1.0));
    c = mix(c, u.light.rgb, pow(curtain, 3.0) * bloom * 0.64);
    c = mix(c, u.base.rgb, smoothstep(0.4,1.15,1.0 - uv.x) * 0.3);
  } else if (style < 1.5) {
    let center = vec2f(0.35,0.14);
    let d = length((p - center) * vec2f(0.9,1.1));
    let elevation = d + (fog - 0.45) * warp * 0.36;
    let repeatLine = abs(fract(elevation * scale * 12.0 + phase) - 0.5);
    let aa = max(fwidth(elevation * scale * 12.0),0.001);
    let line = 1.0 - smoothstep(0.014,0.014 + aa,repeatLine);
    let halo = exp(-d * d * 2.8);
    c = mix(u.base.rgb, u.mid.rgb, halo * 0.7 + fog * 0.08);
    c = mix(c,u.light.rgb,line * (0.12 + halo * 0.28));
    let ridge = pow(max(0.0,cos(elevation * 8.0 - 0.8)),10.0) * halo;
    c = mix(c,u.mid.rgb,ridge * 0.35);
  } else if (style < 2.5) {
    let slope = q.y * 1.4 + q.x * 0.68 + sin(q.x * 2.2 + phase) * 0.44 * warp;
    let dune = 0.5 + 0.5 * sin(slope * 4.4 + fog * warp);
    let dune2 = 0.5 + 0.5 * sin(slope * 4.4 + fog * warp + 0.5);
    c = mix(u.base.rgb,u.mid.rgb,smoothstep(0.2,0.96,dune) * 0.86);
    c = mix(c,u.light.rgb,pow(dune2,5.0) * 0.66);
    let haze = exp(-length(p - vec2f(-0.65,-0.38)) * 1.6);
    c = mix(c,u.base.rgb,haze * 0.6);
  } else if (style < 3.5) {
    let fold = q.x * 1.6 + q.y * 0.82 + sin(q.y * 2.8 + phase) * warp * 0.52 + fog * 0.28;
    let wave = 0.5 + 0.5 * sin(fold * 7.5);
    let gleam = pow(wave,14.0);
    c = mix(u.base.rgb,u.mid.rgb,pow(wave,0.65) * 0.88);
    c = mix(c,u.light.rgb,gleam * 0.82);
    let shade = 0.78 + 0.22 * smoothstep(-0.7,0.8,p.x + p.y);
    c *= shade;
  } else if (style < 4.5) {
    let center = vec2f(0.29,0.10);
    let d = length((p-center) * vec2f(0.92,1.0));
    let orb = exp(-d * d * scale * 7.5);
    let outer = exp(-d * d * scale * 1.9);
    let ring = exp(-pow((d - 0.42) * 7.5,2.0));
    c = mix(u.base.rgb,u.mid.rgb,outer * 0.83);
    c = mix(c,u.light.rgb,orb * 0.91);
    c = mix(c,u.light.rgb,ring * warp * 0.13);
    c += vec3f((fog-0.5) * 0.02);
  } else {
    let refractX = sin((q.y + fog * warp * 0.6) * 8.0 + phase);
    let refractY = cos((q.x - fog * warp * 0.4) * 6.5 - phase * 0.3);
    let refraction = refractX * refractY;
    let caustic = pow(1.0 - abs(refraction),7.0);
    let tint = smoothstep(-0.6,0.7,refraction);
    c = mix(u.base.rgb,u.mid.rgb,tint * 0.71);
    c = mix(c,u.light.rgb,caustic * 0.7);
    let frost = exp(-dot(p-vec2f(-0.4,-0.35),p-vec2f(-0.4,-0.35)) * 2.2);
    c = mix(c,u.light.rgb,frost * 0.35);
  }
  let speck = (hash(uv * u.geometry.xy + vec2f(31.7,83.4)) - 0.5) * grain;
  c = clamp(c + vec3f(speck),vec3f(0.0),vec3f(1.0));
  return vec4f(c,1.0);
}
`;
    frame.state.module = device.createShaderModule({ code });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.uniforms = device.createBuffer({ size: 80, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    frame.state.quad = device.createBuffer({ size: 96, usage: GPUBufferUsage.VERTEX, mappedAtCreation: true });
    new Float32Array(frame.state.quad.getMappedRange()).set([-1, -1, 0, 1, 1, -1, 1, 1, -1, 1, 0, 0, -1, 1, 0, 0, 1, -1, 1, 1, 1, 1, 1, 0]);
    frame.state.quad.unmap();
}
export function render(device, frame) {
    var p = frame.params || {};
    var base = p.baseColor || { r: 0.025, g: 0.12, b: 0.105, a: 1 };
    var mid = p.midColor || { r: 0.035, g: 0.43, b: 0.34, a: 1 };
    var light = p.highlightColor || { r: 0.73, g: 0.94, b: 0.52, a: 1 };
    function num(value, fallback) { return Number.isFinite(Number(value)) ? Number(value) : fallback; }
    device.queue.writeBuffer(frame.state.uniforms, 0, new Float32Array([
        num(base.r, 0.025), num(base.g, 0.12), num(base.b, 0.105), 1,
        num(mid.r, 0.035), num(mid.g, 0.43), num(mid.b, 0.34), 1,
        num(light.r, 0.73), num(light.g, 0.94), num(light.b, 0.52), 1,
        num(p.style, 0), num(p.scale, 1), num(p.warp, 1), num(p.grain, 0.024),
        frame.output.width, frame.output.height, num(p.phase, 0), 0
    ]));
    if (frame.state.pipelineFormat !== frame.output.format) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: "auto",
            vertex: { module: frame.state.module, entryPoint: "vs_main", buffers: [{ arrayStride: 16, attributes: [{ shaderLocation: 0, format: "float32x2", offset: 0 }, { shaderLocation: 1, format: "float32x2", offset: 8 }] }] },
            fragment: { module: frame.state.module, entryPoint: "fs_main", targets: [{ format: frame.output.format }] },
            primitive: { topology: "triangle-list" }
        });
        frame.state.pipelineFormat = frame.output.format;
    }
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({ colorAttachments: [{ view: frame.output.createView(), loadOp: "clear", clearValue: { r: 0, g: 0, b: 0, a: 0 }, storeOp: "store" }] });
    pass.setPipeline(frame.state.pipeline);
    pass.setBindGroup(0, device.createBindGroup({ layout: frame.state.pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: frame.state.uniforms } }] }));
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
defineProperties(Atmospheres, {
    style: { type: "number", label: "Style · 0 Aurora / 1 Contour / 2 Dune / 3 Silk / 4 Bloom / 5 Prism", defaultValue: 0, min: 0, max: 5, step: 1, control: "slider" },
    baseColor: { type: "color", label: "Base", defaultValue: { r: 0.025, g: 0.12, b: 0.105, a: 1 } },
    midColor: { type: "color", label: "Midtone", defaultValue: { r: 0.035, g: 0.43, b: 0.34, a: 1 } },
    highlightColor: { type: "color", label: "Light", defaultValue: { r: 0.73, g: 0.94, b: 0.52, a: 1 } },
    scale: { type: "number", label: "Scale", defaultValue: 1, min: 0.3, max: 3, step: 0.05, control: "slider" },
    warp: { type: "number", label: "Flow", defaultValue: 1, min: 0, max: 2, step: 0.05, control: "slider" },
    grain: { type: "number", label: "Grain", defaultValue: 0.024, min: 0, max: 0.12, step: 0.002, control: "slider" },
    phase: { type: "number", label: "Composition", defaultValue: 0, min: 0, max: 6.28, step: 0.05, control: "slider" }
});

export const manifest = {
  "isAnimated": false,
  "name": "Inbest · Atmospheres",
  "usesMouse": false,
  "version": 2
}
