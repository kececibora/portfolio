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
  SphereGeometry,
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
    wood: '#dcb877', woodDark: '#a98452', grid: '#4a3a24', stoneB: '#1b2029', stoneW: '#f7f8fa',
    kraft: '#d9c29b', kraftDark: '#b89a6a', deck: '#e3e9ef', lamella: '#f4f6f9',
    clad: '#c9a77a', cladDark: '#a5845a', floorIn: '#dfe6ec', seat: '#34435a', solar: '#33465f', solarLine: '#9fb1c4', leaf: '#4b8a7e',
    cloud: '#ffffff', tree0: '#3a7a80', tree1: '#2e6870', trunk: '#6b7a8d',
    // ışıklı (aydınlatılmayan) parçalar
    glass: '#a7dde5', screen: '#d5f1f4', ui: '#0c8494', ui2: '#6a4fd6',
    slot: '#4fc3d2', uiSoft: '#9fd8e0', pane: '#c4e3e9', roomLit: '#e4eff2', bulb: '#4fc3d2', monitor: '#1e2d40', scan: '#3fb6c6', trace: '#7fd3dd', conduit: '#8fcbd3', pulse: '#6a4fd6',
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
    wood: '#c9a467', woodDark: '#8d6d46', grid: '#2e2212', stoneB: '#0d1117', stoneW: '#e8edf3',
    kraft: '#a89070', kraftDark: '#86704f', deck: '#56667e', lamella: '#c9d3e0',
    clad: '#8a7257', cladDark: '#6a5640', floorIn: '#2c4656', seat: '#111824', solar: '#18223a', solarLine: '#3b4e68', leaf: '#3f8f86',
    cloud: '#b4c4dc', tree0: '#3f8f9a', tree1: '#327985', trunk: '#56657a',
    glass: '#8eeaff', screen: '#0e3a46', ui: '#3fe0ff', ui2: '#9d85ff',
    slot: '#3fe0ff', uiSoft: '#3aa6bd', pane: '#2f7f93', roomLit: '#1d5260', bulb: '#9ff4ff', monitor: '#0a1822', scan: '#3fe0ff', trace: '#2bc4dc', conduit: '#1c7486', pulse: '#a08bff',
  },
}
const ROLES = Object.keys(PALETTE.light)
const RI = Object.fromEntries(ROLES.map((r, i) => [r, i]))

