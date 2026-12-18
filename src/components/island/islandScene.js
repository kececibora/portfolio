// "Mühendis adası": açılış kartındaki dört katmanı havada duran küçük bir adada gösterir.
// Her şey kodla kurulur (model, doku, yazı tipi yok). Renkler sitenin paletinden; tema değişince
// köşe renkleri yeniden boyanır, sahne yeniden kurulmaz.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  Euler,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Quaternion,
  Raycaster,
  RingGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'

// ------------------------------------------------------------------ palet
// Açık tema: slate yüzeyler, teal (#007a8a çevresi) ve indigo (#6848d8) vurgu.
// Koyu tema: site zemini #0a0c10 üstünde soğuk slate; pencere, ekran ve LED ışık kaynağı.
const PALETTE = {
  light: {
    top0: '#d3e3e4', top1: '#c9dcdf', top2: '#dbe8e8',
    edge: '#aebfcb',
    rock0: '#94a6b8', rock1: '#7d8fa4', rock2: '#66788e',
    plaza: '#eef3f7', plinth: '#cdd8e3', stone: '#b9c6d3',
    wall: '#f7f9fb', roof: '#3a4a60', frame: '#2a374a', dark: '#243143',
    accent: '#0c8494', accent2: '#6a4fd6',
    metal: '#b4c2d1', metalDark: '#3d4b5f', arm: '#eef2f6',
    pcb: '#1d5560', pin: '#26323f',
    cloud: '#ffffff', tree0: '#3a7a80', tree1: '#2e6870', trunk: '#6b7a8d',
    // ışıklı (aydınlatılmayan) parçalar
    glass: '#a7dde5', screen: '#d5f1f4', ui: '#0c8494', ui2: '#6a4fd6',
    slot: '#4fc3d2', uiSoft: '#9fd8e0', pane: '#c4e3e9', monitor: '#1e2d40', trace: '#7fd3dd', conduit: '#8fcbd3', pulse: '#6a4fd6',
  },
  dark: {
    top0: '#4a5b74', top1: '#44546c', top2: '#51637d',
    edge: '#334157',
    rock0: '#253046', rock1: '#1f293c', rock2: '#1a2233',
    plaza: '#5b6b84', plinth: '#5a6a82', stone: '#66768f',
    wall: '#6a7b95', roof: '#151c27', frame: '#101620', dark: '#1a2230',
    accent: '#1fb7cf', accent2: '#7d61f2',
    metal: '#66778d', metalDark: '#202a38', arm: '#c3cedc',
    pcb: '#16505c', pin: '#0b1017',
    cloud: '#b4c4dc', tree0: '#3f8f9a', tree1: '#327985', trunk: '#56657a',
    glass: '#8eeaff', screen: '#0e3a46', ui: '#3fe0ff', ui2: '#9d85ff',
    slot: '#3fe0ff', uiSoft: '#3aa6bd', pane: '#2f7f93', monitor: '#0a1822', trace: '#2bc4dc', conduit: '#1c7486', pulse: '#a08bff',
  },
}
const ROLES = Object.keys(PALETTE.light)
const RI = Object.fromEntries(ROLES.map((r, i) => [r, i]))

const LIGHTS = {
  light: { sky: '#ffffff', ground: '#aebdcc', hemi: 1.75, sun: '#fff8ef', sunI: 2.1, rim: '#e6f4ff', rimI: 0.5, glow: 0, point: 0, led: ['#0a7d8c', '#29c7da'] },
  dark: { sky: '#6f83a8', ground: '#1a2236', hemi: 2.0, sun: '#b3c8ff', sunI: 1.35, rim: '#5fdcff', rimI: 1.6, glow: 1, point: 3.2, led: ['#0b4450', '#7ff0ff'] },
}

// ------------------------------------------------------------------ geometri yardımcıları
const _m = new Matrix4()
const _q = new Quaternion()
const _e = new Euler()
const _p = new Vector3()
const _s = new Vector3()

