<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  rows: {
    type: Number,
    default: 5,
  },
  perColumn: {
    type: Number,
    default: 5,
  },
})

const emit = defineEmits(['select'])

const GAP = 80
const BASE_ASPECT = 16 / 9
const MIN_COLUMNS = 10
const IMAGE_SCALE=2

const container = ref(null)
let renderer
let scene
let camera
let galleryGroup
let frameId
let resizeObserver
const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
const visibleColumns = 3
let ySpacingVal = 0
let maxYOffset = 0
let targetOffsetY = 0
let currentOffsetY = 0
let isDragging = false
let lastX = 0
let lastY = 0
let targetRotationY = 0
let currentRotationY = 0
let targetRotationX = 0
let currentRotationX = 0
const hoverState = new Map()
const hoverInfo = ref(null)
let hasDragged = false

const textureLoader = new THREE.TextureLoader()

const buildScene = () => {
  if (!container.value || !props.items.length) return

  const { clientWidth, clientHeight } = container.value

  // ↓ Slightly narrower FOV so things feel “zoomed in”
  camera = new THREE.PerspectiveCamera(50, clientWidth / clientHeight, 0.1, 4000)

  scene = new THREE.Scene()

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
  renderer.setSize(clientWidth, clientHeight)
  container.value.appendChild(renderer.domElement)

  galleryGroup = new THREE.Group()
  // galleryGroup.scale.setScalar(WALL_SCALE)

  scene.add(galleryGroup)

  const rows = Math.max(1, props.rows)
  const perColumn = Math.max(1, props.perColumn)

  const columns = Math.max(MIN_COLUMNS, Math.ceil(props.items.length / perColumn))

  const planeWidth = 420
  const planeHeight = planeWidth / BASE_ASPECT

  const angleStep = (Math.PI * 2) / columns

  const targetSpacingX = planeWidth + GAP
  const baseRadius = targetSpacingX / (2 * Math.sin(angleStep / 2))

  // ↓ Slightly tighter radius so the wall wraps closer around the camera
  const radius = baseRadius * 2

  ySpacingVal = planeHeight + GAP * 8
  maxYOffset = ((perColumn - 1) / 2) * ySpacingVal
  const startY = ((perColumn - 1) / 2) * ySpacingVal * -1

  // We still aim for ~5 visible columns,
  // but we allow them to occupy more of the viewport.
  const desiredWidth = (planeWidth + GAP) * visibleColumns
  const halfFovRad = THREE.MathUtils.degToRad(camera.fov / 2)
  const distanceForWidth = desiredWidth / (2 * Math.tan(halfFovRad))

  // ↓ Bring the camera closer to the ring; leave a small margin to avoid clipping
  const cameraZ = Math.max(radius * 1.08, distanceForWidth * 0.8)
  camera.position.set(0, 0, cameraZ)

  const planeGeom = new THREE.PlaneGeometry(planeWidth, planeHeight)
  const loader = new THREE.TextureLoader()

  const total = columns * perColumn
  for (let i = 0; i < total; i++) {
    const item = props.items[i % props.items.length]
    const col = Math.floor(i / perColumn)
    const row = i % perColumn
    const angle = col * angleStep

    const tex = loader.load(item.cover || item.image)
    tex.colorSpace = THREE.SRGBColorSpace

    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    const mesh = new THREE.Mesh(planeGeom, mat)

    const y = startY + row * ySpacingVal

    mesh.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius)
    mesh.lookAt(0, y, 0)
    mesh.scale.setScalar(IMAGE_SCALE)
    mesh.userData = {
      id: item.id,
      title: item.title,
      link: item.link,
      scale: IMAGE_SCALE,
      baseZ: mesh.position.z,
    }

    galleryGroup.add(mesh)
  }

  const resize = () => {
    if (!container.value) return
    const { clientWidth, clientHeight } = container.value
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(clientWidth, clientHeight)
  }

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container.value)

  animate()
}

const animate = () => {
  frameId = requestAnimationFrame(animate)
  currentRotationY += (targetRotationY - currentRotationY) * 0.1
  currentRotationX += (targetRotationX - currentRotationX) * 0.1
  if (galleryGroup) {
    galleryGroup.rotation.y = currentRotationY
    galleryGroup.rotation.x = currentRotationX
    currentOffsetY += (targetOffsetY - currentOffsetY) * 0.1
    galleryGroup.position.y = currentOffsetY
  }
  renderer?.render(scene, camera)
}

const setPointer = (event) => {
  if (!container.value) return
  const rect = container.value.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
}

const resetHover = () => {
  hoverState.forEach((prevScale, mesh) => {
    mesh.scale.setScalar(IMAGE_SCALE)
    mesh.position.z = mesh.userData.baseZ
  })
  hoverState.clear()
  hoverInfo.value = null
}

