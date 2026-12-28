import { mesh, STRIDE } from './mesh.js';

// Paints boxes with WebGL2. Returns null where the browser has none.
const VERTEX = `#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 center;
layout(location=3) in vec3 dims;
layout(location=4) in vec3 rgb;
layout(location=5) in vec2 rot;
out vec3 tint;
out vec3 world;
void main(){
  mat2 r=mat2(rot.x,rot.y,-rot.y,rot.x);
  vec3 v=p*dims;
  v.xz=r*v.xz;
  v+=center;world=v;
  vec3 n=normal;n.xz=r*n.xz;
  float w=1.-(.8*v.z+.6*v.y)/1130.;
  gl_Position=vec4(v.x/225.,(.8*v.y-.6*v.z)/400.,w-.78,w);
  float lighting=.52+.57*max(0.,dot(n,vec3(-.48,.79,-.36)))+.14*max(0.,n.x);
  tint=rgb*lighting+vec3(.014,.028,.052)*max(0.,n.z);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec3 tint;
in vec3 world;
out vec4 color;
void main(){
  float fog=clamp((-world.z-155.)*.00054,0.,.59);
  color=vec4(mix(tint,vec3(.35,.52,.62),fog),1.);
}`;

export function webglPainter(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
  for (const [slot, offset] of [[0, 0], [1, 12]]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 24, offset);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [slot, size, offset] of [[2, 3, 0], [3, 3, 12], [4, 3, 24], [5, 2, 36]]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, STRIDE * 4, offset);
    gl.vertexAttribDivisor(slot, 1);
  }
  return {
    lost: () => gl.isContextLost(),
    paint(boxes) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(boxes), gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 6, boxes.length / STRIDE);
    }
  };
}