function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Bir parça: indekssiz, düz normal, üçgen başına rol. role: ad ya da (merkez, normal) => ad
function P(geo, role, t = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  geo.dispose()
  g.deleteAttribute('uv')
  g.deleteAttribute('uv1')
  g.deleteAttribute('normal')
  _m.compose(
    _p.set(t.x || 0, t.y || 0, t.z || 0),
    _q.setFromEuler(_e.set(t.rx || 0, t.ry || 0, t.rz || 0)),
    _s.set(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1),
  )
  g.applyMatrix4(_m)
  g.computeVertexNormals()
  const pos = g.attributes.position
  const nor = g.attributes.normal
  const roles = new Float32Array(pos.count)
  const c = new Vector3()
  const n = new Vector3()
  for (let i = 0; i < pos.count; i += 3) {
    let r = role
    if (typeof role === 'function') {
      c.set(
        (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3,
        (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3,
        (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3,
      )
      n.set(nor.getX(i), nor.getY(i), nor.getZ(i))
      r = role(c, n)
    }
    if (RI[r] === undefined) throw new Error(`bilinmeyen rol: ${r}`)
    roles.fill(RI[r], i, i + 3)
  }
  g.setAttribute('role', new BufferAttribute(roles, 1))
  return g
}

function merge(list) {
  const g = new BufferGeometry()
  for (const [k, size] of [['position', 3], ['normal', 3], ['role', 1]]) {
    const n = list.reduce((sum, x) => sum + x.attributes[k].array.length, 0)
    const arr = new Float32Array(n)
    let o = 0
    for (const x of list) {
      arr.set(x.attributes[k].array, o)
      o += x.attributes[k].array.length
    }
    g.setAttribute(k, new BufferAttribute(arr, size))
  }
  for (const x of list) x.dispose()
  g.setAttribute('color', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  g.computeBoundingSphere()
  return g
}

const box = (w, h, d) => new BoxGeometry(w, h, d)
const cyl = (rt, rb, h, s = 8) => new CylinderGeometry(rt, rb, h, s)

function roundedRect(w, h, r) {
  const s = new Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

// İki nokta arasında ince çubuk
function rod(a, b, r, role, seg = 5) {
  const dir = new Vector3().subVectors(b, a)
  const len = dir.length()
  const g = cyl(r, r, len, seg)
  g.translate(0, len / 2, 0)
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize())
  g.applyQuaternion(q)
  g.translate(a.x, a.y, a.z)
  return P(g, role)
}

function cloudGeo(seed, scale = 1) {
  const r = rng(seed)
  const puffs = [
    [0, 0.02, 0, 0.46],
    [0.5, -0.06, 0.04, 0.36],
    [-0.5, -0.07, -0.02, 0.34],
    [0.86, -0.12, -0.02, 0.24],
    [-0.84, -0.12, 0.03, 0.22],
    [0.16, 0.1, -0.18, 0.3],
    [-0.18, -0.06, 0.2, 0.3],
  ]
  return merge(
    puffs.map(([x, y, z, s]) =>
      P(new IcosahedronGeometry(s * scale, 1), 'cloud', {
        x: x * scale,
        y: y * scale,
        z: z * scale,
        ry: r() * 3,
        rx: r() * 0.3,
        sy: 0.58,
      }),
    ),
  )
}

// ------------------------------------------------------------------ ada gövdesi
const SX = 1.14
const SZ = 0.9
const R = 4

function islandGeo() {
  const r = rng(11)
  const N = 22
  const prof = [[0.42, 0], [0.76, 0], [0.97, 0], [1.0, -0.2], [0.95, -0.46], [0.82, -1.0], [0.62, -1.65], [0.38, -2.3], [0.15, -2.85]]
  const ac = []
  for (let j = 0; j < N; j++) {
    const a = (j / N) * Math.PI * 2
    ac.push(1 + 0.045 * Math.sin(3 * a + 1.3) + 0.03 * Math.sin(5 * a + 0.2) + (r() - 0.5) * 0.035)
  }
  const rings = prof.map(([pr, py], k) => {
    const pts = []
    for (let j = 0; j < N; j++) {
      const a = ((j + (k % 2) * 0.5) / N) * Math.PI * 2
      const rough = k >= 4 ? (r() - 0.5) * 0.2 : 0
      const rr = pr * R * (ac[j] + rough)
      const y = py + (k >= 4 ? (r() - 0.5) * 0.3 : 0)
      pts.push(new Vector3(Math.sin(a) * rr * SX, y, Math.cos(a) * rr * SZ))
    }
    return pts
  })
  const pos = []
  const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  const mid = new Vector3(0, 0, 0)
  for (let j = 0; j < N; j++) tri(mid, rings[0][j], rings[0][(j + 1) % N])
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k]
    const B = rings[k + 1]
    const shifted = k % 2 === 1
    for (let j = 0; j < N; j++) {
      const j1 = (j + 1) % N
      if (!shifted) {
        tri(A[j], B[j], A[j1])
        tri(A[j1], B[j], B[j1])
      } else {
        tri(A[j], B[j1], A[j1])
        tri(A[j], B[j], B[j1])
      }
    }
  }
  const tip = new Vector3(0, -3.3, 0)
  const S = rings[rings.length - 1]
  for (let j = 0; j < N; j++) tri(S[j], tip, S[(j + 1) % N])
  // Üst yüz yukarı bakmalı; ilk üçgen terse sarılmışsa hepsini çevir.
  const a = new Vector3(pos[0], pos[1], pos[2])
  const b = new Vector3(pos[3], pos[4], pos[5])
  const c = new Vector3(pos[6], pos[7], pos[8])
  const ny = new Vector3().crossVectors(b.sub(a), c.sub(a)).y
  if (ny < 0) {
    for (let i = 0; i < pos.length; i += 9) {
      for (let k = 0; k < 3; k++) {
        const tmp = pos[i + 3 + k]
        pos[i + 3 + k] = pos[i + 6 + k]
        pos[i + 6 + k] = tmp
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  const rc = rng(5)
  return P(g, (m, n) => {
    if (m.y > -0.02 && n.y > 0.5) {
      const v = rc()
      return v < 0.5 ? 'top0' : v < 0.8 ? 'top1' : 'top2'
    }
    if (m.y > -0.38) return 'edge'
    const d = Math.max(0, Math.min(2, Math.floor((-m.y - 0.38) / 0.95)))
    return rc() < 0.25 ? `rock${Math.max(0, d - 1)}` : `rock${d}`
  })
}

function treeGeo(x, z, s, seed) {
  const r = rng(seed)
  const parts = [P(cyl(0.035 * s, 0.05 * s, 0.32 * s, 5), 'trunk', { x, z, y: 0.16 * s })]
  parts.push(P(new ConeGeometry(0.26 * s, 0.55 * s, 6), 'tree1', { x, z, y: 0.5 * s, ry: r() * 2 }))
  parts.push(P(new ConeGeometry(0.19 * s, 0.42 * s, 6), 'tree0', { x, z, y: 0.78 * s, ry: r() * 2 }))
  return parts
}

// ------------------------------------------------------------------ sahne
const LAYER_POS = {
  mobile: { x: -2.75, z: -1.2, ry: 0.36 },
  backend: { x: 2.7, z: -1.15, ry: -0.34 },
  automation: { x: -1.95, z: 1.85, ry: 0.55, s: 1.05 },
  device: { x: 1.85, z: 1.95, ry: -0.22, s: 1.18 },
  core: { x: 0, z: -0.25, ry: 0, s: 1.12 },
}

export function createIslandScene({ canvas, theme = 'light', reduced = false, mobile = false, onFrame, onReady }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  const useShadows = !mobile
  if (useShadows) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
  }

  const scene = new Scene()
  const camera = new PerspectiveCamera(24, 1, 1, 80)
  const target = new Vector3(0, 0.4, 0)

  const hemi = new HemisphereLight('#fff', '#888', 1)
  const sun = new DirectionalLight('#fff', 2)
  sun.position.set(-6, 12, 8)
  sun.target.position.set(0, 0, 0)
  if (useShadows) {
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 2, far: 30 })
    sun.shadow.radius = 4
    sun.shadow.bias = -0.0008
    sun.shadow.normalBias = 0.02
  }
  // Arkadan ince kenar ışığı: koyu temada siluetleri ayırır.
  const rim = new DirectionalLight('#fff', 0)
  rim.position.set(3, 5, -10)
  scene.add(hemi, sun, sun.target, rim)

  const matSolid = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const matGlow = new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const matCloud = new MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 1, depthWrite: false })
  const geos = [] // tema değişince boyanacak geometriler
  const disposables = [matSolid, matGlow, matCloud]

  function mesh(geo, glow = false, cast = true) {
    geos.push(geo)
    const m = new Mesh(geo, glow ? matGlow : matSolid)
    if (useShadows && !glow) {
      m.castShadow = cast
      m.receiveShadow = true
    }
    return m
  }

  // Kök: yavaş salınım; içinde ada ve her şey.
  const root = new Group()
  scene.add(root)
  const island = new Group()
  root.add(island)

  // -------- ada, ağaçlar, taşlar, iletim hatları (hepsi durağan)
  const ground = [islandGeo()]
  for (const [x, z, s, seed] of [
    [-3.55, 0.25, 1, 1],
    [-3.2, 0.78, 0.78, 2],
    [0.15, 2.95, 0.62, 5],
    [3.05, 1.25, 0.66, 7],
  ]) ground.push(...treeGeo(x, z, s, seed))
  for (const [x, z, s, ry] of [
    [-0.6, 2.95, 0.15, 0.4],
    [-0.38, 3.08, 0.09, 1.2],
    [3.65, 1.0, 0.13, 0.7],
    [-3.7, -0.5, 0.12, 2.1],
    [-2.0, -2.55, 0.13, 0.2],
  ]) ground.push(P(new DodecahedronGeometry(s, 0), 'stone', { x, z, y: s * 0.45, ry, sy: 0.7 }))
  island.add(mesh(merge(ground), false, true))

  // İletim hatları: merkezden dört katmana ince ışıklı şeritler + üzerlerinde akan paketler.
  const conduitParts = []
  const routes = []
  const core = LAYER_POS.core
  for (const key of ['mobile', 'backend', 'automation', 'device']) {
    const L = LAYER_POS[key]
    const from = new Vector3(core.x, 0, core.z)
    const to = new Vector3(L.x, 0, L.z)
    const dir = new Vector3().subVectors(to, from)
    const len = dir.length()
    const start = 1.3
    const end = len - 0.55
    const ang = Math.atan2(dir.x, dir.z)
    const mid = from.clone().addScaledVector(dir.clone().normalize(), (start + end) / 2)
    conduitParts.push(P(box(0.05, 0.012, end - start), 'conduit', { x: mid.x, y: 0.008, z: mid.z, ry: ang }))
    routes.push({
      a: from.clone().addScaledVector(dir.clone().normalize(), end),
      b: from.clone().addScaledVector(dir.clone().normalize(), start),
      phase: Math.random(),
    })
  }
  island.add(mesh(merge(conduitParts), true))
  const pulseGeo = merge([P(new IcosahedronGeometry(0.055, 0), 'pulse')])
  geos.push(pulseGeo)
  const pulses = routes.map(() => {
    const m = new Mesh(pulseGeo, matGlow)
    island.add(m)
    return m
  })

  // -------- katmanlar
  const layers = {}
  const glowSprites = [] // koyu temada parlayan haleler
  const haloTex = makeHaloTexture()
  disposables.push(haloTex)

  function halo(parent, x, y, z, s, color, strength = 1) {
    const mat = new SpriteMaterial({ map: haloTex, color, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })
    disposables.push(mat)
    const sp = new Sprite(mat)
    sp.position.set(x, y, z)
    sp.scale.setScalar(s)
    parent.add(sp)
    glowSprites.push({ sp, strength })
    return sp
  }

  function layerGroup(key, proxy, anchorY, ringR) {
    const L = LAYER_POS[key]
    const g = new Group()
    g.position.set(L.x, 0, L.z)
    g.rotation.y = L.ry
    g.scale.setScalar(L.s || 1)
    island.add(g)
    const inner = new Group() // vurgulanınca büyüyen kısım
    g.add(inner)
    const pm = new Mesh(new BoxGeometry(proxy[0], proxy[1], proxy[2]), new MeshBasicMaterial())
    pm.visible = false
    pm.position.y = proxy[1] / 2
    pm.userData.key = key
    g.add(pm)
    disposables.push(pm.geometry, pm.material)
    const ringMat = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
    const ring = new Mesh(new RingGeometry(ringR, ringR + 0.045, 48), ringMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.02
    g.add(ring)
    disposables.push(ring.geometry, ringMat)
    layers[key] = { key, g, inner, proxy: pm, ring, ringMat, anchor: new Vector3(0, anchorY, 0), k: 0 }
    return inner
  }

  // 01 Flutter: telefon biçimli kiosk, ekranı ışıklı
  {
    const inner = layerGroup('mobile', [1.0, 1.9, 0.8], 1.85, 0.62)
    const solid = [
      P(cyl(0.46, 0.5, 0.1, 10), 'plinth', { y: 0.05 }),
      P(box(0.46, 0.08, 0.28), 'dark', { y: 0.14 }),
    ]
    const phone = new ExtrudeGeometry(roundedRect(0.76, 1.4, 0.13), { depth: 0.14, bevelEnabled: false, curveSegments: 3 })
    phone.translate(0, 0, -0.07)
    solid.push(P(phone, 'dark', { y: 0.92, rx: -0.07 }))
    inner.add(mesh(merge(solid)))
    const glow = [P(new ShapeGeometry(roundedRect(0.64, 1.24, 0.08), 3), 'screen', { y: 0.92, z: 0.072, rx: -0.07 })]
    // ekran içeriği: üst çubuk, iki kart, yuvarlak düğme
    const ui = (w, h, x, y, role) =>
      P(new ShapeGeometry(roundedRect(w, h, Math.min(w, h) * 0.3), 2), role, { x, y: 0.92 + y, z: 0.078 + y * 0.07, rx: -0.07 })
    glow.push(ui(0.36, 0.045, -0.08, 0.48, 'ui'))
    glow.push(ui(0.5, 0.26, 0, 0.24, 'uiSoft'))
    glow.push(ui(0.3, 0.05, -0.1, -0.02, 'ui'))
    glow.push(ui(0.5, 0.12, 0, -0.18, 'uiSoft'))
    glow.push(ui(0.16, 0.16, 0, -0.44, 'ui2'))
    inner.add(mesh(merge(glow), true))
    halo(inner, 0, 0.95, 0.25, 2.1, '#3fe0ff', 0.55)
  }

  // 02 Node + Firebase: sunucu kulesi, ince hatla bağlı bulut
  let cloudSmall
  let tetherPacket
  {
    const inner = layerGroup('backend', [0.95, 3.0, 0.95], 3.05, 0.6)
    const solid = [
      P(box(0.84, 0.08, 0.84), 'plinth', { y: 0.04 }),
      P(box(0.64, 1.22, 0.64), 'metalDark', { y: 0.08 + 0.61 }),
      P(box(0.68, 0.05, 0.68), 'metal', { y: 1.32 }),
      P(cyl(0.05, 0.05, 0.08, 6), 'metal', { y: 1.38 }),
    ]
    inner.add(mesh(merge(solid)))
    const glow = []
    for (let i = 0; i < 4; i++) {
      glow.push(P(box(0.38, 0.035, 0.02), 'slot', { x: -0.06, y: 0.36 + i * 0.25, z: 0.325 }))
      glow.push(P(box(0.045, 0.045, 0.02), i % 2 ? 'ui2' : 'slot', { x: 0.22, y: 0.36 + i * 0.25, z: 0.325 }))
    }
    glow.push(rod(new Vector3(0, 1.42, 0), new Vector3(0, 2.25, 0), 0.012, 'conduit', 4))
    inner.add(mesh(merge(glow), true))
    halo(inner, 0, 0.75, 0.45, 1.6, '#3fe0ff', 0.4)
    cloudSmall = mesh(cloudGeo(7, 0.82), false, false)
    cloudSmall.material = matCloud
    cloudSmall.position.set(0, 2.45, 0)
    inner.add(cloudSmall)
    tetherPacket = new Mesh(pulseGeo, matGlow)
    inner.add(tetherPacket)
  }

  // 03 AI + Automation: yavaşça çalışan robot kol
  const arm = {}
  {
    const inner = layerGroup('automation', [1.1, 1.3, 1.1], 1.12, 0.6)
    inner.add(mesh(merge([P(cyl(0.36, 0.42, 0.14, 10), 'dark', { y: 0.07 }), P(box(0.2, 0.2, 0.2), 'accent', { x: 0.52, z: 0.18, y: 0.1, ry: 0.4 })])))
    arm.turret = new Group()
    arm.turret.position.y = 0.14
    inner.add(arm.turret)
    arm.turret.add(mesh(merge([P(cyl(0.22, 0.26, 0.16, 10), 'accent2', { y: 0.08 }), P(cyl(0.09, 0.09, 0.3, 8), 'dark', { y: 0.24, rx: Math.PI / 2 })])))
    arm.shoulder = new Group()
    arm.shoulder.position.y = 0.24
    arm.turret.add(arm.shoulder)
    arm.shoulder.add(mesh(merge([P(box(0.13, 0.6, 0.13), 'arm', { y: 0.3 }), P(cyl(0.075, 0.075, 0.24, 8), 'accent2', { y: 0.6, rx: Math.PI / 2 })])))
    arm.elbow = new Group()
    arm.elbow.position.y = 0.6
    arm.shoulder.add(arm.elbow)
    arm.elbow.add(
      mesh(
        merge([
          P(box(0.11, 0.46, 0.11), 'arm', { y: 0.23 }),
          P(cyl(0.06, 0.06, 0.08, 8), 'dark', { y: 0.49 }),
          P(box(0.04, 0.15, 0.08), 'metal', { x: 0.055, y: 0.6 }),
          P(box(0.04, 0.15, 0.08), 'metal', { x: -0.055, y: 0.6 }),
        ]),
      ),
    )
  }

  // 04 ESP32 + Arduino: devre kartı, anten direği, yanıp sönen LED
  let led
  let ledHalo
  const ledMat = new MeshBasicMaterial({ toneMapped: false })
  disposables.push(ledMat)
  {
    const inner = layerGroup('device', [1.3, 1.1, 1.0], 1.12, 0.72)
    const solid = [
      P(box(1.18, 0.06, 0.8), 'pcb', { y: 0.06 }),
      P(box(0.44, 0.06, 0.34), 'metal', { x: -0.18, y: 0.12, z: -0.06 }),
      P(box(0.2, 0.05, 0.2), 'dark', { x: 0.24, y: 0.115, z: 0.14 }),
      P(cyl(0.028, 0.034, 0.78, 6), 'metal', { x: 0.47, y: 0.09 + 0.39, z: 0.26 }),
      P(cyl(0.06, 0.06, 0.05, 8), 'dark', { x: 0.47, y: 0.12, z: 0.26 }),
    ]
    for (let i = 0; i < 9; i++) {
      solid.push(P(box(0.045, 0.07, 0.045), 'pin', { x: -0.46 + i * 0.09, y: 0.12, z: 0.34 }))
      if (i < 6) solid.push(P(box(0.045, 0.07, 0.045), 'pin', { x: -0.46 + i * 0.09, y: 0.12, z: -0.34 }))
    }
    // dört köşede ayak
    for (const [x, z] of [[-0.54, -0.35], [0.54, -0.35], [-0.54, 0.35], [0.54, 0.35]]) solid.push(P(cyl(0.03, 0.03, 0.04, 6), 'metal', { x, z, y: 0.02 }))
    inner.add(mesh(merge(solid)))
    const glow = []
    const trace = (x1, z1, x2, z2) => {
      const dx = x2 - x1
      const dz = z2 - z1
      const len = Math.hypot(dx, dz)
      glow.push(P(box(0.022, 0.006, len), 'trace', { x: (x1 + x2) / 2, y: 0.092, z: (z1 + z2) / 2, ry: Math.atan2(dx, dz) }))
    }
    trace(0.06, -0.06, 0.24, -0.06)
    trace(0.24, -0.06, 0.24, 0.04)
    trace(0.34, 0.14, 0.45, 0.14)
    trace(0.45, 0.14, 0.45, -0.2)
    trace(0.34, 0.14, 0.34, 0.22)
    trace(-0.18, 0.11, -0.18, 0.26)
    trace(-0.36, 0.11, -0.36, 0.26)
    trace(0.24, 0.24, 0.24, 0.3)
    inner.add(mesh(merge(glow), true))
    led = new Mesh(new IcosahedronGeometry(0.065, 1), ledMat)
    led.position.set(0.47, 0.92, 0.26)
    inner.add(led)
    disposables.push(led.geometry)
    ledHalo = halo(inner, 0.47, 0.92, 0.26, 0.9, '#3fe0ff', 1)
  }

  // Merkez: yazılımcının stüdyosu. Düz çatılı sade yapı, büyük ön camın ardında ışıklı ekranlar, çatıda çanak anten.
  let corePoint
  {
    const inner = layerGroup('core', [1.8, 1.5, 1.4], 1.62, 1.38)
    const W = 1.5
    const D = 1.08
    const H = 0.86
    const B = 0.13 // zemin kotu
    const fz = D / 2
    const solid = [
      P(cyl(1.34, 1.38, 0.03, 14), 'plaza', { y: 0.015 }),
      P(box(1.84, 0.1, 1.38), 'plinth', { y: 0.08 }),
      P(box(W, H, D), 'wall', { y: B + H / 2 }),
      // ince saçaklı düz çatı ve altında teal çizgi
      P(box(W + 0.16, 0.055, D + 0.16), 'roof', { y: B + H + 0.028 }),
      P(box(W + 0.02, 0.025, D + 0.02), 'accent', { y: B + H - 0.012 }),
      // cam cephe kasası
      P(box(1.0, 0.035, 0.05), 'frame', { x: -0.2, y: B + 0.06, z: fz + 0.015 }),
      P(box(1.0, 0.035, 0.05), 'frame', { x: -0.2, y: B + 0.7, z: fz + 0.015 }),
      P(box(0.035, 0.68, 0.05), 'frame', { x: -0.7, y: B + 0.38, z: fz + 0.015 }),
      P(box(0.035, 0.68, 0.05), 'frame', { x: 0.3, y: B + 0.38, z: fz + 0.015 }),
      // masa (camın ardında)
      P(box(0.86, 0.035, 0.02), 'frame', { x: -0.2, y: B + 0.24, z: fz + 0.012 }),
      // kapı
      P(box(0.26, 0.56, 0.02), 'dark', { x: 0.52, y: B + 0.28, z: fz + 0.01 }),
      // çatı: klima kutusu ve çanak anten
      P(box(0.26, 0.12, 0.2), 'metal', { x: 0.42, y: B + H + 0.13, z: -0.22 }),
      P(cyl(0.025, 0.035, 0.16, 6), 'metalDark', { x: -0.42, y: B + H + 0.15, z: -0.18 }),
    ]
    const dish = new CylinderGeometry(0.2, 0.05, 0.08, 10, 1, true)
    solid.push(P(dish, 'arm', { x: -0.42, y: B + H + 0.3, z: -0.18, rx: -0.55, rz: 0.25 }))
    solid.push(P(cyl(0.012, 0.012, 0.2, 4), 'metalDark', { x: -0.42, y: B + H + 0.36, z: -0.1, rx: -0.55 }))
    inner.add(mesh(merge(solid)))
    const glow = [
      // içerinin ışığı: cam
      P(box(0.98, 0.64, 0.015), 'pane', { x: -0.2, y: B + 0.38, z: fz + 0.004 }),
      P(box(0.015, 0.34, 0.6), 'pane', { x: W / 2 + 0.004, y: B + 0.48, z: -0.08 }),
      // iki ekran ve satırları
      P(box(0.36, 0.22, 0.012), 'monitor', { x: -0.43, y: B + 0.4, z: fz + 0.014 }),
      P(box(0.36, 0.22, 0.012), 'monitor', { x: 0.02, y: B + 0.4, z: fz + 0.014 }),
    ]
    const lines = [[-0.5, 0.47, 0.16, 'ui'], [-0.46, 0.43, 0.2, 'uiSoft'], [-0.46, 0.39, 0.12, 'ui2'], [-0.5, 0.35, 0.18, 'uiSoft'],
      [-0.05, 0.47, 0.12, 'ui2'], [-0.01, 0.43, 0.2, 'uiSoft'], [-0.01, 0.39, 0.16, 'ui'], [-0.05, 0.35, 0.1, 'uiSoft']]
    for (const [x, y, w, role] of lines) glow.push(P(box(w, 0.018, 0.006), role, { x: x + w / 2 - 0.08, y: B + y, z: fz + 0.022 }))
    inner.add(mesh(merge(glow), true))
    halo(inner, -0.2, 0.5, fz + 0.3, 2.3, '#3fe0ff', 0.5)
    corePoint = new PointLight('#5fe6ff', 0, 4.5, 1.6)
    corePoint.position.set(-0.2, 0.5, fz + 0.55)
    inner.add(corePoint)
  }

  // Terminal levhası: satırlar yavaşça yukarı kayar (okunmak zorunda değil).
  const term = { lines: [] }
  {
    const g = new Group()
    g.position.set(-1.15, 0, -1.8)
    g.rotation.y = 0.22
    island.add(g)
    term.g = g
    const SW = 1.2
    const SH = 0.74
    const cy = 1.0
    const solid = [
      P(box(0.34, 0.06, 0.22), 'plinth', { y: 0.03 }),
      P(box(0.05, cy - SH / 2, 0.05), 'metalDark', { y: (cy - SH / 2) / 2 + 0.03 }),
      P(box(SW + 0.08, SH + 0.14, 0.06), 'dark', { y: cy + 0.03 }),
    ]
    g.add(mesh(merge(solid)))
    const glow = [P(box(SW, SH - 0.02, 0.01), 'monitor', { y: cy - 0.02, z: 0.032 })]
    // pencere başlığı: üç nokta
    for (const [i, role] of [[0, 'ui2'], [1, 'uiSoft'], [2, 'ui']]) glow.push(P(new CircleGeometry(0.018, 8), role, { x: -SW / 2 + 0.06 + i * 0.055, y: cy + SH / 2 + 0.005, z: 0.034 }))
    g.add(mesh(merge(glow), true))
    halo(g, 0, cy, 0.25, 2.0, '#3fe0ff', 0.32)
    // satır geometrileri: rol başına bir birim kutu
    const unit = {}
    for (const role of ['ui', 'ui2', 'uiSoft', 'slot']) {
      unit[role] = merge([P(box(1, 1, 1), role)])
      geos.push(unit[role])
    }
    const r = rng(9)
    const N = 11
    term.top = cy + SH / 2 - 0.07
    term.bottom = cy - SH / 2 + 0.04
    term.step = (term.top - term.bottom) / (N - 1)
    for (let i = 0; i < N; i++) {
      const parts = []
      const indent = [0, 0.06, 0.12, 0.06][i % 4]
      let x = -SW / 2 + 0.08 + indent
      const count = 1 + Math.floor(r() * 3)
      for (let k = 0; k < count; k++) {
        const w = 0.06 + r() * 0.24
        const role = k === 0 ? (r() < 0.5 ? 'ui2' : 'ui') : r() < 0.6 ? 'uiSoft' : 'slot'
        const m = new Mesh(unit[role], matGlow)
        m.position.set(x + w / 2, 0, 0.04)
        m.scale.set(w, 0.022, 0.004)
        parts.push(m)
        x += w + 0.04
        if (x > SW / 2 - 0.3) break
      }
      const row = new Group()
      parts.forEach((m) => row.add(m))
      g.add(row)
      term.lines.push({ row, i })
    }
    term.N = N
  }

  // Git dal ağacı: ana dal (teal) ve iki yan dal (indigo), commit noktaları ışıklı.
  {
    const g = new Group()
    g.position.set(1.2, 0, -2.0)
    g.rotation.y = -0.2
    island.add(g)
    term.git = g
    g.add(mesh(merge([P(cyl(0.2, 0.24, 0.06, 10), 'plinth', { y: 0.03 })])))
    const v = (x, y) => new Vector3(x, y, 0)
    const glow = [
      rod(v(0, 0.06), v(0, 1.55), 0.016, 'trace', 5),
      rod(v(0, 0.4), v(0.32, 0.66), 0.012, 'ui2', 4),
      rod(v(0.32, 0.66), v(0.32, 0.98), 0.012, 'ui2', 4),
      rod(v(0.32, 0.98), v(0, 1.22), 0.012, 'ui2', 4),
      rod(v(0, 0.78), v(-0.26, 1.0), 0.012, 'ui2', 4),
      rod(v(-0.26, 1.0), v(-0.26, 1.36), 0.012, 'ui2', 4),
    ]
    for (const [x, y, role] of [[0, 0.22, 'ui'], [0, 0.4, 'ui'], [0, 0.78, 'ui'], [0, 1.22, 'ui'], [0, 1.55, 'ui'], [0.32, 0.66, 'ui2'], [0.32, 0.98, 'ui2'], [-0.26, 1.0, 'ui2'], [-0.26, 1.36, 'ui2']]) {
      glow.push(P(new IcosahedronGeometry(0.06, 1), role, { x, y }))
    }
    g.add(mesh(merge(glow), true))
    halo(g, 0, 0.9, 0.1, 1.6, '#8a6bff', 0.25)
  }

  // Fırlatma rampasında roket ("deploy"): kalkış yok; tabanda hafif buhar ve ışık.
  const rocket = { puffs: [] }
  {
    const g = new Group()
    g.position.set(3.4, 0, 0.35)
    g.scale.setScalar(1.3)
    island.add(g)
    rocket.g = g
    const solid = [
      P(cyl(0.3, 0.34, 0.06, 10), 'plinth', { y: 0.03 }),
      P(cyl(0.12, 0.12, 0.05, 10), 'dark', { y: 0.085 }),
      P(cyl(0.105, 0.115, 0.52, 10), 'arm', { y: 0.16 + 0.26 }),
      P(new ConeGeometry(0.105, 0.24, 10), 'accent2', { y: 0.16 + 0.52 + 0.12 }),
      P(cyl(0.07, 0.1, 0.06, 10), 'metalDark', { y: 0.13 }),
    ]
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4
      solid.push(P(box(0.02, 0.16, 0.12), 'accent', { x: Math.sin(a) * 0.12, z: Math.cos(a) * 0.12, y: 0.24, ry: a }))
    }
    g.add(mesh(merge(solid)))
    g.add(mesh(merge([P(new CircleGeometry(0.04, 10), 'ui', { y: 0.54, z: 0.111 })]), true))
    const puffGeo = merge([P(new IcosahedronGeometry(0.07, 1), 'cloud')])
    geos.push(puffGeo)
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(puffGeo, matCloud)
      g.add(m)
      rocket.puffs.push({ m, a: (i / 4) * Math.PI * 2 + 0.3, ph: i / 4 })
    }
    rocket.halo = halo(g, 0, 0.12, 0.1, 0.8, '#3fe0ff', 0.6)
  }

  // -------- sürüklenen bulutlar
  const drift = []
  for (const [seed, scale, y, z, x0, speed] of [
    [21, 0.95, 2.1, -4.2, -2.5, 0.14],
    [22, 1.0, -2.35, 0.6, 3.5, -0.11],
  ]) {
    const m = mesh(cloudGeo(seed, scale), false, false)
    m.material = matCloud
    m.renderOrder = 2
    m.position.set(x0, y, z)
    root.add(m)
    drift.push({ m, speed, x0 })
  }

  // ------------------------------------------------------------------ tema
  const tmp = new Color()
  let currentTheme = theme
  function applyTheme(name) {
    currentTheme = name === 'dark' ? 'dark' : 'light'
    const pal = PALETTE[currentTheme]
    const lin = ROLES.map((r) => new Color(pal[r]))
    for (const g of geos) {
      const role = g.attributes.role.array
      const col = g.attributes.color.array
      for (let i = 0; i < role.length; i++) {
        const c = lin[role[i]]
        col[i * 3] = c.r
        col[i * 3 + 1] = c.g
        col[i * 3 + 2] = c.b
      }
      g.attributes.color.needsUpdate = true
    }
    const Lt = LIGHTS[currentTheme]
    hemi.color.set(Lt.sky)
    hemi.groundColor.set(Lt.ground)
    hemi.intensity = Lt.hemi
    sun.color.set(Lt.sun)
    sun.intensity = Lt.sunI
    rim.color.set(Lt.rim)
    rim.intensity = Lt.rimI
    corePoint.intensity = Lt.point
    matCloud.opacity = currentTheme === 'dark' ? 0.82 : 1
    matCloud.emissive.set(currentTheme === 'dark' ? '#1c2a40' : '#000000')
    for (const { sp, strength } of glowSprites) sp.material.opacity = Lt.glow * strength
    for (const L of Object.values(layers)) L.ringMat.color.set(currentTheme === 'dark' ? '#3fe0ff' : '#0c8494')
    if (useShadows) sun.shadow.intensity = currentTheme === 'dark' ? 0.55 : 0.32
  }

  // ------------------------------------------------------------------ boyut, kamera
  let width = 1
  let height = 1
  function resize(w, h) {
    width = Math.max(1, w)
    height = Math.max(1, h)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Kare/dikey kartta (mobil) içerik biraz aşağı, geniş kartta biraz yukarı: dikeyde ortalı dursun.
    target.y = camera.aspect < 1.15 ? 0.75 : 0.32
    // İçerik yaklaşık 10.4 x 7.6 birim; kartın oranına göre sığdır.
    const vfov = (camera.fov * Math.PI) / 180
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect)
    const dist = Math.max(3.7 / Math.tan(vfov / 2), 4.95 / Math.tan(hfov / 2))
    const elev = (25 * Math.PI) / 180
    camera.position.set(0, target.y + Math.sin(elev) * dist, Math.cos(elev) * dist)
    camera.near = dist * 0.4
    camera.far = dist * 2
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    requestRender()
  }

  // ------------------------------------------------------------------ etkileşim
  let active = null
  const raycaster = new Raycaster()
  const ndc = new Vector2()
  const proxies = Object.values(layers).map((L) => L.proxy)
  function pick(x, y) {
    ndc.set((x / width) * 2 - 1, -(y / height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    const hit = raycaster.intersectObjects(proxies, false)[0]
    return hit ? hit.object.userData.key : null
  }
  function setActive(key) {
    if (active === key) return
    active = key
    requestRender()
  }
  const _v = new Vector3()
  function anchor(key) {
    const L = layers[key]
    if (!L) return null
    _v.copy(L.anchor)
    L.g.localToWorld(_v)
    _v.project(camera)
    return { x: (_v.x * 0.5 + 0.5) * width, y: (-_v.y * 0.5 + 0.5) * height, visible: _v.z < 1 }
  }

  // ------------------------------------------------------------------ döngü
  let isReduced = reduced
  let running = true
  let raf = 0
  let last = 0
  let t = 0
  let readySent = false
  let disposed = false

  function update(dt) {
    root.position.y = Math.sin(t * 0.55) * 0.12
    root.rotation.y = Math.sin(t * 0.17) * 0.07
    root.rotation.z = Math.sin(t * 0.31) * 0.012

    arm.turret.rotation.y = Math.sin(t * 0.42) * 0.75
    arm.shoulder.rotation.z = 0.42 + Math.sin(t * 0.63) * 0.14
    arm.elbow.rotation.z = -1.45 + Math.sin(t * 0.63 + 0.9) * 0.22

    // terminal: satırlar yukarı akar, kenarlarda incelerek kaybolur
    const flow = t * 0.07
    for (const L of term.lines) {
      let k = (L.i / term.N + flow) % 1
      const y = term.bottom + k * (term.top - term.bottom)
      L.row.position.y = y
      const edge = Math.min(k, 1 - k) * term.N
      L.row.scale.y = Math.min(1, edge * 1.2)
      L.row.visible = edge > 0.05
    }
    // roket: tabanda yavaş buhar
    for (const p of rocket.puffs) {
      const k = isReduced ? 0.5 : (t * 0.35 + p.ph) % 1
      const rr = 0.14 + k * 0.22
      p.m.position.set(Math.sin(p.a + k) * rr, 0.08 + k * 0.12, Math.cos(p.a + k) * rr)
      p.m.scale.setScalar(0.6 + Math.sin(k * Math.PI) * 0.8)
    }
    rocket.halo.material.opacity = LIGHTS[currentTheme].glow * (isReduced ? 0.5 : 0.4 + 0.2 * Math.sin(t * 5.3) * Math.sin(t * 3.1))

    cloudSmall.position.y = 2.45 + Math.sin(t * 0.9) * 0.035
    const tp = (t * 0.45) % 1
    tetherPacket.position.set(0, 1.44 + tp * 0.78, 0)
    tetherPacket.visible = !isReduced

    routes.forEach((r, i) => {
      const k = (t * 0.28 + r.phase) % 1
      pulses[i].position.lerpVectors(r.a, r.b, k)
      pulses[i].position.y = 0.06
      pulses[i].visible = !isReduced
    })

    for (const d of drift) {
      const span = 15
      const x = d.x0 + d.speed * t
      d.m.position.x = ((((x + span / 2) % span) + span) % span) - span / 2
    }

    // LED: yavaş nefes alan yanıp sönme
    const Lt = LIGHTS[currentTheme]
    const on = isReduced ? 1 : Math.pow(Math.max(0, Math.sin(t * 2.4)), 3)
    ledMat.color.set(Lt.led[0]).lerp(tmp.set(Lt.led[1]), on)
    ledHalo.material.opacity = Lt.glow * (0.25 + 0.75 * on)

    // vurgu
    for (const L of Object.values(layers)) {
      const goal = L.key === active ? 1 : 0
      L.k = isReduced ? goal : L.k + (goal - L.k) * Math.min(1, dt * 10)
      const s = 1 + L.k * (L.key === 'core' ? 0.025 : 0.06)
      L.inner.scale.setScalar(s)
      L.ringMat.opacity = L.k * 0.85
    }
  }

  function render() {
    if (disposed) return
    renderer.render(scene, camera)
    onFrame?.()
    if (!readySent) {
      readySent = true
      onReady?.()
    }
  }

  function loop(now) {
    raf = 0
    if (disposed || isReduced || !running) return
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
    last = now
    t += dt
    update(dt)
    render()
    raf = requestAnimationFrame(loop)
  }

  function requestRender() {
    if (disposed) return
    if (isReduced) {
      update(0.016)
      render()
    } else if (!raf && running) {
      last = 0
      raf = requestAnimationFrame(loop)
    }
  }

  function setRunning(v) {
    running = v
    if (!v && raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    if (v) requestRender()
  }

  function setReduced(v) {
    isReduced = v
    if (v && raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    if (v) t = 2.2 // durağan kare için dengeli bir poz
    requestRender()
  }

  function setTheme(name) {
    applyTheme(name)
    requestRender()
  }

  function dispose() {
    disposed = true
    if (raf) cancelAnimationFrame(raf)
    for (const g of geos) g.dispose()
    for (const d of disposables) d.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }

  applyTheme(theme)
  if (isReduced) t = 2.2
  // Etiket kartının örtmemesi gereken noktalar (ekran pikseli): nesne gövdeleri, vinç.
  const avoidLocal = []
  for (const L of Object.values(layers)) {
    avoidLocal.push({ key: L.key, obj: L.g, p: new Vector3(0, 0.25, 0) }, { key: L.key, obj: L.g, p: new Vector3(0, L.anchor.y * 0.55, 0) })
  }
  for (const [x, y] of [[-0.45, 1.0], [0.45, 1.0], [0, 0.5]]) avoidLocal.push({ key: 'term', obj: term.g, p: new Vector3(x, y, 0) })
  for (const y of [0.3, 0.9, 1.5]) avoidLocal.push({ key: 'git', obj: term.git, p: new Vector3(0, y, 0) })
  avoidLocal.push({ key: 'rocket', obj: rocket.g, p: new Vector3(0, 0.4, 0) })
  function avoid() {
    return avoidLocal.map(({ key, obj, p }) => {
      _v.copy(p)
      obj.localToWorld(_v)
      _v.project(camera)
      return { key, x: (_v.x * 0.5 + 0.5) * width, y: (-_v.y * 0.5 + 0.5) * height }
    })
  }

  return { resize, pick, setActive, anchor, avoid, setTheme, setRunning, setReduced, dispose }
}

function makeHaloTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.28)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}