const handleMove = (event) => {
  if (!renderer || !camera || !galleryGroup) return

  setPointer(event)
  raycaster.setFromCamera(pointer, camera)
  const hits = raycaster.intersectObjects(galleryGroup.children, false)

  resetHover()

  if (hits.length) {
    const mesh = hits[0].object
    mesh.scale.setScalar(IMAGE_SCALE+.05)
    mesh.position.z = mesh.userData.baseZ + 24
    hoverState.set(mesh, IMAGE_SCALE+.05)

    const rect = container.value.getBoundingClientRect()
    hoverInfo.value = {
      id: mesh.userData.id,
      title: mesh.userData.title,
      link: mesh.userData.link,
      x: event.clientX - rect.left + 10,
      y: event.clientY - rect.top + 10,
    }
  }

  if (isDragging) {
    const dx = event.clientX - lastX
    const dy = event.clientY - lastY
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) hasDragged = true
    lastX = event.clientX
    lastY = event.clientY
    targetRotationY += dx * 0.01
    targetRotationX = THREE.MathUtils.clamp(
      targetRotationX + dy * -0.004,
      -0.4,
      0.4,
    )
  }
}

const handleWheel = (event) => {
  if (!galleryGroup) return
  const delta = THREE.MathUtils.clamp(event.deltaY, -400, 400)
  targetOffsetY = THREE.MathUtils.clamp(targetOffsetY - delta * 0.12, -maxYOffset, maxYOffset)
  // Also rotate a bit on wheel to keep the 360 interaction feel.
  targetRotationY += delta * 0.002
}

const selectHit = (event) => {
  if (!renderer || !camera || !galleryGroup) return
  setPointer(event)
  raycaster.setFromCamera(pointer, camera)
  const hits = raycaster.intersectObjects(galleryGroup.children, false)
  if (hits.length) {
    const mesh = hits[0].object
    emit('select', mesh.userData.id)
  }
}

const handlePointerDown = (event) => {
  isDragging = true
  lastX = event.clientX
  lastY = event.clientY
  hasDragged = false
}

const handlePointerUp = (event) => {
  isDragging = false
  if (!hasDragged && event) selectHit(event)
}

const handlePointerLeave = () => {
  isDragging = false
  hasDragged = true
  resetHover()
}

const destroyScene = () => {
  cancelAnimationFrame(frameId)
  container.value?.removeEventListener('pointermove', handleMove)
  container.value?.removeEventListener('pointerdown', handlePointerDown)
  container.value?.removeEventListener('pointerup', handlePointerUp)
  container.value?.removeEventListener('pointerleave', handlePointerLeave)
  container.value?.removeEventListener('wheel', handleWheel)
  if (resizeObserver && container.value) resizeObserver.unobserve(container.value)
  galleryGroup?.children?.forEach((mesh) => {
    mesh.geometry?.dispose()
    mesh.material?.map?.dispose()
    mesh.material?.dispose()
  })
  renderer?.dispose()
  renderer?.domElement?.remove()
}

onMounted(() => {
  buildScene()
  container.value?.addEventListener('pointermove', handleMove)
  container.value?.addEventListener('pointerdown', handlePointerDown)
  container.value?.addEventListener('pointerup', handlePointerUp)
  container.value?.addEventListener('pointerleave', handlePointerLeave)
  container.value?.addEventListener('wheel', handleWheel)
})

watch(
  () => props.items,
  () => {
    destroyScene()
    buildScene()
  },
  { deep: true },
)

onBeforeUnmount(() => {
  destroyScene()
})
</script>

<template>
  <div class="wall-outer">
    <div class="wall-canvas" ref="container">
      <div
        v-if="hoverInfo"
        class="hover-tag"
        :style="{ left: `${hoverInfo.x}px`, top: `${hoverInfo.y}px` }"
      >
        <span class="hover-title">{{ hoverInfo.title }}</span>
        <button class="hover-cta" @click.stop="emit('select', hoverInfo.id)">
          Open album
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wall-outer {
  position: relative;
  width: 100vw;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.04), transparent 35%),
    radial-gradient(circle at 80% 70%, rgba(255, 255, 255, 0.03), transparent 50%),
    #05060b;
  overflow: hidden;
}

/* Make the canvas use almost all screen space */
.wall-canvas {
  width: min(1800px, 100vw);
  height: min(950px, 95vh);
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
}

.hover-tag {
  position: absolute;
  transform: translate(-20%, -50%);
  padding: 0.6rem 0.8rem;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #e8f1ff;
  display: grid;
  gap: 0.3rem;
  pointer-events: none;
  backdrop-filter: blur(8px);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
}

.hover-title {
  font-weight: 700;
  font-size: 0.95rem;
}

.hover-cta {
  justify-self: start;
  border: 1px solid rgba(255, 255, 255, 0.4);
  background: rgba(0, 0, 0, 0.55);
  color: #e8f1ff;
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  pointer-events: auto;
  transition: transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease,
    background 150ms ease;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.4);
}

.hover-cta:hover {
  transform: translateY(-2px) scale(1.03);
  border-color: #9fe7ff;
  background: rgba(0, 0, 0, 0.7);
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.5);
}
</style>
