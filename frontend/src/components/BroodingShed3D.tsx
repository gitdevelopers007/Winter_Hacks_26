import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Maximize2, Minimize2, Pause, Play, RotateCcw, ShieldAlert, ThermometerSnowflake, VideoOff } from 'lucide-react'

export type ShedScenario = 'normal' | 'cold_draft' | 'co_hazard'
export type CameraPreset = 'overview' | 'zone_b' | 'overhead' | 'gas_beacon'

const PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  overview: { pos: [11.5, 8.2, 12.2], target: [0, 0.8, 0], label: 'Overview' },
  zone_b: { pos: [6.8, 3.6, 5.8], target: [2.2, 0.45, -1.8], label: 'Zone B draft' },
  overhead: { pos: [0, 10.6, 5.6], target: [0, 0.25, -0.2], label: 'Overhead cam' },
  gas_beacon: { pos: [-1.4, 2.35, 2.8], target: [-4.62, 1.92, -0.3], label: 'Gas beacon' },
}

const SCENARIO_META: Record<ShedScenario, { label: string; tempB: string; co: string; cam: string; note: string; pill: string }> = {
  normal: {
    label: 'Normal brooding',
    tempB: '30.8°C',
    co: '2.2 ppm',
    cam: 'Clear',
    note: 'Chicks forage evenly across Zones A–D beneath balanced brooder warmth.',
    pill: 'pill-ok',
  },
  cold_draft: {
    label: 'Cold draft cluster',
    tempB: '25.8°C',
    co: '4.1 ppm',
    cam: 'Clear',
    note: 'North-east parda seam leaks icy air; chicks huddle tightly in Zone B.',
    pill: 'pill-warn',
  },
  co_hazard: {
    label: 'CO hazard (cam blind)',
    tempB: '30.4°C',
    co: '55.0 ppm',
    cam: 'Occluded',
    note: 'Overhead camera is blinded, yet the independent gas beacon strobes crimson.',
    pill: 'pill-crit',
  },
}

interface ChickState {
  group: THREE.Group
  angle: number
  speed: number
  radius: number
  baseX: number
  baseZ: number
  phase: number
  huddleX: number
  huddleZ: number
}