const LIGHTS = {
  light: { sky: '#ffffff', ground: '#aebdcc', hemi: 1.75, sun: '#fff8ef', sunI: 2.1, rim: '#e6f4ff', rimI: 0.5, glow: 0, point: 0, led: ['#0a7d8c', '#29c7da'], scan: '#0c8494' },
  dark: { sky: '#6f83a8', ground: '#1a2236', hemi: 2.0, sun: '#b3c8ff', sunI: 1.35, rim: '#5fdcff', rimI: 1.6, glow: 1, point: 3.2, led: ['#0b4450', '#7ff0ff'], scan: '#3fe0ff' },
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
  automation: { x: -1.85, z: 1.95, ry: 0.18, s: 1.45 },
  device: { x: 2.3, z: 2.05, ry: -0.3, s: 1.18 },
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

  // 01 Flutter: telefon biçimli kiosk; ekranında sipariş/iş akışı listesi (BKS Flow / Panel)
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
    const ui = (w, h, x, y, role) =>
      P(new ShapeGeometry(roundedRect(w, h, Math.min(w, h) * 0.45), 2), role, { x, y: 0.92 + y, z: 0.078 + y * 0.07, rx: -0.07 })
    // başlık çubuğu
    glow.push(ui(0.3, 0.045, -0.1, 0.5, 'ui'))
    // sipariş satırları: durum noktası, metin çizgisi, sağda rozet
    const rows = [['ui', 0.26, 'uiSoft'], ['ui2', 0.2, 'ui'], ['ui', 0.3, 'uiSoft'], ['uiSoft', 0.22, 'ui2'], ['ui', 0.24, 'uiSoft']]
    rows.forEach(([dot, w, badge], i) => {
      const y = 0.34 - i * 0.18
      glow.push(ui(0.05, 0.05, -0.23, y, dot))
      glow.push(ui(w, 0.032, -0.17 + w / 2, y + 0.022, 'uiSoft'))
      glow.push(ui(w * 0.6, 0.024, -0.17 + (w * 0.6) / 2, y - 0.024, 'uiSoft'))
      glow.push(ui(0.11, 0.045, 0.2, y, badge))
    })
    inner.add(mesh(merge(glow), true))
    halo(inner, 0, 0.95, 0.25, 2.1, '#3fe0ff', 0.55)
  }

  // 02 Services (ERP + B2B): sunucu kulesi + bulut; yanında küçük depo köşesi, bantta ilerleyen koli
  let cloudSmall
  let tetherPacket
  const depot = {}
  {
    const inner = layerGroup('backend', [2.0, 3.0, 1.6], 3.05, 0.6)
    layers.backend.proxy.position.x = 0.3
    const solid = [
      P(box(0.84, 0.08, 0.84), 'plinth', { y: 0.04 }),
      P(box(0.64, 1.22, 0.64), 'metalDark', { y: 0.08 + 0.61 }),
      P(box(0.68, 0.05, 0.68), 'metal', { y: 1.32 }),
      P(cyl(0.05, 0.05, 0.08, 6), 'metal', { y: 1.38 }),
    ]
    // depo köşesi sunucunun sağında: bant arkadan öne akar, koliler önde palete iner.
    // (Önceden bant sunucunun önündeydi ve pergolanın arkasında kalıyordu.)
    const px = 0.98
    const pz = 0.5
    for (const dz of [-0.2, 0, 0.2]) solid.push(P(box(0.56, 0.035, 0.1), 'woodDark', { x: px, z: pz + dz, y: 0.065 }))
    for (const dx of [-0.24, 0, 0.24]) solid.push(P(box(0.07, 0.05, 0.5), 'woodDark', { x: px + dx, z: pz, y: 0.025 }))
    const crate = (x, y, z, s, ry = 0) => {
      solid.push(P(box(s, s * 0.86, s), 'kraft', { x, y: y + (s * 0.86) / 2, z, ry }))
      solid.push(P(box(s * 0.18, 0.006, s + 0.002), 'kraftDark', { x, y: y + s * 0.86 + 0.002, z, ry }))
    }
    crate(px - 0.13, 0.083, pz - 0.12, 0.24, 0.05)
    crate(px + 0.13, 0.083, pz - 0.12, 0.24, -0.04)
    crate(px + 0.12, 0.083, pz + 0.13, 0.22, 0.1)
    crate(px + 0.0, 0.29, pz - 0.1, 0.22, 0.25)
    // taşıma bandı: z ekseninde, sunucunun sağ yanında
    const cx = 0.66
    const cz0 = -0.42
    const cz1 = 0.36
    const cl = cz1 - cz0
    const cmz = (cz0 + cz1) / 2
    for (const z of [cz0 + 0.05, cz1 - 0.05]) for (const dx of [-0.09, 0.09]) solid.push(P(box(0.035, 0.2, 0.035), 'metalDark', { x: cx + dx, z, y: 0.1 }))
    solid.push(P(box(0.17, 0.022, cl), 'dark', { x: cx, z: cmz, y: 0.215 }))
    for (const dx of [-0.1, 0.1]) solid.push(P(box(0.025, 0.045, cl + 0.04), 'metal', { x: cx + dx, z: cmz, y: 0.225 }))
    for (const z of [cz0, cz1]) solid.push(P(cyl(0.03, 0.03, 0.19, 8), 'metal', { x: cx, z, y: 0.215, rz: Math.PI / 2 }))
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
    // bantta ilerleyen koli
    const s = 0.15
    depot.box = mesh(merge([P(box(s, s * 0.86, s), 'kraft', { y: (s * 0.86) / 2 }), P(box(s * 0.18, 0.006, s + 0.002), 'kraftDark', { y: s * 0.86 + 0.002 })]))
    depot.box.position.set(cx, 0.227, cz0)
    depot.z0 = cz0 + 0.06
    depot.z1 = cz1 - 0.06
    inner.add(depot.box)
  }

  // 03 AI (Kento): ayaklı Go tahtası, üstünde taşlar; tripoddaki telefon tahtayı tarar, KataGo önerisi halkası yanıp söner
  const goScan = {}
  const anaMat = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
  const bestMat = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
  const scanMat = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
  disposables.push(anaMat, bestMat, scanMat)
  {
    const inner = layerGroup('automation', [1.5, 1.2, 1.5], 1.12, 0.78)
    layers.automation.anchor.set(-0.12, 0.62, 0.05)
    const TOP = 0.3
    const HALF = 0.43
    const SPAN = 0.68
    const step = SPAN / 8
    const at = (i) => -SPAN / 2 + i * step
    const solid = []
    for (const [x, z] of [[-0.31, -0.31], [0.31, -0.31], [-0.31, 0.31], [0.31, 0.31]]) solid.push(P(cyl(0.045, 0.055, 0.1, 8), 'woodDark', { x, z, y: 0.05 }))
    solid.push(P(box(HALF * 2, 0.2, HALF * 2), 'wood', { y: 0.2 }))
    // 9x9 ızgara ve yıldız noktaları
    for (let i = 0; i < 9; i++) {
      solid.push(P(box(SPAN + 0.006, 0.003, 0.007), 'grid', { y: TOP + 0.0015, z: at(i) }))
      solid.push(P(box(0.007, 0.003, SPAN + 0.006), 'grid', { y: TOP + 0.0015, x: at(i) }))
    }
    for (const [i, j] of [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]]) solid.push(P(cyl(0.014, 0.014, 0.004, 8), 'grid', { x: at(i), z: at(j), y: TOP + 0.003 }))
    // taşlar: küçük bir açılış
    const stones = [
      [2, 6, 'stoneB'], [6, 2, 'stoneW'], [6, 6, 'stoneB'], [2, 2, 'stoneW'], [4, 6, 'stoneB'],
      [5, 3, 'stoneW'], [3, 4, 'stoneB'], [6, 4, 'stoneW'], [2, 4, 'stoneB'], [3, 2, 'stoneW'],
    ]
    for (const [i, j, role] of stones) solid.push(P(new SphereGeometry(0.036, 12, 6), role, { x: at(i), z: at(j), y: TOP + 0.012, sy: 0.42 }))
    // tripod ve telefon (tahtaya arkadan-sağdan bakar)
    const head = new Vector3(0.62, 0.95, -0.6)
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.5
      solid.push(rod(head.clone().add(new Vector3(0, -0.04, 0)), new Vector3(head.x + Math.sin(a) * 0.22, 0, head.z + Math.cos(a) * 0.22), 0.011, 'metalDark', 4))
    }
    solid.push(P(box(0.06, 0.05, 0.06), 'dark', { x: head.x, y: head.y, z: head.z }))
    const target3 = new Vector3(0, TOP, 0)
    const ph = head.clone().add(new Vector3(0, 0.12, 0))
    const M = new Matrix4().lookAt(ph, target3, new Vector3(0, 1, 0))
    M.setPosition(ph)
    const phoneGeo = new ExtrudeGeometry(roundedRect(0.2, 0.38, 0.04), { depth: 0.028, bevelEnabled: false, curveSegments: 2 })
    phoneGeo.translate(0, 0, -0.014)
    const phoneParts = [P(phoneGeo, 'dark'), P(cyl(0.028, 0.028, 0.012, 10), 'metal', { x: -0.045, y: 0.12, z: -0.018, rx: Math.PI / 2 })]
    for (const g of phoneParts) g.applyMatrix4(M)
    solid.push(...phoneParts)
    inner.add(mesh(merge(solid)))
    // tarama ışını: mercekten tahta köşelerine ince çizgiler
    const lens = new Vector3(-0.045, 0.12, -0.03).applyMatrix4(M)
    const beam = []
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam.push(rod(lens, new Vector3(x * (SPAN / 2 + 0.03), TOP + 0.004, z * (SPAN / 2 + 0.03)), 0.004, 'scan', 3))
    // tarama çerçevesi: köşe imleri
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx = x * (SPAN / 2 + 0.03)
      const cz = z * (SPAN / 2 + 0.03)
      beam.push(P(box(0.08, 0.003, 0.01), 'scan', { x: cx - x * 0.04, z: cz, y: TOP + 0.004 }))
      beam.push(P(box(0.01, 0.003, 0.08), 'scan', { x: cx, z: cz - z * 0.04, y: TOP + 0.004 }))
    }
    goScan.beam = mesh(merge(beam), true)
    inner.add(goScan.beam)
    // tahtayı süpüren tarama çizgisi
    goScan.line = new Mesh(new BoxGeometry(SPAN + 0.06, 0.003, 0.014), scanMat)
    goScan.line.position.y = TOP + 0.006
    inner.add(goScan.line)
    disposables.push(goScan.line.geometry)
    goScan.half = SPAN / 2 + 0.02
    // KataGo: önerilen hamle (teal halka + nokta) ve hata işareti (indigo halka)
    const ringGeo = new RingGeometry(0.042, 0.056, 28)
    ringGeo.rotateX(-Math.PI / 2)
    const dotGeo = new CircleGeometry(0.022, 16)
    dotGeo.rotateX(-Math.PI / 2)
    disposables.push(ringGeo, dotGeo)
    const best = new Mesh(ringGeo, bestMat)
    best.position.set(at(5), TOP + 0.008, at(5))
    const bestDot = new Mesh(dotGeo, bestMat)
    bestDot.position.copy(best.position)
    const bad = new Mesh(ringGeo, anaMat)
    bad.position.set(at(5), TOP + 0.03, at(3))
    inner.add(best, bestDot, bad)
    goScan.best = best
    halo(inner, at(5), TOP + 0.05, at(5), 0.5, '#3fe0ff', 0.6)
  }

  // 04 Device (BKS Smart): lamelleri açılıp kapanan pergola, arkada sürgülü cam, altında ışık; direkte ESP32 modülü ve LED
  let led
  let ledHalo
  const ledMat = new MeshBasicMaterial({ toneMapped: false })
  disposables.push(ledMat)
  const pergola = { slats: [] }
  {
    const inner = layerGroup('device', [1.25, 1.05, 1.05], 1.12, 0.78)
    const X = 0.52
    const Z = 0.42
    const Hp = 0.78
    const solid = [P(box(1.16, 0.05, 0.96), 'deck', { y: 0.025 })]
    for (const [x, z] of [[-X, -Z], [X, -Z], [-X, Z], [X, Z]]) solid.push(P(box(0.06, Hp, 0.06), 'frame', { x, z, y: 0.05 + Hp / 2 }))
    for (const z of [-Z, Z]) solid.push(P(box(X * 2 + 0.06, 0.08, 0.06), 'frame', { z, y: 0.05 + Hp + 0.04 }))
    for (const x of [-X, X]) solid.push(P(box(0.06, 0.08, Z * 2 + 0.06), 'frame', { x, y: 0.05 + Hp + 0.04 }))
    // arkada iki sürgülü cam panelin kasası
    solid.push(P(box(X * 2, 0.025, 0.04), 'frame', { z: -Z, y: 0.065 }))
    for (const x of [-0.25, 0.02]) solid.push(P(box(0.02, Hp - 0.04, 0.02), 'frame', { x, z: -Z + 0.025, y: 0.05 + Hp / 2 }))
    // ESP32 modülü (ön sağ direkte)
    solid.push(P(box(0.11, 0.16, 0.025), 'pcb', { x: X, y: 0.42, z: Z + 0.042 }))
    solid.push(P(box(0.07, 0.07, 0.012), 'metal', { x: X, y: 0.4, z: Z + 0.06 }))
    inner.add(mesh(merge(solid)))
    const glow = [
      P(box(0.5, Hp - 0.06, 0.012), 'pane', { x: -0.27, z: -Z + 0.012, y: 0.05 + Hp / 2 }),
      P(box(0.44, Hp - 0.06, 0.012), 'pane', { x: 0.22, z: -Z + 0.035, y: 0.05 + Hp / 2 }),
      // kirişlerin altında LED şerit
      P(box(X * 2 - 0.04, 0.012, 0.02), 'slot', { z: Z - 0.04, y: 0.05 + Hp - 0.006 }),
      P(box(X * 2 - 0.04, 0.012, 0.02), 'slot', { z: -Z + 0.06, y: 0.05 + Hp - 0.006 }),
    ]
    inner.add(mesh(merge(glow), true))
    // lameller: uzun eksen x, kendi ekseninde döner
    const slatGeo = merge([P(box(X * 2 - 0.05, 0.012, 0.07), 'metal')])
    geos.push(slatGeo)
    const n = 6
    for (let i = 0; i < n; i++) {
      const m = new Mesh(slatGeo, matSolid)
      if (useShadows) {
        m.castShadow = true
        m.receiveShadow = true
      }
      m.position.set(0, 0.05 + Hp + 0.045, -Z + 0.06 + (i * (Z * 2 - 0.12)) / (n - 1))
      inner.add(m)
      pergola.slats.push(m)
    }
    pergola.light = halo(inner, 0, 0.35, 0, 1.7, '#3fe0ff', 0.45)
    led = new Mesh(new IcosahedronGeometry(0.026, 1), ledMat)
    led.position.set(X, 0.53, Z + 0.05)
    inner.add(led)
    disposables.push(led.geometry)
    ledHalo = halo(inner, X, 0.53, Z + 0.08, 0.5, '#3fe0ff', 1)
  }

  // Merkez: yazılımcının stüdyosu. Solda tek eğimli çatılı, önü boydan cam çalışma odası
  // (içeride masa, iki ekran, sandalye, sarkıt lamba, saksı); sağda biraz geride, ahşap
  // kaplı giriş bölümü (kapı, saçak, aplik). Çatıda güneş panelleri, girişin üstünde çanak
  // anten ve ucunda ışık yanıp sönen direk. Kamera önden baktığı için ön cephe katmanlı.
  let corePoint
  let mastMat
  const matGlassT = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false })
  disposables.push(matGlassT)
  {
    const inner = layerGroup('core', [1.8, 1.5, 1.4], 1.62, 1.38)
    const B = 0.13 // zemin kotu (kaide üstü)
    // çalışma odası
    const x0 = -0.8
    const x1 = 0.2
    const W1 = x1 - x0
    const cx = (x0 + x1) / 2
    const D = 1.0
    const zf = D / 2
    const zb = -D / 2
    const Hb = 0.72 // arka duvar
    const Hf = 0.86 // ön (cam) yüz
    const t = 0.05 // duvar kalınlığı
    const slope = Math.atan2(Hf - Hb, D)
    const yAt = (z) => B + Hb + ((z - zb) / D) * (Hf - Hb)
    // giriş bölümü
    const e0 = 0.2
    const e1 = 0.74
    const ecx = (e0 + e1) / 2
    const EW = e1 - e0
    const ezf = 0.4
    const ezb = -0.42
    const eD = ezf - ezb
    const ecz = (ezf + ezb) / 2
    const H2 = 0.62

    const solid = [
      P(cyl(1.34, 1.38, 0.03, 14), 'plaza', { y: 0.015 }),
      P(box(1.84, 0.1, 1.38), 'plinth', { y: 0.08 }),
      // kapı önünde basamak ve yola uzanan taşlar
      P(box(0.34, 0.05, 0.12), 'stone', { x: 0.47, y: 0.055, z: 0.75 }),
      P(box(0.22, 0.02, 0.13), 'stone', { x: 0.5, y: 0.035, z: 0.93, ry: 0.08 }),
      P(box(0.2, 0.02, 0.12), 'stone', { x: 0.56, y: 0.035, z: 1.1, ry: -0.1 }),
      // oda: arka duvar, yan duvarlar (eğimli üst kenar)
      P(box(W1, Hb, t), 'wall', { x: cx, y: B + Hb / 2, z: zb + t / 2 }),
    ]
    const sideShape = new Shape()
    sideShape.moveTo(zb, 0)
    sideShape.lineTo(zf, 0)
    sideShape.lineTo(zf, Hf)
    sideShape.lineTo(zb, Hb)
    sideShape.lineTo(zb, 0)
    for (const x of [x0 + t / 2, x1 - t / 2]) {
      const g = new ExtrudeGeometry(sideShape, { depth: t, bevelEnabled: false })
      g.translate(0, 0, -t / 2)
      solid.push(P(g, 'wall', { x, y: B, ry: -Math.PI / 2 }))
    }
    // tek eğimli çatı: önde derin saçak, ön kenarda teal şerit
    const rz0 = zb - 0.06
    const rz1 = zf + 0.1
    const rLen = (rz1 - rz0) / Math.cos(slope)
    const rzc = (rz0 + rz1) / 2
    const roofT = 0.05
    solid.push(P(box(W1 + 0.1, roofT, rLen), 'roof', { x: cx, y: yAt(rzc) + roofT / 2, z: rzc, rx: -slope }))
    solid.push(P(box(W1 + 0.1, 0.026, 0.03), 'accent', { x: cx, y: yAt(rz1) + 0.01, z: rz1 + 0.01, rx: -slope }))
    // güneş panelleri: çatı eğimine yatık iki sıra
    for (const [pz, px] of [[-0.18, cx - 0.22], [-0.18, cx + 0.22], [0.22, cx - 0.22], [0.22, cx + 0.22]]) {
      const y = yAt(pz) + roofT + 0.022
      solid.push(P(box(0.4, 0.016, 0.34), 'solarLine', { x: px, y, z: pz, rx: -slope }))
      solid.push(P(box(0.37, 0.018, 0.31), 'solar', { x: px, y: y + 0.002, z: pz, rx: -slope }))
      for (const k of [-1, 0, 1]) solid.push(P(box(0.005, 0.02, 0.31), 'solarLine', { x: px + k * 0.092, y: y + 0.003, z: pz, rx: -slope }))
    }
    // ön cephe: cam kasası (eşik, üst kayıt, iki dikme ve kenarlar)
    const gH = Hf - 0.02
    solid.push(P(box(W1, 0.04, 0.06), 'frame', { x: cx, y: B + 0.02, z: zf }))
    solid.push(P(box(W1, 0.04, 0.06), 'frame', { x: cx, y: B + gH, z: zf }))
    for (const x of [x0 + 0.02, x0 + 0.19, x1 - 0.19, x1 - 0.02]) solid.push(P(box(0.03, gH, 0.06), 'frame', { x, y: B + gH / 2, z: zf }))
    // önde alçak çalılar
    solid.push(P(new IcosahedronGeometry(0.09, 0), 'leaf', { x: x0 + 0.12, y: B + 0.06, z: zf + 0.12, sy: 0.75 }))
    solid.push(P(new IcosahedronGeometry(0.07, 0), 'tree0', { x: x0 + 0.27, y: B + 0.05, z: zf + 0.11, sy: 0.75, ry: 0.6 }))

    // giriş bölümü: ahşap kaplı gövde, düz çatı ve parapet
    solid.push(P(box(EW, H2, eD), 'clad', { x: ecx, y: B + H2 / 2, z: ecz }))
    const door = { x: 0.5, w: 0.2, h: 0.46 }
    for (let x = e0 + 0.04; x < e1 - 0.02; x += 0.06) {
      if (Math.abs(x - door.x) < door.w / 2 + 0.02) continue
      solid.push(P(box(0.012, H2 - 0.02, 0.008), 'cladDark', { x, y: B + H2 / 2, z: ezf + 0.004 }))
    }
    solid.push(P(box(EW + 0.06, 0.05, eD + 0.06), 'roof', { x: ecx, y: B + H2 + 0.025, z: ecz }))
    solid.push(P(box(EW + 0.06, 0.018, 0.02), 'accent', { x: ecx, y: B + H2 + 0.01, z: ezf + 0.035 }))
    // kapı, kolu, üstünde ince saçak
    solid.push(P(box(door.w + 0.04, door.h + 0.03, 0.02), 'frame', { x: door.x, y: B + (door.h + 0.03) / 2, z: ezf + 0.006 }))
    solid.push(P(box(door.w, door.h, 0.02), 'dark', { x: door.x, y: B + door.h / 2, z: ezf + 0.012 }))
    solid.push(P(box(0.012, 0.1, 0.02), 'metal', { x: door.x + door.w / 2 - 0.035, y: B + 0.24, z: ezf + 0.028 }))
    solid.push(P(box(door.w + 0.12, 0.022, 0.13), 'roof', { x: door.x, y: B + door.h + 0.07, z: ezf + 0.065 }))
    // çatıda iklimlendirme kutusu, çanak anten ve direk
    const rTop = B + H2 + 0.05
    solid.push(P(box(0.16, 0.08, 0.14), 'metal', { x: e1 - 0.13, y: rTop + 0.04, z: ezb + 0.14 }))
    solid.push(P(cyl(0.018, 0.026, 0.12, 6), 'metalDark', { x: e0 + 0.14, y: rTop + 0.06, z: ezb + 0.16 }))
    solid.push(P(new CylinderGeometry(0.12, 0.03, 0.04, 12), 'arm', { x: e0 + 0.14, y: rTop + 0.16, z: ezb + 0.19, rx: 0.6, rz: -0.25 }))
    solid.push(rod(new Vector3(e0 + 0.14, rTop + 0.14, ezb + 0.18), new Vector3(e0 + 0.16, rTop + 0.22, ezb + 0.3), 0.006, 'metalDark', 4))
    const mastTop = new Vector3(e1 - 0.1, rTop + 0.42, ezb + 0.32)
    solid.push(rod(new Vector3(mastTop.x, rTop, mastTop.z), mastTop, 0.009, 'metalDark', 5))
    for (const h of [0.14, 0.26]) solid.push(P(box(0.08, 0.006, 0.006), 'metalDark', { x: mastTop.x, y: rTop + h, z: mastTop.z }))
    inner.add(mesh(merge(solid)))

    // oda içi: gölge almaz ki cam ardında bulanık durmasın. Kamera yukarıdan baktığı için
    // masa camın ortasına yakın ve alçak: ekranlar saçağın altından görünsün.
    const dz = -0.2 // masa ekseni
    const dY = 0.2 // masa yüksekliği
    const mY = B + dY + 0.1 // ekran merkezi
    const mz = dz - 0.05
    const room = [
      P(box(W1 - 2 * t, 0.012, D - t - 0.02), 'floorIn', { x: cx, y: B + 0.006, z: -0.01 }),
      // masa: tabla ve ayaklar
      P(box(0.64, 0.024, 0.19), 'wall', { x: cx, y: B + dY, z: dz }),
      P(box(0.022, dY, 0.17), 'frame', { x: cx - 0.3, y: B + dY / 2, z: dz }),
      P(box(0.022, dY, 0.17), 'frame', { x: cx + 0.3, y: B + dY / 2, z: dz }),
      // iki ekranın kasası ve ayakları
      P(box(0.24, 0.15, 0.016), 'frame', { x: cx - 0.13, y: mY, z: mz - 0.008, ry: 0.12 }),
      P(box(0.24, 0.15, 0.016), 'frame', { x: cx + 0.13, y: mY, z: mz - 0.008, ry: -0.12 }),
      P(box(0.02, 0.06, 0.02), 'frame', { x: cx - 0.13, y: B + dY + 0.03, z: mz - 0.01 }),
      P(box(0.02, 0.06, 0.02), 'frame', { x: cx + 0.13, y: B + dY + 0.03, z: mz - 0.01 }),
      // klavye
      P(box(0.2, 0.008, 0.06), 'metal', { x: cx, y: B + dY + 0.016, z: dz + 0.05 }),
      // sandalye: sırtı bize dönük
      P(cyl(0.012, 0.012, 0.1, 5), 'metalDark', { x: cx + 0.02, y: B + 0.05, z: dz + 0.22 }),
      P(cyl(0.075, 0.075, 0.012, 5), 'metalDark', { x: cx + 0.02, y: B + 0.01, z: dz + 0.22 }),
      P(box(0.16, 0.028, 0.14), 'seat', { x: cx + 0.02, y: B + 0.115, z: dz + 0.22 }),
      P(box(0.16, 0.15, 0.028), 'seat', { x: cx + 0.02, y: B + 0.2, z: dz + 0.3, rx: -0.12 }),
      // saksıda bitki (sol ön köşe) ve sarkıt lamba
      P(cyl(0.045, 0.035, 0.09, 8), 'kraftDark', { x: x0 + 0.13, y: B + 0.045, z: 0.2 }),
      P(new IcosahedronGeometry(0.085, 0), 'leaf', { x: x0 + 0.13, y: B + 0.15, z: 0.2, sy: 1.3 }),
      P(cyl(0.003, 0.003, 0.2, 3), 'metalDark', { x: cx, y: yAt(dz) - 0.1, z: dz }),
      P(new ConeGeometry(0.06, 0.05, 8, 1, true), 'dark', { x: cx, y: yAt(dz) - 0.21, z: dz }),
    ]
    const roomMesh = mesh(merge(room))
    roomMesh.receiveShadow = false
    roomMesh.castShadow = false
    inner.add(roomMesh)

    const glow = [
      // içeriyi aydınlatan arka duvar yüzü
      P(box(W1 - 2 * t, Hb - 0.02, 0.006), 'roomLit', { x: cx, y: B + (Hb - 0.02) / 2, z: zb + t + 0.004 }),
      // ekranlar
      P(box(0.218, 0.128, 0.006), 'monitor', { x: cx - 0.13, y: mY, z: mz, ry: 0.12 }),
      P(box(0.218, 0.128, 0.006), 'monitor', { x: cx + 0.13, y: mY, z: mz, ry: -0.12 }),
      // lamba ampulü ve kapı apliği
      P(new IcosahedronGeometry(0.022, 0), 'bulb', { x: cx, y: yAt(dz) - 0.235, z: dz }),
      P(box(0.04, 0.05, 0.02), 'bulb', { x: door.x - door.w / 2 - 0.06, y: B + 0.38, z: ezf + 0.014 }),
    ]
    // ekranlarda kod satırları
    const code = [[0.045, 0.1, 'ui'], [0.022, 0.13, 'uiSoft'], [0, 0.08, 'ui2'], [-0.022, 0.11, 'uiSoft'], [-0.045, 0.06, 'ui']]
    for (const [mx, ry] of [[cx - 0.13, 0.12], [cx + 0.13, -0.12]]) {
      code.forEach(([dy, w, role], i) => {
        const indent = i % 2 ? 0.02 : 0
        const lx = -0.085 + indent + w / 2
        const g = P(box(w, 0.011, 0.004), role, { x: lx, y: dy, z: 0.006 })
        g.applyMatrix4(new Matrix4().makeRotationY(ry))
        g.translate(mx, mY, mz)
        glow.push(g)
      })
    }
    inner.add(mesh(merge(glow), true))

    // ön cam: yarı saydam
    const glass = mesh(merge([P(box(W1 - 0.04, gH - 0.04, 0.008), 'glass', { x: cx, y: B + gH / 2, z: zf + 0.005 })]), true)
    glass.material = matGlassT
    glass.renderOrder = 1
    inner.add(glass)

    // direğin ucunda yanıp sönen ışık
    mastMat = new MeshBasicMaterial({ toneMapped: false })
    disposables.push(mastMat)
    const mastLed = new Mesh(new IcosahedronGeometry(0.018, 1), mastMat)
    mastLed.position.copy(mastTop).add(new Vector3(0, 0.015, 0))
    inner.add(mastLed)
    disposables.push(mastLed.geometry)

    halo(inner, cx, 0.5, zf + 0.25, 2.1, '#3fe0ff', 0.45)
    corePoint = new PointLight('#5fe6ff', 0, 3.2, 1.6)
    corePoint.position.set(cx, B + 0.5, zf - 0.25)
    inner.add(corePoint)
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
    bestMat.color.set(currentTheme === 'dark' ? '#3fe0ff' : '#0c8494')
    anaMat.color.set(currentTheme === 'dark' ? '#a08bff' : '#6a4fd6')
    matCloud.opacity = currentTheme === 'dark' ? 0.82 : 1
    matGlassT.opacity = currentTheme === 'dark' ? 0.16 : 0.24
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

    // depo: koli bantta ilerler, uçlarda belirip kaybolur
    {
      const k = isReduced ? 0.45 : (t * 0.12) % 1
      depot.box.position.z = depot.z0 + (depot.z1 - depot.z0) * k
      depot.box.scale.setScalar(Math.min(1, Math.min(k, 1 - k) * 10))
    }
    // Kento: tarama çizgisi tahtayı süpürür, öneri halkası nefes alır
    {
      const sweep = isReduced ? 0.5 : (t * 0.22) % 1
      goScan.line.position.z = -goScan.half + sweep * goScan.half * 2
      const Lg = LIGHTS[currentTheme]
      scanMat.opacity = (isReduced ? 0.5 : Math.sin(sweep * Math.PI)) * 0.85
      const pulse = isReduced ? 1 : 0.55 + 0.45 * Math.sin(t * 2.2)
      bestMat.opacity = 0.95 * pulse
      anaMat.opacity = 0.9 * (isReduced ? 1 : 0.6 + 0.4 * Math.sin(t * 2.2 + 1.6))
      goScan.best.scale.setScalar(1 + (1 - pulse) * 0.25)
      scanMat.color.set(Lg.scan)
    }
    // pergola: lameller yavaşça açılıp kapanır
    {
      const open = isReduced ? 0.7 : 0.5 + 0.5 * Math.sin(t * 0.35)
      // Kamera önden ~25° yukarıdan bakıyor: lameller kameradan uzağa (eksi yöne) eğilince
      // aralar görüş çizgisine paralel olur ve altı görünür. Artı yön aradaki boşluğu kapatıyordu.
      for (const m of pergola.slats) m.rotation.x = -(0.2 + open * 1.2)
    }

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
    const blink = isReduced ? 1 : (t % 2.4) < 0.18 ? 1 : 0
    mastMat.color.set(Lt.led[0]).lerp(tmp.set(Lt.led[1]), blink)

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
  // Etiket kartının örtmemesi gereken noktalar (ekran pikseli): nesne gövdeleri.
  const avoidLocal = []
  for (const L of Object.values(layers)) {
    avoidLocal.push({ key: L.key, obj: L.g, p: new Vector3(0, 0.25, 0) }, { key: L.key, obj: L.g, p: new Vector3(0, L.anchor.y * 0.55, 0) })
  }
  avoidLocal.push({ key: 'automation', obj: layers.automation.g, p: new Vector3(0, 0.3, 0) })
  avoidLocal.push({ key: 'automation', obj: layers.automation.g, p: new Vector3(0.62, 1.0, -0.6) })
  avoidLocal.push({ key: 'backend', obj: layers.backend.g, p: new Vector3(0.86, 0.3, 0) })
  avoidLocal.push({ key: 'backend', obj: layers.backend.g, p: new Vector3(0, 0.3, 0.66) })
  avoidLocal.push({ key: 'device', obj: layers.device.g, p: new Vector3(0, 0.85, 0) })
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
