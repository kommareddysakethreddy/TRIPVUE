<script setup>
import { computed, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue'

const props = defineProps({
  photos: { type: Array, required: true },
  currentIndex: { type: Number, default: 0 },
  title: { type: String, default: '' },
})

const emit = defineEmits(['close', 'next', 'prev'])

const handleKey = (event) => {
  if (event.key === 'Escape') emit('close')
  if (event.key === 'ArrowRight') emit('next')
  if (event.key === 'ArrowLeft') emit('prev')
}

onMounted(() => window.addEventListener('keydown', handleKey))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKey))

const hoverSide = ref(null)
const showNav = ref(false)
let autoplayId
const autoplayMs = 6500

const resetAutoplay = () => {
  clearInterval(autoplayId)
  autoplayId = setInterval(() => emit('next'), autoplayMs)
}

onMounted(resetAutoplay)
onUpdated(resetAutoplay)
onBeforeUnmount(() => clearInterval(autoplayId))

const setHover = (side) => {
  hoverSide.value = side
  resetAutoplay()
}

const showNavButtons = () => {
  showNav.value = true
  resetAutoplay()
}

const hideNavButtons = () => {
  showNav.value = false
  hoverSide.value = null
}

const slides = computed(() => {
  const total = props.photos.length
  return props.photos.map((src, index) => {
    const rawOffset = index - props.currentIndex
    const wrapOffset =
      rawOffset > total / 2
        ? rawOffset - total
        : rawOffset < -total / 2
        ? rawOffset + total
        : rawOffset

    const clamped = Math.max(-1, Math.min(1, wrapOffset))
    const depthStep = 80
    const spread = 240
    const scale = clamped === 0 ? 1 : 0.9
    const x = clamped * spread
    const z = Math.abs(clamped) * -depthStep
    const rotY = clamped * -8
    const opacity = Math.abs(clamped) > 0 ? 0.9 : 1

    return {
      src,
      index,
      isActive: clamped === 0,
      style: {
        transform: `translate(-50%, -50%) translate3d(${x}px, 0, ${z}px) rotateY(${rotY}deg) scale(${scale})`,
        opacity,
        zIndex: clamped === 0 ? 5 : 4 - Math.abs(clamped),
      },
    }
  })
})
</script>

<template>
  <div class="lightbox" role="dialog" aria-modal="true" @click.self="emit('close')">
    <div class="frame">
      <button class="close" aria-label="Close" @click="emit('close')">Esc or click to close</button>

      <div class="slides-3d" @mouseleave="hideNavButtons" @mouseenter="showNavButtons">
        <div
          v-for="slide in slides"
          :key="slide.index"
          class="slide"
          :class="{ active: slide.isActive }"
          :style="slide.style"
          @click.stop="emit(slide.isActive ? 'next' : slide.index < currentIndex ? 'prev' : 'next')"
        >
          <img :src="slide.src" :alt="`${title} photo ${slide.index + 1}`" />
        </div>
      </div>

      <button
        v-if="showNav"
        class="nav prev"
        :class="{ show: showNav }"
        aria-label="Previous"
        @mouseenter="() => setHover('prev')"
        @mouseleave="setHover(null)"
        @click.stop="emit('prev')"
      >
        < Prev
      </button>

      <button
        v-if="showNav"
        class="nav next"
        :class="{ show: showNav }"
        aria-label="Next"
        @mouseenter="() => setHover('next')"
        @mouseleave="setHover(null)"
        @click.stop="emit('next')"
      >
        Next >
      </button>

      <div class="meta">
        <p class="eyebrow">Viewing</p>
        <div class="title-line">
          <strong>{{ title }}</strong>
          <span>{{ currentIndex + 1 }} / {{ photos.length }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(2, 5, 12, 0.85);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  z-index: 20;
  padding: clamp(0.5rem, 2vw, 1rem);
  color: #f5f7ff;
}

.frame {
  width: min(1200px, 96vw);
  position: relative;
  display: grid;
  gap: 0.75rem;
  padding-inline: clamp(0.5rem, 2vw, 1rem);
}

.slides-3d {
  position: relative;
  width: 100%;
  height: min(72vh, 620px);
  perspective: 1400px;
  transform-style: preserve-3d;
  overflow: visible;
  display: grid;
  place-items: center;
}

.slide {
  position: absolute;
  top: 50%;
  left: 50%;
  transform-origin: center center;
  transition:
    transform 420ms cubic-bezier(0.22, 0.61, 0.36, 1),
    opacity 320ms ease,
    box-shadow 320ms ease;
}

.slide img {
  width: min(70vw, 900px);
  max-height: min(70vh, 520px);
  object-fit: cover;
  border-radius: 20px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  background: #0c1020;
}

.slide.active img {
  box-shadow: 0 32px 80px rgba(0, 0, 0, 0.7);
}

.hit-area {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 18%;
  z-index: 6;
  cursor: pointer;
}

.hit-area.left {
  left: 0;
}

.hit-area.right {
  right: 0;
}

.nav,
.close {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #ffffff;
  border-radius: 999px;
  padding-inline: 1rem;
  height: 42px;
  display: inline-grid;
  place-items: center;
  font-size: 0.95rem;
  cursor: pointer;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
  transition:
    transform 140ms ease,
    box-shadow 160ms ease,
    border-color 140ms ease,
    top 180ms ease,
    left 180ms ease,
    opacity 180ms ease,
    background 140ms ease;
}

.nav:hover,
.close:hover {
  transform: translateY(-2px);
  border-color: rgba(255, 255, 255, 0.5);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.4);
}

.nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 10;
  opacity: 0;
  pointer-events: none;
}

.prev {
  left: clamp(1rem, 3vw, 1.6rem);
}

.next {
  right: clamp(1rem, 3vw, 1.6rem);
}

.close {
  position: absolute;
  top: clamp(0.65rem, 2vw, 1.1rem);
  right: clamp(0.65rem, 2vw, 1.1rem);
  padding: 0.4rem 0.75rem;
  min-width: 140px;
  height: auto;
  border-radius: 12px;
  font-size: 0.85rem;
  white-space: nowrap;
  line-height: 1.2;
  z-index: 30;
  opacity: 1;
  pointer-events: auto;
}

.nav.show {
  opacity: 1;
  pointer-events: auto;
}

.meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #d9e8ff;
  font-size: 0.9rem;
}

.title-line {
  display: flex;
  gap: 0.65rem;
  align-items: center;
}

.eyebrow {
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-size: 0.7rem;
  opacity: 0.8;
}

@media (max-width: 840px) {
  .frame {
    padding-inline: 0.25rem;
  }

  .slides-3d {
    height: 60vh;
  }

  .slide img {
    width: 90vw;
    max-height: 50vh;
  }

  .hit-area {
    width: 30%;
  }
}
</style>