export function BroodingShed3D({
  scenario,
  onScenarioChange,
  compact = false,
}: {
  scenario: ShedScenario
  onScenarioChange: (next: ShedScenario) => void
  compact?: boolean
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const scenarioRef = useRef<ShedScenario>(scenario)
  const playingRef = useRef(true)
  const presetRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: new THREE.Vector3(...PRESETS.overview.pos),
    target: new THREE.Vector3(...PRESETS.overview.target),
    active: false,
  })
  const replayTriggerRef = useRef(false)

  const [preset, setPreset] = useState<CameraPreset>('overview')
  const [playing, setPlaying] = useState(true)
  const [isFs, setIsFs] = useState(false)
  const [webglError, setWebglError] = useState<string | null>(null)

  useEffect(() => {
    scenarioRef.current = scenario
  }, [scenario])

  useEffect(() => {
    playingRef.current = playing
  }, [playing])

  const jumpPreset = (next: CameraPreset) => {
    setPreset(next)
    const p = PRESETS[next]
    presetRef.current = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
      active: true,
    }
  }

  const replayIntro = () => {
    setPreset('overview')
    replayTriggerRef.current = true
  }

  const toggleFullscreen = async () => {
    const el = wrapRef.current
    if (!el) return
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // ignore unsupported fullscreen API errors
    }
  }

  useEffect(() => {
    const onFs = () => setIsFs(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reducedMotion) {
      setPlaying(false)
      playingRef.current = false
    }

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      setWebglError('WebGL is unavailable in this browser. Interactive 3D requires hardware or software WebGL support.')
      return
    }

    const width = Math.max(container.clientWidth, 320)
    const height = Math.max(container.clientHeight, 320)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    // Atmospheric crisp winter-farm dusk sky (consistent from all 360 degrees)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#6a8fa8')
    scene.fog = new THREE.Fog('#7a9db3', 20, 56)

    const skyCanvas = document.createElement('canvas')
    skyCanvas.width = 4
    skyCanvas.height = 256
    const sctx = skyCanvas.getContext('2d')
    if (sctx) {
      const grad = sctx.createLinearGradient(0, 0, 0, 256)
      grad.addColorStop(0.0, '#1d364a')
      grad.addColorStop(0.42, '#3d637f')
      grad.addColorStop(0.68, '#7fa1b5')
      grad.addColorStop(0.84, '#b8cbd4')
      grad.addColorStop(1.0, '#4f6a47')
      sctx.fillStyle = grad
      sctx.fillRect(0, 0, 4, 256)
    }
    const skyTex = new THREE.CanvasTexture(skyCanvas)
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(52, 28, 18),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false }),
    )
    scene.add(skyDome)

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 110)
    camera.position.set(15.5, 11.2, 16.0)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enableRotate = true
    controls.enableZoom = true
    controls.enablePan = true
    controls.minAzimuthAngle = -Infinity
    controls.maxAzimuthAngle = Infinity
    controls.minPolarAngle = 0.08
    controls.maxPolarAngle = Math.PI / 2.08
    controls.minDistance = 4.2
    controls.maxDistance = 28
    controls.target.set(0, 0.8, 0)
    controls.update()

    // Pause auto-orbit & preset glide immediately when user drags, zooms, or pinches (true 360° freedom)
    const onControlStart = () => {
      presetRef.current.active = false
      if (playingRef.current) {
        playingRef.current = false
        setPlaying(false)
      }
    }
    controls.addEventListener('start', onControlStart)

    // Balanced outdoor daylight-dusk + warm brooder interior lighting
    const hemi = new THREE.HemisphereLight('#d6e8f5', '#4b5c3e', 0.92)
    scene.add(hemi)

    const rim = new THREE.DirectionalLight('#b7d9f2', 0.65)
    rim.position.set(14, 12, -12)
    scene.add(rim)

    const keyLight = new THREE.DirectionalLight('#fff1dc', 0.95)
    keyLight.position.set(-10, 15, 12)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.width = 1024
    keyLight.shadow.mapSize.height = 1024
    keyLight.shadow.camera.left = -14
    keyLight.shadow.camera.right = 14
    keyLight.shadow.camera.top = 14
    keyLight.shadow.camera.bottom = -14
    scene.add(keyLight)

    // Brooder warm amber glow light
    const brooderLight = new THREE.PointLight('#ff9b3d', 5.2, 14, 1.4)
    brooderLight.position.set(0, 2.75, 0)
    brooderLight.castShadow = true
    scene.add(brooderLight)

    // Independent gas beacon light
    const beaconLight = new THREE.PointLight('#1fa855', 1.4, 7.5, 1.6)
    beaconLight.position.set(-4.3, 2.35, -0.3)
    scene.add(beaconLight)

    // Procedural natural green agricultural pasture terrain (replaces empty grid!)
    const grassCanvas = document.createElement('canvas')
    grassCanvas.width = 256
    grassCanvas.height = 256
    const gctx = grassCanvas.getContext('2d')
    if (gctx) {
      gctx.fillStyle = '#4e6f3d'
      gctx.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 3600; i++) {
        const x = (i * 97) % 256
        const y = (i * 151 + Math.floor(i / 32) * 7) % 256
        gctx.fillStyle = i % 3 === 0 ? '#3f5d31' : i % 3 === 1 ? '#5d8149' : '#6b874d'
        gctx.fillRect(x, y, (i % 5) + 2, 3)
      }
    }
    const grassTex = new THREE.CanvasTexture(grassCanvas)
    grassTex.wrapS = THREE.RepeatWrapping
    grassTex.wrapT = THREE.RepeatWrapping
    grassTex.repeat.set(16, 16)

    const outerFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0.0 }),
    )
    outerFloor.rotation.x = -Math.PI / 2
    outerFloor.position.y = -0.18
    outerFloor.receiveShadow = true
    scene.add(outerFloor)

    // Compacted gravel farm apron & driveway under the poultry shed
    const gravelApron = new THREE.Mesh(
      new THREE.BoxGeometry(14.0, 0.04, 11.2),
      new THREE.MeshStandardMaterial({ color: '#8f887b', roughness: 0.95, metalness: 0.0 }),
    )
    gravelApron.position.y = -0.16
    gravelApron.receiveShadow = true
    scene.add(gravelApron)

    // 18 Natural Multi-Tiered Farm Trees ringing all 360 degrees (grounded on terrain)
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c422c', roughness: 0.92 })
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: '#2e5128', roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: '#396231', roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: '#457138', roughness: 0.88 }),
    ]
    const trunkGeom = new THREE.CylinderGeometry(0.14, 0.24, 1.8, 8)
    const coneBotGeom = new THREE.ConeGeometry(1.35, 2.2, 9)
    const coneMidGeom = new THREE.ConeGeometry(1.05, 1.9, 9)
    const coneTopGeom = new THREE.ConeGeometry(0.68, 1.5, 9)

    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + (i % 3) * 0.09
      const dist = 12.2 + (i % 4) * 2.6
      const tx = Math.cos(ang) * dist
      const tz = Math.sin(ang) * dist * 0.88
      const scale = 0.82 + (i % 4) * 0.16
      const lm = leafMats[i % leafMats.length]

      const tree = new THREE.Group()
      tree.position.set(tx, -0.18, tz)
      tree.scale.setScalar(scale)

      const trunk = new THREE.Mesh(trunkGeom, trunkMat)
      trunk.position.y = 0.9
      trunk.castShadow = true
      tree.add(trunk)

      const c1 = new THREE.Mesh(coneBotGeom, lm)
      c1.position.y = 2.1
      c1.castShadow = true
      tree.add(c1)

      const c2 = new THREE.Mesh(coneMidGeom, lm)
      c2.position.y = 3.25
      c2.castShadow = true
      tree.add(c2)

      const c3 = new THREE.Mesh(coneTopGeom, lm)
      c3.position.y = 4.25
      c3.castShadow = true
      tree.add(c3)

      scene.add(tree)
    }

    // Subtle 4-sided wooden farm yard perimeter fence (consistent from 360°)
    const fenceWoodMat = new THREE.MeshStandardMaterial({ color: '#6b5540', roughness: 0.9 })
    const fPostGeom = new THREE.BoxGeometry(0.14, 1.15, 0.14)
    for (let fx = -10; fx <= 10; fx += 2.5) {
      const pN = new THREE.Mesh(fPostGeom, fenceWoodMat)
      pN.position.set(fx, 0.39, -8.5)
      scene.add(pN)
      const pS = new THREE.Mesh(fPostGeom, fenceWoodMat)
      pS.position.set(fx, 0.39, 8.5)
      scene.add(pS)
    }
    for (let fz = -8.5; fz <= 8.5; fz += 2.83) {
      const pW = new THREE.Mesh(fPostGeom, fenceWoodMat)
      pW.position.set(-10, 0.39, fz)
      scene.add(pW)
      const pE = new THREE.Mesh(fPostGeom, fenceWoodMat)
      pE.position.set(10, 0.39, fz)
      scene.add(pE)
    }
    const railH = new THREE.BoxGeometry(20.2, 0.08, 0.06)
    const railV = new THREE.BoxGeometry(0.06, 0.08, 17.2)
    ;[0.35, 0.78].forEach((ry) => {
      const rN = new THREE.Mesh(railH, fenceWoodMat)
      rN.position.set(0, ry, -8.5)
      scene.add(rN)
      const rS = new THREE.Mesh(railH, fenceWoodMat)
      rS.position.set(0, ry, 8.5)
      scene.add(rS)
      const rW = new THREE.Mesh(railV, fenceWoodMat)
      rW.position.set(-10, ry, 0)
      scene.add(rW)
      const rE = new THREE.Mesh(railV, fenceWoodMat)
      rE.position.set(10, ry, 0)
      scene.add(rE)
    })

    // Subtle floating outdoor winter pollen/mist motes (kept outside shed)
    const moteCount = 60
    const motePos = new Float32Array(moteCount * 3)
    for (let i = 0; i < moteCount; i++) {
      const ang = (i / moteCount) * Math.PI * 2 + (i % 5) * 0.3
      const rad = 7.6 + (i % 5) * 1.5
      motePos[i * 3] = Math.cos(ang) * rad
      motePos[i * 3 + 1] = 1.0 + (i % 6) * 0.65
      motePos[i * 3 + 2] = Math.sin(ang) * rad * 0.85
    }
    const moteGeom = new THREE.BufferGeometry()
    moteGeom.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
    const motePoints = new THREE.Points(
      moteGeom,
      new THREE.PointsMaterial({ color: '#eef5f8', size: 0.075, transparent: true, opacity: 0.35 }),
    )
    scene.add(motePoints)

    // Shed concrete curb + rice-husk litter floor
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.22, 8.2),
      new THREE.MeshStandardMaterial({ color: '#39332c', roughness: 0.9 }),
    )
    slab.position.y = -0.09
    slab.receiveShadow = true
    scene.add(slab)

    // Procedural rice-husk litter texture (warm mottled straw/grain)
    const litterCanvas = document.createElement('canvas')
    litterCanvas.width = 256
    litterCanvas.height = 256
    const lctx = litterCanvas.getContext('2d')
    if (lctx) {
      lctx.fillStyle = '#b4915c'
      lctx.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 2400; i++) {
        const x = (i * 73) % 256
        const y = (i * 137 + Math.floor(i / 40) * 11) % 256
        lctx.fillStyle = i % 3 === 0 ? '#9c7a47' : i % 3 === 1 ? '#c8a872' : '#7f6236'
        lctx.fillRect(x, y, (i % 4) + 1, 2)
      }
    }
    const litterTex = new THREE.CanvasTexture(litterCanvas)
    litterTex.wrapS = THREE.RepeatWrapping
    litterTex.wrapT = THREE.RepeatWrapping
    litterTex.repeat.set(4, 3)

    const litter = new THREE.Mesh(
      new THREE.BoxGeometry(9.8, 0.08, 7.4),
      new THREE.MeshStandardMaterial({ map: litterTex, roughness: 0.96, metalness: 0.0 }),
    )
    litter.position.y = 0.04
    litter.receiveShadow = true
    scene.add(litter)

    // Subtle 4-zone floor dividers (A, B, C, D)
    const lineMat = new THREE.LineBasicMaterial({ color: '#2b5e3f', transparent: true, opacity: 0.65 })
    const gridPts = [
      new THREE.Vector3(-4.9, 0.095, 0), new THREE.Vector3(4.9, 0.095, 0),
      new THREE.Vector3(0, 0.095, -3.7), new THREE.Vector3(0, 0.095, 3.7),
    ]
    const gridGeom = new THREE.BufferGeometry().setFromPoints(gridPts)
    const gridLines = new THREE.LineSegments(gridGeom, lineMat)
    scene.add(gridLines)

    // Zone B thermal highlight pad (soft amber when cold draft huddles)
    const zoneBPadMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.0 })
    const zoneBPad = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 3.5), zoneBPadMat)
    zoneBPad.rotation.x = -Math.PI / 2
    zoneBPad.position.set(2.45, 0.09, -1.85)
    scene.add(zoneBPad)

    // Shed timber/steel corner posts & roof rails (open cutaway front)
    const postMat = new THREE.MeshStandardMaterial({ color: '#2c3531', roughness: 0.55, metalness: 0.5 })
    const postGeom = new THREE.BoxGeometry(0.18, 4.2, 0.18)
    const corners: [number, number][] = [
      [-5.0, -3.8], [5.0, -3.8], [-5.0, 3.8], [5.0, 3.8],
      [0, -3.8],
    ]
    corners.forEach(([x, z]) => {
      const post = new THREE.Mesh(postGeom, postMat)
      post.position.set(x, 2.1, z)
      post.castShadow = true
      scene.add(post)
    })

    // Top structural beams
    const beamH = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.16, 0.16), postMat)
    beamH.position.set(0, 4.18, -3.8)
    scene.add(beamH)
    const beamFront = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.12, 0.12), postMat)
    beamFront.position.set(0, 4.18, 3.8)
    scene.add(beamFront)
    const beamLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 7.8), postMat)
    beamLeft.position.set(-5.0, 4.18, 0)
    scene.add(beamLeft)
    const beamRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 7.8), postMat)
    beamRight.position.set(5.0, 4.18, 0)
    scene.add(beamRight)

    // Back Parda curtain (semi-translucent woven tarp)
    const pardaLeft = new THREE.Mesh(
      new THREE.PlaneGeometry(4.9, 3.4),
      new THREE.MeshStandardMaterial({ color: '#d8d2c3', roughness: 0.85, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
    )
    pardaLeft.position.set(-2.45, 2.1, -3.76)
    scene.add(pardaLeft)

    // Right-back Parda curtain (Zone B seam — lifts/flaps when cold_draft!)
    const pardaB = new THREE.Mesh(
      new THREE.PlaneGeometry(4.9, 3.4),
      new THREE.MeshStandardMaterial({ color: '#d8d2c3', roughness: 0.85, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
    )
    pardaB.position.set(2.45, 2.1, -3.76)
    scene.add(pardaB)

    // Right sidewall curtain
    const pardaSide = new THREE.Mesh(
      new THREE.PlaneGeometry(7.4, 3.4),
      new THREE.MeshStandardMaterial({ color: '#cfc8b6', roughness: 0.88, side: THREE.DoubleSide, transparent: true, opacity: 0.42 }),
    )
    pardaSide.rotation.y = Math.PI / 2
    pardaSide.position.set(4.96, 2.1, 0)
    scene.add(pardaSide)

    // Glowing overhead Brooder Heater Hood
    const hoodMat = new THREE.MeshStandardMaterial({ color: '#3b423f', metalness: 0.72, roughness: 0.32, side: THREE.DoubleSide })
    const hood = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.78, 28, 1, true), hoodMat)
    hood.position.set(0, 3.18, 0)
    hood.castShadow = true
    scene.add(hood)

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), hoodMat)
    rod.position.set(0, 3.85, 0)
    scene.add(rod)

    const bulbMat = new THREE.MeshStandardMaterial({ color: '#ffb84d', emissive: '#ff8a1f', emissiveIntensity: 2.2, roughness: 0.2 })
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), bulbMat)
    bulb.position.set(0, 2.86, 0)
    scene.add(bulb)

    // Warm radial pool on floor under brooder
    const warmPoolMat = new THREE.MeshBasicMaterial({ color: '#ff9b3d', transparent: true, opacity: 0.14 })
    const warmPool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 36), warmPoolMat)
    warmPool.rotation.x = -Math.PI / 2
    warmPool.position.set(0, 0.092, 0)
    scene.add(warmPool)

    // Realistic Overhead PoE Turret Camera Assembly (CAM-01)
    const camGroup = new THREE.Group()
    camGroup.position.set(0, 4.18, -0.15)
    const camBodyMat = new THREE.MeshStandardMaterial({ color: '#e5e9ec', roughness: 0.35, metalness: 0.3 })
    const camTrimMat = new THREE.MeshStandardMaterial({ color: '#1e272a', roughness: 0.3, metalness: 0.6 })
    const camLensMat = new THREE.MeshStandardMaterial({ color: '#090e11', roughness: 0.08, metalness: 0.9 })
    const camLedMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 2.2 })

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 24), camTrimMat)
    camGroup.add(flange)
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.24, 16), camTrimMat)
    stem.position.y = -0.15
    camGroup.add(stem)
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.2, 24), camBodyMat)
    turret.position.y = -0.3
    camGroup.add(turret)
    const domeRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 10, 24), camTrimMat)
    domeRing.rotation.x = Math.PI / 2
    domeRing.position.y = -0.4
    camGroup.add(domeRing)
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), camLensMat)
    lens.position.y = -0.39
    camGroup.add(lens)
    const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), camLedMat)
    camLed.position.set(0.16, -0.36, 0.16)
    camGroup.add(camLed)
    scene.add(camGroup)

    // Overhead structural cross-trusses & PoE cable (nothing floats!)
    const camTruss = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.12, 0.12), postMat)
    camTruss.position.set(0, 4.18, -0.15)
    scene.add(camTruss)
    const camCable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 5.0, 8), camTrimMat)
    camCable.rotation.z = Math.PI / 2
    camCable.position.set(-2.5, 4.26, -0.15)
    scene.add(camCable)

    // 4 Realistic Hanging Poultry Tube Feeders (spaced cleanly outside Zone B huddle)
    const feederPanMat = new THREE.MeshStandardMaterial({ color: '#c43e2b', roughness: 0.45, metalness: 0.1 })
    const feederHopperMat = new THREE.MeshStandardMaterial({ color: '#e9e7e0', roughness: 0.55, metalness: 0.05 })
    const feederPositions: [number, number][] = [
      [-2.8, -1.9],
      [-2.8, 1.9],
      [2.6, 2.0],
      [-0.6, 2.3],
    ]
    feederPositions.forEach(([fx, fz]) => {
      const fGroup = new THREE.Group()
      fGroup.position.set(fx, 0.24, fz)
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.16, 18), feederPanMat)
      pan.castShadow = true
      fGroup.add(pan)
      const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.48, 16), feederHopperMat)
      hopper.position.y = 0.28
      hopper.castShadow = true
      fGroup.add(hopper)
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16), feederPanMat)
      lid.position.y = 0.53
      fGroup.add(lid)
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.4, 6), camTrimMat)
      cord.position.y = 2.24
      fGroup.add(cord)
      scene.add(fGroup)
    })

    // Overhead Nipple Drinker Line (galvanized steel pipe + red drinker cups)
    const pipeMat = new THREE.MeshStandardMaterial({ color: '#9ca8ae', metalness: 0.72, roughness: 0.3 })
    const drinkerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 8.8, 10), pipeMat)
    drinkerPipe.rotation.z = Math.PI / 2
    drinkerPipe.position.set(0, 0.72, 2.95)
    scene.add(drinkerPipe)
    for (let dx = -3.6; dx <= 3.6; dx += 1.2) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.08, 10), feederPanMat)
      cup.position.set(dx, 0.62, 2.95)
      scene.add(cup)
    }

    // Circular volumetric camera beam strictly BOUNDED inside shed walls (r=2.95 < 3.7 half-depth!)
    const scanConeMat = new THREE.MeshBasicMaterial({ color: '#45d4b6', transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false })
    const scanCone = new THREE.Mesh(new THREE.ConeGeometry(2.95, 3.7, 36, 1, true), scanConeMat)
    scanCone.position.set(0, 1.98, -0.15)
    scene.add(scanCone)

    // Base floor scanner completely removed (clean realistic poultry shed floor!)

    // Dedicated steel mounting post for Industrial Gas Safety Sensor (slab to roof rail)
    const sensorPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.25, 0.12), postMat)
    sensorPost.position.set(-4.95, 2.08, -0.3)
    sensorPost.castShadow = true
    scene.add(sensorPost)

    // Realistic Wall-Mounted Industrial Gas Safety Sensor (ZE07-CO / NH3)
    const sensorGroup = new THREE.Group()
    sensorGroup.position.set(-4.72, 1.9, -0.3)
    const encMat = new THREE.MeshStandardMaterial({ color: '#d8dee2', roughness: 0.42, metalness: 0.48 })
    const darkFaceMat = new THREE.MeshStandardMaterial({ color: '#1b2429', roughness: 0.6, metalness: 0.5 })
    const sensorScreenMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.4 })

    const mountingPlate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.56), camTrimMat)
    mountingPlate.position.set(-0.2, 0, 0)
    sensorGroup.add(mountingPlate)

    const beaconBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.42), encMat)
    beaconBox.castShadow = true
    sensorGroup.add(beaconBox)

    const grillBezel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20), camTrimMat)
    grillBezel.rotation.y = Math.PI / 2
    grillBezel.position.set(0.165, -0.14, 0)
    sensorGroup.add(grillBezel)

    const grillFace = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), darkFaceMat)
    grillFace.rotation.z = Math.PI / 2
    grillFace.position.set(0.162, -0.14, 0)
    sensorGroup.add(grillFace)

    const oledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.24), sensorScreenMat)
    oledStrip.position.set(0.162, 0.15, 0)
    sensorGroup.add(oledStrip)

    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.55, 10), camTrimMat)
    conduit.position.set(-0.08, -1.12, 0)
    sensorGroup.add(conduit)

    const strobeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 18), camTrimMat)
    strobeBase.position.set(0.02, 0.4, 0)
    sensorGroup.add(strobeBase)

    const beaconDomeMat = new THREE.MeshStandardMaterial({ color: '#1fa855', emissive: '#1fa855', emissiveIntensity: 1.5, roughness: 0.2 })
    const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.2, 20), beaconDomeMat)
    beaconDome.position.set(0.02, 0.54, 0)
    sensorGroup.add(beaconDome)
    scene.add(sensorGroup)

    // Bounded vertical gas alert halo (stays strictly inside shed height y=0.1..4.0!)
    const gasBeamMat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
    const gasBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 3.85, 24, 1, true), gasBeamMat)
    gasBeam.position.set(-4.58, 2.08, -0.3)
    scene.add(gasBeam)

    // Procedural Cold Draft Ribbons (streaming in from Zone B curtain gap)
    const draftRibbons: THREE.Mesh[] = []
    const draftMat = new THREE.MeshBasicMaterial({ color: '#60c8ff', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
    for (let i = 0; i < 6; i++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.9 + i * 0.62, 0.8 + (i % 2) * 0.35, -3.75),
        new THREE.Vector3(1.1 + i * 0.55, 0.52 + (i % 3) * 0.16, -2.6),
        new THREE.Vector3(0.8 + i * 0.42, 0.3 + (i % 2) * 0.12, -1.4),
        new THREE.Vector3(0.4 + i * 0.32, 0.22, -0.3),
      ])
      const ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.055, 6, false), draftMat)
      scene.add(ribbon)
      draftRibbons.push(ribbon)
    }

    // 36 Animated Procedural Chicks
    const chicks: ChickState[] = []
    const bodyGeom = new THREE.SphereGeometry(0.19, 12, 10)
    const headGeom = new THREE.SphereGeometry(0.12, 10, 8)
    const beakGeom = new THREE.ConeGeometry(0.04, 0.09, 6)
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#f3d06b', roughness: 0.78 })
    const beakMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.6 })

    for (let i = 0; i < 36; i++) {
      const g = new THREE.Group()
      const body = new THREE.Mesh(bodyGeom, bodyMat)
      body.scale.set(1.0, 0.86, 1.2)
      body.castShadow = true
      g.add(body)

      const head = new THREE.Mesh(headGeom, bodyMat)
      head.position.set(0, 0.14, 0.14)
      head.castShadow = true
      g.add(head)

      const beak = new THREE.Mesh(beakGeom, beakMat)
      beak.rotation.x = Math.PI / 2
      beak.position.set(0, 0.13, 0.26)
      g.add(beak)

      const angle = (i / 36) * Math.PI * 2 + (i % 3) * 0.25
      const ring = 1.2 + (i % 4) * 0.82
      const baseX = Math.cos(angle) * ring * 1.15
      const baseZ = Math.sin(angle) * ring * 0.88

      // Tight Zone B huddle coordinates
      const hAngle = (i / 36) * Math.PI * 2
      const hRad = 0.22 + (i % 5) * 0.26
      const huddleX = 2.05 + Math.cos(hAngle) * hRad
      const huddleZ = -1.65 + Math.sin(hAngle) * hRad

      g.position.set(baseX, 0.22, baseZ)
      scene.add(g)
      chicks.push({
        group: g,
        angle,
        speed: 0.35 + (i % 5) * 0.11,
        radius: 0.28 + (i % 3) * 0.16,
        baseX,
        baseZ,
        phase: i * 0.55,
        huddleX,
        huddleZ,
      })
    }

    // Subtle pointer parallax
    const pointer = { x: 0, y: 0 }
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2
      pointer.y = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2
    }
    renderer.domElement.addEventListener('pointermove', onPointerMove)

    // ResizeObserver on canvas parent container
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect || rect.width < 10 || rect.height < 10) return
      camera.aspect = rect.width / rect.height
      camera.updateProjectionMatrix()
      renderer.setSize(rect.width, rect.height)
    })
    ro.observe(container)

    // Pause render loop when off-screen
    let inView = true
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.05 },
    )
    io.observe(container)

    // Initial cinematic intro dolly
    let introT = reducedMotion ? 1 : 0
    const introStart = new THREE.Vector3(15.5, 11.2, 16.0)
    const introEnd = new THREE.Vector3(...PRESETS.overview.pos)

    let raf = 0
    let prevTime = performance.now()
    let elapsed = 0

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate)
      const dt = Math.min((now - prevTime) / 1000, 0.05)
      prevTime = now
      if (!inView || document.hidden) return

      elapsed += dt
      const sc = scenarioRef.current

      if (replayTriggerRef.current) {
        introT = 0
        presetRef.current.active = false
        replayTriggerRef.current = false
      }

      if (introT < 1) {
        introT = Math.min(1, introT + dt * 0.65)
        const ease = 1 - Math.pow(1 - introT, 3)
        camera.position.lerpVectors(introStart, introEnd, ease)
        controls.target.set(0, 0.8, 0)
      } else if (presetRef.current.active) {
        camera.position.lerp(presetRef.current.pos, 0.08)
        controls.target.lerp(presetRef.current.target, 0.08)
        if (camera.position.distanceTo(presetRef.current.pos) < 0.06) {
          presetRef.current.active = false
        }
      } else if (playingRef.current && !reducedMotion) {
        const orbitAngle = elapsed * 0.08
        const r = Math.hypot(camera.position.x, camera.position.z)
        camera.position.x = Math.cos(orbitAngle + 0.72) * r + pointer.x * 0.04
        camera.position.z = Math.sin(orbitAngle + 0.72) * r
        controls.target.y = 0.8 + pointer.y * -0.04
      }

      // Parda B lifts slightly in cold draft
      const targetPardaY = sc === 'cold_draft' ? 2.85 : 2.1
      pardaB.position.y += (targetPardaY - pardaB.position.y) * 0.07

      // Cold draft ribbon visibility & gentle wave
      const targetDraftOpacity = sc === 'cold_draft' ? 0.56 : 0.0
      draftMat.opacity += (targetDraftOpacity - draftMat.opacity) * 0.08
      draftRibbons.forEach((r, idx) => {
        r.position.z = Math.sin(elapsed * 2.6 + idx * 0.8) * 0.14
        r.position.y = Math.cos(elapsed * 2.1 + idx) * 0.05
      })

      // Zone B thermal pad tint
      const targetPadOpacity = sc === 'cold_draft' ? 0.2 : 0.0
      zoneBPadMat.opacity += (targetPadOpacity - zoneBPadMat.opacity) * 0.08

      // Brooder heater flicker
      brooderLight.intensity = sc === 'cold_draft' ? 3.8 + Math.sin(elapsed * 3) * 0.2 : 5.2 + Math.sin(elapsed * 2.2) * 0.18
      warmPoolMat.opacity = sc === 'cold_draft' ? 0.09 : 0.15

      // Overhead camera beam status (no base scanner bar!)
      motePoints.rotation.y = elapsed * 0.015
      if (sc === 'co_hazard') {
        scanConeMat.color.set('#dc2626')
        scanConeMat.opacity = 0.03 + Math.abs(Math.sin(elapsed * 4.5)) * 0.04
        camLedMat.color.set('#ef4444')
        camLedMat.emissive.set('#ef4444')
      } else {
        scanConeMat.color.set('#45d4b6')
        scanConeMat.opacity = 0.07
        camLedMat.color.set('#22c55e')
        camLedMat.emissive.set('#22c55e')
      }

      // Independent Gas Safety Beacon (NEVER blocked by occluded camera!)
      if (sc === 'co_hazard') {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 9.0)
        beaconDomeMat.color.set('#ef4444')
        beaconDomeMat.emissive.set('#ef4444')
        beaconDomeMat.emissiveIntensity = 1.4 + pulse * 3.0
        sensorScreenMat.color.set('#ef4444')
        sensorScreenMat.emissive.set('#ef4444')
        beaconLight.color.set('#ef4444')
        beaconLight.intensity = 2.0 + pulse * 5.2
        gasBeamMat.opacity = 0.08 + pulse * 0.13
      } else {
        beaconDomeMat.color.set('#1fa855')
        beaconDomeMat.emissive.set('#1fa855')
        beaconDomeMat.emissiveIntensity = 1.35
        sensorScreenMat.color.set('#22c55e')
        sensorScreenMat.emissive.set('#22c55e')
        beaconLight.color.set('#1fa855')
        beaconLight.intensity = 1.2
        gasBeamMat.opacity = 0.0
      }

      // Thermal flocking animation for 36 chicks
      chicks.forEach((c) => {
        const tx = sc === 'cold_draft'
          ? c.huddleX + Math.sin(elapsed * 6.0 + c.phase) * 0.03
          : c.baseX + Math.cos(elapsed * c.speed + c.phase) * c.radius
        const tz = sc === 'cold_draft'
          ? c.huddleZ + Math.cos(elapsed * 5.4 + c.phase) * 0.03
          : c.baseZ + Math.sin(elapsed * c.speed + c.phase) * c.radius

        const dx = tx - c.group.position.x
        const dz = tz - c.group.position.z
        c.group.position.x += dx * 0.05
        c.group.position.z += dz * 0.05
        c.group.position.y = sc === 'cold_draft'
          ? 0.21 + Math.abs(Math.sin(elapsed * 2.5 + c.phase)) * 0.015
          : 0.22 + Math.abs(Math.sin(elapsed * 4.5 + c.phase)) * 0.045
        if (Math.abs(dx) + Math.abs(dz) > 0.01) {
          c.group.rotation.y = Math.atan2(dx, dz)
        }
      })

      controls.update()
      renderer.render(scene, camera)
    }

    raf = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      controls.removeEventListener('start', onControlStart)
      controls.dispose()
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose())
          } else {
            obj.material.dispose()
          }
        }
      })
      skyTex.dispose()
      grassTex.dispose()
      litterTex.dispose()
      renderer.dispose()
    }
  }, [])

  const meta = SCENARIO_META[scenario]

  return (
    <div ref={wrapRef} className={`shed3d-shell ${compact ? 'shed3d-compact' : ''} ${isFs ? 'shed3d-fs' : ''}`}>
      {/* Corner registration marks (inspired by lusion.co) */}
      <span className="reg-mark reg-tl" aria-hidden="true">+</span>
      <span className="reg-mark reg-tr" aria-hidden="true">+</span>
      <span className="reg-mark reg-bl" aria-hidden="true">+</span>
      <span className="reg-mark reg-br" aria-hidden="true">+</span>

      <div className="shed3d-hud-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="shed3d-badge">
            <span className="live-dot" aria-hidden="true" /> REAL-TIME 3D WEBGL
          </span>
          <span className={`pill ${meta.pill}`}>{meta.label}</span>
        </div>

        <div className="shed3d-actions">
          <button type="button" className="shed3d-btn" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause camera orbit' : 'Play camera orbit'}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button type="button" className="shed3d-btn" onClick={replayIntro} aria-label="Replay intro camera flythrough">
            <RotateCcw size={14} />
          </button>
          <button type="button" className="shed3d-btn" onClick={() => void toggleFullscreen()} aria-label={isFs ? 'Exit fullscreen' : 'Enter fullscreen'}>
            {isFs ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {webglError ? (
        <div className="shed3d-fallback">{webglError}</div>
      ) : (
        <div ref={mountRef} className="shed3d-canvas" aria-label="Interactive 3D poultry brooding shed digital twin" role="img" />
      )}

      <div className="shed3d-hud-bottom">
        <div className="shed3d-controls-row">
          <div className="shed3d-group" role="group" aria-label="3D simulation scenarios">
            <button type="button" className={`shed3d-chip ${scenario === 'normal' ? 'active' : ''}`} onClick={() => onScenarioChange('normal')}>
              Normal
            </button>
            <button type="button" className={`shed3d-chip ${scenario === 'cold_draft' ? 'active warn' : ''}`} onClick={() => onScenarioChange('cold_draft')}>
              <ThermometerSnowflake size={13} /> Cold draft
            </button>
            <button type="button" className={`shed3d-chip ${scenario === 'co_hazard' ? 'active crit' : ''}`} onClick={() => onScenarioChange('co_hazard')}>
              {scenario === 'co_hazard' ? <ShieldAlert size={13} /> : <VideoOff size={13} />} CO leak
            </button>
          </div>

          <div className="shed3d-group" role="group" aria-label="Camera angle presets">
            {(Object.keys(PRESETS) as CameraPreset[]).map((k) => (
              <button key={k} type="button" className={`shed3d-chip subtle ${preset === k ? 'active-cam' : ''}`} onClick={() => jumpPreset(k)}>
                {PRESETS[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="shed3d-telemetry-strip">
          <span><strong>Zone B:</strong> {meta.tempB}</span>
          <span><strong>CO:</strong> {meta.co}</span>
          <span><strong>Camera:</strong> {meta.cam}</span>
          <span className="shed3d-note">{meta.note}</span>
        </div>
      </div>
    </div>
  )
}
