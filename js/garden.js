import * as T from '../vendor/three.module.min.js';
import { backdrop } from './backdrop.js';

const { sin, cos, PI } = Math;

// Parametric sheets. Reuse buffers as the plant grows and bends.
function sheet(parent, cols, rows, material, sample) {
  const geo = new T.PlaneGeometry(1, 1, cols, rows);
  const mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;
  parent.add(mesh);
  mesh.shape = (fn) => {
    const p = geo.attributes.position;
    for (let j = 0, k = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) p.setXYZ(k++, ...fn(i / cols, j / rows));
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  if (sample) mesh.shape(sample);
  return mesh;
}

// Thin tissue transmits warm light. Veins follow the petal's own UVs.
function tissue(petal) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: petal ? { PETAL: 1 } : {},
    vertexShader: `
      varying vec2 st;
      varying vec3 n;
      void main(){
        st=vec2(uv.x,1.-uv.y);
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 n;
      void main(){
        vec3 N=normalize(n);
        if(N.z<0.) N=-N;
        float u=st.x, v=st.y;
        float edge=abs(2.*u-1.);
        float light=dot(N,normalize(vec3(-.84,.46,.32)));
        float rim=pow(1.-abs(N.z),3.);
        float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
        float a=u*183.+sin(v*4.+u*22.)*.8;
        float veins=sin(a)*.011+sin(a*2.7)*.011+sin(a*.37)*.012;
        #ifdef PETAL
          float t=clamp(v*.92+light*.29+veins,0.,1.);
          vec3 col=mix(vec3(.48,.025,.135),vec3(1.,.21,.31),smoothstep(.0,.54,t));
          col=mix(col,vec3(1.,.61,.44),smoothstep(.48,1.,t));
          col+=vec3(.4,.26,.09)*rim+veins;
          col=mix(col,vec3(1.,.92,.68),.85*pow(max(v,edge),32.));
          col=mix(vec3(.96,.64,.26),col,smoothstep(.0,.15,v));
        #else
          float t=clamp(.24+light*.46+v*.45+veins,0.,1.);
          vec3 col=mix(vec3(.034,.15,.10),vec3(.38,.60,.21),t);
          col+=vec3(.41,.37,.09)*pow(t,5.)+vec3(.31,.28,.08)*pow(edge,24.);
          col+=.09*exp(-abs(u-.5)*140.)+veins;
          col*=.52+.48*smoothstep(0.,.4,v);
        #endif
        gl_FragColor=vec4(col+(grain-.5)*.022,1.);
      }`,
  });
}

function flowerHead(parent) {
  const head = new T.Group();
  parent.add(head);
  const pink = tissue(true);
  for (let i = 0; i < 6; i++) {
    const outer = i % 2 === 0;
    const petal = sheet(head, 44, 40, pink, (u, v) => {
      const x = u * 2 - 1;
      const angle = x * (1.04 - 0.3 * v) + 0.19 * v;
      const y = v * (0.94 - 0.21 * x * x - 0.13 * x ** 8 + 0.032 * sin(i * 7) + 0.014 * sin(7 * x + i));
      const radius =
        (outer ? 0.46 : 0.39) *
        Math.sqrt(1 - (1 - v) ** 6) *
        (1 - 0.19 * v * v + 0.13 * v ** 9 + 0.023 * x + 0.017 * sin(13 * x + i));
      return [radius * sin(angle), y, radius * cos(angle)];
    });
    petal.rotation.order = 'YXZ';
    petal.rotation.y = (i * PI) / 3 - 0.35;
  }
  return head;
}

function stalk(parent) {
  const mesh = sheet(parent, 20, 18, new T.MeshStandardMaterial({ color: 0x91ad42, side: T.DoubleSide }));
  const face = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: 0xfbf5ac }));
  parent.add(face);
  const core = new T.Mesh(new T.CircleGeometry(0.65, 32), new T.MeshBasicMaterial({ color: 0x9ca653 }));
  core.position.z = 0.1;
  face.add(core);
  return (points, width, start, end, angle) => {
    mesh.shape((u, v) => {
      const k = Math.round(v * (points.length - 1));
      const p = points[k];
      const r = width * (0.55 - 0.21 * (start + v * (end - start)));
      const z = sin(u * 2 * PI);
      const x = cos(u * 2 * PI) * r;
      const cut = (v === 0 && start > 0) || (v === 1 && end < 1);
      const slope = cut ? T.MathUtils.clamp(Math.tan(angle), -2, 2) : 0;
      return [p.x + x, -p.y - x * slope, r * z];
    });
    face.visible = start > 0 || end < 1;
    if (face.visible) {
      const p = start > 0 ? points[0] : points.at(-1);
      const r = width * (0.55 - 0.21 * (start || end));
      face.position.set(p.x, -p.y, r + 1);
      face.rotation.z = -Math.atan(T.MathUtils.clamp(Math.tan(angle), -2, 2));
      face.scale.set(r / Math.cos(face.rotation.z), r * 0.41, 1);
    }
  };
}

