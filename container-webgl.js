(() => {
  const canvas = document.querySelector('[data-container-webgl]');
  const stage = canvas?.closest('.hero-art');
  const hero = canvas?.closest('.hero');
  if (!canvas || !stage || !hero) return;

  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' })
    || canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return;

  const vertexSource = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec3 aColor;
    uniform mat4 uMvp;
    uniform mat4 uModel;
    varying vec3 vPosition;
    varying vec3 vNormal;
    varying vec3 vColor;
    void main() {
      vec4 worldPosition = uModel * vec4(aPosition, 1.0);
      vPosition = aPosition;
      vNormal = mat3(uModel) * aNormal;
      vColor = aColor;
      gl_Position = uMvp * vec4(aPosition, 1.0);
    }
  `;
  const fragmentSource = `
    precision mediump float;
    uniform float uTime;
    varying vec3 vPosition;
    varying vec3 vNormal;
    varying vec3 vColor;
    void main() {
      vec3 normal = normalize(vNormal);
      vec3 light = normalize(vec3(-0.48, 0.72, 0.82));
      float diffuse = max(dot(normal, light), 0.0);
      float rib = 0.94 + 0.06 * cos(vPosition.x * 48.0);
      float sweep = pow(max(0.0, 1.0 - abs(fract((vPosition.x + uTime * 0.19) * 0.29) - 0.5) * 8.0), 12.0);
      float rim = pow(1.0 - max(dot(normal, vec3(0.0, 0.0, 1.0)), 0.0), 2.1);
      float sidePanel = step(1.54, abs(vPosition.x));
      float doorRidges = 0.92 + 0.08 * cos(vPosition.z * 25.0);
      float doorSeam = 1.0 - smoothstep(0.012, 0.025, abs(vPosition.z));
      vec3 color = vColor * (0.34 + diffuse * 0.76) * rib;
      color *= mix(1.0, doorRidges, sidePanel);
      color += vec3(0.16, 0.58, 0.62) * sidePanel * doorSeam * 0.28;
      color += vec3(0.18, 0.86, 0.81) * (sweep * 0.15 + rim * 0.08);
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message || 'Unable to compile the container scene.');
    }
    return shader;
  };

  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    console.warn('PowerCore 3D container fallback enabled.', error);
    return;
  }

  const vertices = [];
  const indices = [];
  const normalize = (x, y, z) => {
    const length = Math.hypot(x, y, z) || 1;
    return [x / length, y / length, z / length];
  };
  const addGrid = (columns, rows, point) => {
    const first = vertices.length / 9;
    for (let row = 0; row <= rows; row += 1) {
      for (let column = 0; column <= columns; column += 1) {
        const vertex = point(column / columns, row / rows);
        vertices.push(...vertex.position, ...vertex.normal, ...vertex.color);
      }
    }
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const a = first + row * (columns + 1) + column;
        const b = a + 1;
        const c = a + columns + 1;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
  };

  const width = 3.15;
  const height = 1.52;
  const depth = 1.12;
  const amplitude = 0.025;
  const frequency = 25;
  const colors = {
    front: [0.05, 0.52, 0.61],
    side: [0.07, 0.38, 0.48],
    roof: [0.28, 0.74, 0.69],
    shadow: [0.025, 0.17, 0.25]
  };

  const corrugatedFront = (back = false) => (u, v) => {
    const x = (u - 0.5) * width;
    const angle = x * frequency;
    const bump = Math.sin(angle) * amplitude;
    const slope = Math.cos(angle) * amplitude * frequency;
    const sign = back ? -1 : 1;
    return {
      position: [x, (v - 0.5) * height, sign * (depth / 2 + bump)],
      normal: normalize(-slope * sign, 0, sign),
      color: back ? colors.shadow : colors.front
    };
  };
  addGrid(48, 3, corrugatedFront(false));
  addGrid(48, 3, corrugatedFront(true));

  const corrugatedSide = (right = false) => (u, v) => {
    const z = (u - 0.5) * depth;
    const angle = z * frequency;
    const bump = Math.sin(angle) * amplitude;
    const slope = Math.cos(angle) * amplitude * frequency;
    const sign = right ? 1 : -1;
    return {
      position: [sign * (width / 2 + bump), (v - 0.5) * height, z],
      normal: normalize(sign, 0, -slope),
      color: right ? colors.side : colors.shadow
    };
  };
  addGrid(22, 3, corrugatedSide(true));
  addGrid(22, 3, corrugatedSide(false));
  addGrid(32, 12, (u, v) => ({
    position: [(u - 0.5) * width, height / 2, (v - 0.5) * depth],
    normal: [0, 1, 0], color: colors.roof
  }));
  addGrid(32, 12, (u, v) => ({
    position: [(u - 0.5) * width, -height / 2, (v - 0.5) * depth],
    normal: [0, -1, 0], color: colors.shadow
  }));

  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

  const attribute = (name, size, offset) => {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 9 * 4, offset * 4);
  };
  const mvpLocation = gl.getUniformLocation(program, 'uMvp');
  const modelLocation = gl.getUniformLocation(program, 'uModel');
  const timeLocation = gl.getUniformLocation(program, 'uTime');

  const identity = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const multiply = (a, b) => {
    const out = new Float32Array(16);
    for (let column = 0; column < 4; column += 1) {
      for (let row = 0; row < 4; row += 1) {
        out[column * 4 + row] = a[row] * b[column * 4]
          + a[4 + row] * b[column * 4 + 1]
          + a[8 + row] * b[column * 4 + 2]
          + a[12 + row] * b[column * 4 + 3];
      }
    }
    return out;
  };
  const translation = (x, y, z) => {
    const matrix = identity();
    matrix[12] = x; matrix[13] = y; matrix[14] = z;
    return matrix;
  };
  const rotateX = (angle) => {
    const matrix = identity();
    const c = Math.cos(angle); const s = Math.sin(angle);
    matrix[5] = c; matrix[6] = s; matrix[9] = -s; matrix[10] = c;
    return matrix;
  };
  const rotateY = (angle) => {
    const matrix = identity();
    const c = Math.cos(angle); const s = Math.sin(angle);
    matrix[0] = c; matrix[2] = -s; matrix[8] = s; matrix[10] = c;
    return matrix;
  };
  const scale = (x, y, z) => {
    const matrix = identity();
    matrix[0] = x; matrix[5] = y; matrix[10] = z;
    return matrix;
  };
  const perspective = (fov, aspect, near, far) => {
    const f = 1 / Math.tan(fov / 2);
    const range = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * range, -1,
      0, 0, 2 * far * near * range, 0
    ]);
  };

  gl.useProgram(program);
  attribute('aPosition', 3, 0);
  attribute('aNormal', 3, 3);
  attribute('aColor', 3, 6);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true;
  let frame = 0;
  let resizeObserver;
  let pointerX = 0;
  let pointerY = 0;
  let yaw = -0.76;
  let pitch = 0.24;
  let targetYaw = yaw;
  let targetPitch = pitch;
  let lastTime = 0;
  const startTime = performance.now();

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const widthPx = Math.round(rect.width * ratio);
    const heightPx = Math.round(rect.height * ratio);
    if (canvas.width !== widthPx || canvas.height !== heightPx) {
      canvas.width = widthPx;
      canvas.height = heightPx;
      gl.viewport(0, 0, widthPx, heightPx);
    }
  };

  const draw = (time) => {
    frame = 0;
    if (!visible || document.hidden) return;
    const elapsed = reducedMotion.matches ? 0 : (time - startTime) / 1000;
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0.016;
    lastTime = time;
    const damping = reducedMotion.matches ? 1 : 1 - Math.exp(-delta * 4.5);
    yaw += (targetYaw - yaw) * damping;
    pitch += (targetPitch - pitch) * damping;
    resize();
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const aspect = canvas.width / Math.max(canvas.height, 1);
    const portrait = aspect < 0.9;
    const projection = perspective(portrait ? 1.12 : 0.66, aspect, 0.1, 100);
    const modelScale = portrait ? 0.7 : 0.95;
    const model = multiply(multiply(rotateY(yaw), rotateX(pitch)), scale(modelScale, modelScale, modelScale));
    const modelView = multiply(translation(0, -0.05, portrait ? -4.4 : -5.15), model);
    const mvp = multiply(projection, modelView);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    attribute('aPosition', 3, 0);
    attribute('aNormal', 3, 3);
    attribute('aColor', 3, 6);
    gl.uniformMatrix4fv(mvpLocation, false, mvp);
    gl.uniformMatrix4fv(modelLocation, false, model);
    gl.uniform1f(timeLocation, elapsed);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    if (!reducedMotion.matches) frame = window.requestAnimationFrame(draw);
  };

  const requestDraw = () => {
    if (!frame && visible && !document.hidden) frame = window.requestAnimationFrame(draw);
  };
  const updatePointer = (event) => {
    if (reducedMotion.matches) return;
    const bounds = stage.getBoundingClientRect();
    pointerX = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    pointerY = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
    targetYaw = -0.76 + pointerX * 0.18;
    targetPitch = 0.24 - pointerY * 0.12;
    requestDraw();
  };
  stage.addEventListener('pointermove', updatePointer, { passive: true });
  stage.addEventListener('pointerleave', () => {
    pointerX = 0; pointerY = 0;
    targetYaw = -0.76; targetPitch = 0.24;
    requestDraw();
  }, { passive: true });
  window.addEventListener('resize', requestDraw, { passive: true });
  document.addEventListener('visibilitychange', requestDraw);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) requestDraw();
      else if (frame) { window.cancelAnimationFrame(frame); frame = 0; lastTime = 0; }
    }, { threshold: 0.01 });
    observer.observe(stage);
  }
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(requestDraw);
    resizeObserver.observe(stage);
  }

  stage.classList.add('webgl-ready');
  requestDraw();
})();
