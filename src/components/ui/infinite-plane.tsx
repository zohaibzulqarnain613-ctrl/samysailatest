"use client";

import React, { FC, useRef, useEffect, useState } from "react";
import { whenPageIdle } from "@/lib/when-page-idle";

export interface InfinitePlaneBgProps {
  /** Height of the infinite plane in world units */
  planeHeight?: number;
  /** Epsilon threshold for raymarch (distance hit test) */
  epsilon?: number;
  /** Animation speed multiplier */
  speed?: number;
  /** Additional container CSS classes */
  className?: string;
  /** ARIA label for accessibility */
  ariaLabel?: string;
}

const raymarchedSceneShader = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2  u_resolution;
uniform float u_planeHeight;
uniform float u_epsilon;
uniform float u_speed;

out vec4 fragColor;

// Signed‐distance function for an infinite plane at height h
float sdPlane(vec3 p, float h) {
  return p.y - h;
}

// Scene SDF: only the plane
float mapScene(vec3 p) {
  return sdPlane(p, u_planeHeight);
}

// Estimate normal via gradient
vec3 calcNormal(vec3 p) {
  vec2 e = vec2(u_epsilon, 0.0);
  return normalize(vec3(
    mapScene(p + e.xyy) - mapScene(p - e.xyy),
    mapScene(p + e.yxy) - mapScene(p - e.yxy),
    mapScene(p + e.yyx) - mapScene(p - e.yyx)
  ));
}

// Raymarch loop
float rayMarch(vec3 ro, vec3 rd) {
  float d = 0.0;
  for (int i = 0; i < 100; i++) {
    vec3 p = ro + rd * d;
    float dist = mapScene(p);
    if (dist < u_epsilon || d > 20.0) break;
    d += dist;
  }
  return d;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / u_resolution.y;
  vec3 ro = vec3(0.0, u_planeHeight + 1.5, -1.5) * u_speed;
  vec3 rd = normalize(vec3(uv, 1.0));

  float d = rayMarch(ro, rd);
  vec3 color = vec3(0.0);

  if (d < 20.0) {
    vec3 p = ro + rd * d;
    vec3 n = calcNormal(p);
    vec3 lightDir = normalize(vec3(1.0, 1.0, -1.0));
    float diff = max(dot(n, lightDir), 0.0);

    // Moving checkered pattern
    float check = mod(floor(p.x) + floor(p.z - u_time * u_speed), 2.0);
    vec3 mat = mix(vec3(0.2), vec3(0.6), check);

    color = mat * diff;
  }

  fragColor = vec4(color, 1.0);
}
`;

const InfinitePlaneBg: FC<InfinitePlaneBgProps> = ({
  planeHeight = 0,
  epsilon = 0.001,
  speed = 1,
  className = "",
  ariaLabel = "Infinite plane shader background",
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  // Start the shader only once the page has loaded and gone idle, so it never
  // competes with the headline's first paint; it then fades in.
  const [started, setStarted] = useState(false);

  useEffect(() => whenPageIdle(() => setStarted(true), { minDelay: 600 }), []);

  useEffect(() => {
    if (!started) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2");
    if (!gl) {
      setError("WebGL2 not supported in this browser.");
      return;
    }

    const compileShader = (type: GLenum, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        setError("Shader compile error (see console).");
        return null;
      }
      return sh;
    };

    const vsSrc = `#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;
    const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl.FRAGMENT_SHADER, raymarchedSceneShader);
    if (!vs || !fs) return;

    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      setError("Program link error (see console).");
      return;
    }

    const posLoc   = gl.getAttribLocation(program, "a_position");
    const resLoc   = gl.getUniformLocation(program, "u_resolution")!;
    const timeLoc  = gl.getUniformLocation(program, "u_time")!;
    const planeLoc = gl.getUniformLocation(program, "u_planeHeight")!;
    const epsLoc   = gl.getUniformLocation(program, "u_epsilon")!;
    const speedLoc = gl.getUniformLocation(program, "u_speed")!;

    const quad = new Float32Array([-1, -1,  1, -1,  -1, 1,  1, 1]);
    const buf  = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    // Ray-marching cost scales with pixel count. Render the background at a
    // reduced internal resolution (CSS scales it up — it's a soft background,
    // so it looks the same) and at 30fps on phones.
    const isPhone = window.innerWidth < 768;
    const renderScale = isPhone ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    const minFrameMs = isPhone ? 1000 / 30 : 0;

    const resize = () => {
      canvas.width  = Math.max(1, Math.round(canvas.clientWidth  * renderScale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * renderScale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    window.addEventListener("resize", resize);
    resize();

    let rafId = 0;
    let lastFrame = 0;
    let onScreen = true;
    const render = (t: number) => {
      rafId = 0;
      if (minFrameMs && t - lastFrame < minFrameMs) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastFrame = t;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);

      gl.enableVertexAttribArray(posLoc);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, t * 0.001);
      gl.uniform1f(planeLoc, planeHeight);
      gl.uniform1f(epsLoc, epsilon);
      gl.uniform1f(speedLoc, speed);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (onScreen && !document.hidden) rafId = requestAnimationFrame(render);
    };

    // Only animate while visible (tab in front and canvas on screen).
    const sync = () => {
      const shouldRun = onScreen && !document.hidden;
      if (shouldRun && !rafId) rafId = requestAnimationFrame(render);
      if (!shouldRun && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", sync);
      io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [planeHeight, epsilon, speed, started]);

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={`relative w-full h-full overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        className={`block w-full h-full transition-opacity duration-700 ${started ? "opacity-100" : "opacity-0"}`}
      />
      {error && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center text-white font-mono text-sm p-4">
          {error}
        </div>
      )}
    </div>
  );
};

export default InfinitePlaneBg;
