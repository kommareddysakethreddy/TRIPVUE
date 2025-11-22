<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  album: {
    type: Object,
    required: true,
  },
  variant: {
    type: String,
    default: 'masonry',
  },
  animateKey: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['open-lightbox'])

const fallbackSrc = 'https://picsum.photos/seed/fallback/900/700'
const offsets = ref({})

const handleError = (event) => {
  if (event?.target?.dataset?.errored) return
  event.target.dataset.errored = 'true'
  event.target.src = fallbackSrc
}

const setOffset = (key, x = 0, y = 0) => {
  offsets.value = { ...offsets.value, [key]: { x, y } }
}

const handleMove = (event, key) => {
  const rect = event.currentTarget.getBoundingClientRect()
  const ratioX = (event.clientX - rect.left) / rect.width - 0.5
  const ratioY = (event.clientY - rect.top) / rect.height - 0.5
  const maxShift = 18
  setOffset(key, ratioX * maxShift, ratioY * maxShift)
}

const handleLeave = (key) => setOffset(key, 0, 0)

const parallaxStyle = (key) => {
  const o = offsets.value[key] || { x: 0, y: 0 }
  return { transform: `translate(${o.x}px, ${o.y}px) scale(1.06)` }
}

const animatedStyle = (index) => ({
  animationDelay: `${Math.min(index * 60, 600)}ms`,
})

const rows = computed(() => {
  if (props.variant !== 'rows') return []
  const chunkSize = 5
  const chunks = []
  for (let i = 0; i < props.album.photos.length; i += chunkSize) {
    chunks.push(props.album.photos.slice(i, i + chunkSize))
  }
  return chunks
})
</script>

<template>
  <div class="album-gallery" :data-variant="variant">
    <div v-if="variant === 'masonry'" class="masonry" role="list">
      <article
        v-for="(photo, index) in album.photos"
        :key="photo"
        class="tile"
        role="listitem"
        @click="emit('open-lightbox', index)"
        >
        <div class="image-wrap">
          <img
            :src="photo"
            :alt="`${album.title} photo ${index + 1}`"
            loading="lazy"
            referrerpolicy="no-referrer"
            @error="handleError"
            @pointermove="(e) => handleMove(e, photo)"
            @pointerleave="() => handleLeave(photo)"
            :class="['fade-in']"
            :style="[
              parallaxStyle(photo),
              animateKey ? animatedStyle(index) : {},
              animateKey ? { animationName: 'fadeUp' } : { animationName: 'none' },
            ]"
          />
        </div>
      </article>
    </div>

    <div v-else class="rows">
      <div
        v-for="(group, rowIndex) in rows"
        :key="rowIndex"
        class="row-track"
        role="list"
        aria-label="Scrollable photo row"
      >
        <article
          v-for="(photo, index) in group"
          :key="photo"
          class="row-card"
          role="listitem"
          @click="emit('open-lightbox', rowIndex * 5 + index)"
        >
          <div class="image-wrap">
            <img
              :src="photo"
              :alt="`${album.title} photo ${rowIndex * 5 + index + 1}`"
              loading="lazy"
              referrerpolicy="no-referrer"
              @error="handleError"
              @pointermove="(e) => handleMove(e, photo)"
              @pointerleave="() => handleLeave(photo)"
              :class="['fade-in']"
              :style="[
                parallaxStyle(photo),
                animateKey ? animatedStyle(rowIndex * 5 + index) : {},
                animateKey ? { animationName: 'fadeUp' } : { animationName: 'none' },
              ]"
            />
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.album-gallery {
  width: 100%;
  border-radius: 24px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.02), rgba(255, 255, 255, 0.04));
  border: 1px solid rgba(255, 255, 255, 0.08);
  padding: clamp(1rem, 3vw, 1.75rem);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
}

.masonry {
  column-count: 4;
  column-gap: 1rem;
}

@media (max-width: 1200px) {
  .masonry {
    column-count: 3;
  }
}

@media (max-width: 900px) {
  .masonry {
    column-count: 2;
  }
}

@media (max-width: 640px) {
  .masonry {
    column-count: 1;
  }
}

.tile {
  break-inside: avoid;
  margin-bottom: 1rem;
  cursor: pointer;
}

.image-wrap {
  position: relative;
  overflow: hidden;
  border-radius: 16px;
  background: #0b0f1a;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.25);
  transition: transform 160ms ease, box-shadow 180ms ease;
}

.tile:hover .image-wrap,
.row-card:hover .image-wrap {
  transform: translateY(-2px) scale(1.02);
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.35);
}

.image-wrap img {
  display: block;
  width: 100%;
  height: auto;
  transition: transform 180ms ease;
  will-change: transform;
  animation-duration: 520ms;
  animation-fill-mode: both;
  animation-timing-function: ease;
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(12px) scale(1.02);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1.06);
  }
}

.rows {
  display: grid;
  gap: 1rem;
}

.row-track {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 240px;
  gap: 0.75rem;
  overflow-x: auto;
  padding-bottom: 0.35rem;
  scroll-snap-type: x mandatory;
}

.row-card {
  scroll-snap-align: start;
  cursor: pointer;
}

@media (max-width: 720px) {
  .row-track {
    grid-auto-columns: 70vw;
  }
}
</style>
