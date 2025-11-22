<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'

const container = ref(null)
let renderer
let scene
let camera
let frameId
let resizeObserver
const planes = []
const targetRotation = new THREE.Vector2(0, 0)

const tourPalettes = [
  { title: 'Sahara Dunes', colors: ['#f9d976', '#f39f86'] },
  { title: 'Alpine Peaks', colors: ['#d4fc79', '#96e6a1'] },
  { title: 'Neon City', colors: ['#9795f0', '#fbc8d4'] },
  { title: 'Nordic Fjord', colors: ['#a1c4fd', '#c2e9fb'] },
]

const buildTexture = (label, colors) => {
  const size = 720
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')

  const gradient = ctx.createLinearGradient(0, 0, size, size)
  gradient.addColorStop(0, colors[0])
  gradient.addColorStop(1, colors[1])
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  // Subtle overlay bands for depth
  ctx.fillStyle = 'rgba(0,0,0,0.08)'
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, (i * size) / 6, size, 4)
  }

  ctx.fillStyle = 'rgba(255,255,255,0.8)'
  ctx.font = 'bold 68px "Bahnschrift", "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, size / 2, size / 2)

  return new THREE.CanvasTexture(canvas)
}

const createScene = () => {
  if (!container.value) return

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(
    45,
    container.value.clientWidth / container.value.clientHeight,
    0.1,
    100
  )
  camera.position.set(0, 0, 7)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8))
  renderer.setSize(container.value.clientWidth, container.value.clientHeight)
  container.value.appendChild(renderer.domElement)

  const geometry = new THREE.PlaneGeometry(4.2, 2.6)

  tourPalettes.forEach((tour, idx) => {
    const texture = buildTexture(tour.title, tour.colors)
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.95,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set((idx - 1.5) * 0.35, (1.5 - idx) * 0.18, -idx * 1.15)
    mesh.rotation.z = (idx - 1.5) * 0.06
    mesh.userData.baseX = mesh.position.x
    mesh.userData.baseY = mesh.position.y
    planes.push({ mesh, texture, material })
    scene.add(mesh)
  })

  const updateSize = () => {
    if (!container.value) return
    const { clientWidth, clientHeight } = container.value
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(clientWidth, clientHeight)
  }

  resizeObserver = new ResizeObserver(updateSize)
  resizeObserver.observe(container.value)

  animate()
}

const handlePointerMove = (event) => {
  if (!container.value) return
  const rect = container.value.getBoundingClientRect()
  const mx = (event.clientX - rect.left) / rect.width - 0.5
  const my = (event.clientY - rect.top) / rect.height - 0.5
  targetRotation.y = -THREE.MathUtils.clamp(mx * 0.6, -0.6, 0.6)
  targetRotation.x = THREE.MathUtils.clamp(my * 0.55, -0.55, 0.55)
}

const resetTilt = () => {
  targetRotation.set(0, 0)
}

const animate = () => {
  frameId = requestAnimationFrame(animate)

  planes.forEach(({ mesh }, idx) => {
    const ease = 0.06 + idx * 0.01
    mesh.rotation.x += (targetRotation.x - mesh.rotation.x) * ease
    mesh.rotation.y += (targetRotation.y - mesh.rotation.y) * ease
    mesh.position.x +=
      (mesh.userData.baseX + targetRotation.y * 0.8 - mesh.position.x) * ease
    mesh.position.y +=
      (mesh.userData.baseY + targetRotation.x * -0.8 - mesh.position.y) * ease
  })

  renderer.render(scene, camera)
}

const handleTouchMove = (event) => {
  if (event.touches?.[0]) handlePointerMove(event.touches[0])
}

onMounted(() => {
  createScene()
  window.addEventListener('mousemove', handlePointerMove)
  window.addEventListener('mouseleave', resetTilt)
  window.addEventListener('touchmove', handleTouchMove, { passive: true })
  window.addEventListener('touchend', resetTilt)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frameId)
  window.removeEventListener('mousemove', handlePointerMove)
  window.removeEventListener('mouseleave', resetTilt)
  window.removeEventListener('touchmove', handleTouchMove)
  window.removeEventListener('touchend', resetTilt)
  if (resizeObserver && container.value) resizeObserver.unobserve(container.value)
  planes.forEach(({ mesh, texture, material }) => {
    mesh.geometry.dispose()
    texture.dispose()
    material.dispose()
  })
  renderer?.dispose()
})
</script>

<template>
  <div class="hero-root" ref="container" aria-hidden="true"></div>
</template>

<style scoped>
.hero-root {
  position: absolute;
  inset: clamp(12rem, 16vw, 16rem) clamp(2rem, 5vw, 6rem) clamp(4rem, 8vw, 8rem)
    clamp(2rem, 5vw, 6rem);
  filter: drop-shadow(0 25px 35px rgba(0, 0, 0, 0.18));
  border-radius: 32px;
  overflow: hidden;
  background: radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.08), transparent 45%),
    radial-gradient(circle at 60% 70%, rgba(255, 255, 255, 0.06), transparent 55%);
  pointer-events: none;
}

@media (max-width: 720px) {
  .hero-root {
    inset: 7rem 1.25rem 30% 1.25rem;
    border-radius: 24px;
  }
}
</style>