function createPlant(scene) {
  const root = new T.Group(),
    top = new T.Group();
  scene.add(root, top);
  const flyingStem = new T.Group();
  top.add(flyingStem);
  const lower = stalk(root),
    upper = stalk(flyingStem);
  const head = flowerHead(top);
  const green = tissue(false);
  const leaves = [
    [-0.79, 1.37, 0.04],
    [0.81, 1.68, 0.06],
    [0.95, 0.68, 0.025],
    [-0.84, 0.62, 0.025],
  ].map(([dx, dy, t], i) => {
    const mesh = sheet(root, 24, 44, green, (u, v) => {
      const s = u * 2 - 1;
      const width = 0.146 * sin(v * PI) ** 0.78 * s;
      const twist = 2.1 * v - 0.52 + i * 0.1;
      const x = dx * (v + 0.09 * sin(2 * PI * v) - 0.04 * sin(PI * v)) + width * cos(twist);
      const y = dy * (v + 0.065 * sin(PI * v)) - width * dx * (0.8 + 0.2 * cos(twist));
      const z = 0.12 * sin(v * 5 + i) + width * sin(twist) + Math.abs(width) * 0.52;
      return [x, y, z];
    });
    return { mesh, t };
  });
  function draw(f, p) {
    root.visible = !!f;
    top.visible = !!p || f?.state === 'alive';
    if (f) {
      const end = f.stubT ?? 1;
      const pts = end === 1 ? f.pts : f.pts.map((_, i) => f.pointAt((end * i) / (f.pts.length - 1)));
      lower(pts, f.width, 0, end, f.cutAngle);
      for (const { mesh, t } of leaves) {
        mesh.visible = t <= end;
        const b = f.pointAt(t);
        mesh.position.set(b.x, -b.y, -f.width * 0.4);
        mesh.scale.setScalar(f.headSize * f.grown);
        mesh.rotation.z = -f.dirAngle(t) - PI / 2;
      }
    }
    if (top.visible) {
      const tip = p ? p.rel.at(-1) : f.p2;
      const plant = p || f;
      const size = p ? p.headScale * p.species.head.size : f.liveHeadSize;
      top.position.set(p?.x ?? 0, -(p?.y ?? 0), p ? 180 : 0);
      top.rotation.z = -(p?.rot ?? 0);
      const scale = p?.scale ?? 1;
      top.scale.setScalar(scale);
      // Roll in depth around the middle of the long stem. Offset its
      // pivot as it turns so the cup stays inside the portrait frame.
      if (p) {
        const turn = Math.min(1, p.age / 420);
        const pivot = p.stemLen * 0.68;
        top.rotation.x = turn * 1.1;
        top.position.x -= sin(p.rot) * pivot * scale;
        top.position.y += pivot * (1 - cos(p.rot) * cos(top.rotation.x)) * scale;
      } else top.rotation.x = 0;
      // The airborne stem uses the exact frozen relative points from sever().
      flyingStem.visible = !!p;
      if (p) upper(p.rel, p.width, p.cutT, 1, p.cutAngle);
      head.position.set(tip.x, -tip.y, 0);
      head.rotation.set(0.19, 0, -(p?.tipAngle ?? f.tipAngle), 'ZXY');
      head.scale.set(size * (0.71 + 0.27 * plant.open), size * 0.94, size);
      head.children.forEach((petal, i) => {
        petal.rotation.x = (plant.open - 1) * 0.28 + plant.wilt * 0.45 + (i % 2 ? 0.005 : 0.065);
      });
    }
  }
  return draw;
}

export function createGarden(stage, view) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera();
  camera.position.z = 1500;
  camera.far = 3000;
  const sun = new T.DirectionalLight(0xffe399, 3.8);
  sun.position.set(-5, 3, 1);
  scene.add(sun, new T.HemisphereLight(0xfff8de, 0x574039, 1.3));
  const plants = [createPlant(scene)];
  // Small clods in front of the root break the silhouette at soil level.
  const bed = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ roughness: 1 }),
    130,
  );
  scene.add(bed);
  function resize({ w, h, dpr, groundY }) {
    const clod = new T.Object3D();
    for (let i = 0; i < bed.count; i++) {
      const r = 1.6 + 3.6 * (0.5 + 0.5 * sin(i * 813));
      clod.position.set(w * ((i * 0.618034) % 1), -groundY - 3 - 15 * sin(i * 13) ** 2, 30);
      clod.scale.set(r * 1.4, r * 0.83, r);
      clod.rotation.set(i, i * 3, i * 9);
      clod.updateMatrix();
      bed.setMatrixAt(i, clod.matrix);
      bed.setColorAt(i, new T.Color(0x684431).multiplyScalar(0.7 + 0.4 * cos(i)));
    }
    bed.instanceMatrix.needsUpdate = true;
    bed.instanceColor.needsUpdate = true;
    bed.computeBoundingSphere();
    renderer.setPixelRatio(Math.min(2, dpr));
    renderer.setSize(w, h);
    Object.assign(camera, { left: 0, right: w, top: 0, bottom: -h });
    camera.updateProjectionMatrix();
    scene.background?.dispose();
    scene.background = new T.CanvasTexture(backdrop({ w, h, groundY }));
    scene.background.colorSpace = T.SRGBColorSpace;
  }
  resize(view);
  canvas.hidden = true;
  canvas.style.position = 'fixed';
  canvas.style.pointerEvents = 'none';
  stage.before(canvas);

  function draw(flowers, pieces, pan = 0, progress = null) {
    if (!plants[1] && (flowers[1] || pieces[1])) plants.push(createPlant(scene));
    plants.forEach((drawPlant, i) => drawPlant(flowers[i], pieces[i]));
    camera.position.x = pan;
    scene.background.repeat.x = progress === null ? 1 : 0.72;
    scene.background.offset.x = 0.28 * progress;
    renderer.render(scene, camera);
  }
  return {
    canvas,
    resize,
    draw,
    get available() {
      return !context.isContextLost();
    },
  };
}
