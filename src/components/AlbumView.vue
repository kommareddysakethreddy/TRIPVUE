<script setup>
import { onMounted, ref, watch } from 'vue'

const props = defineProps({
  album: {
    type: Object,
    required: true,
  },
  animateKey: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['open-lightbox'])

const titleSettled = ref(false)
const gridVisible = ref(false)

const runAnimation = () => {
  titleSettled.value = false
  gridVisible.value = false
  // Allow the DOM to render before starting timers.
  requestAnimationFrame(() => {
    setTimeout(() => {
      titleSettled.value = true
      setTimeout(() => {
        gridVisible.value = true
      }, 120)
    }, 900)
  })
}

onMounted(runAnimation)

watch(
  () => props.animateKey,
  () => runAnimation(),
)
</script>

<template>
  <section class="album-view">
    <div class="title-shell" :key="animateKey">
      <div class="title-hero">
        <div class="title-anim" :class="{ settled: titleSettled }">
          <h2>{{ album.title }}</h2>
          <p class="lede muted">Captured in {{ album.location }}</p>
        </div>
      </div>
    </div>

    <div class="photo-grid" :key="animateKey" :class="{ show: gridVisible }">
      <article
        v-for="(photo, index) in album.photos"
        :key="photo"
        class="photo-card"
        :style="{ animationDelay: `${index * 80}ms` }"
        @click="emit('open-lightbox', index)"
      >
        <div class="frame">
          <img :src="photo" :alt="`${album.title} photo ${index + 1}`" loading="lazy" />
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.album-view {
  display: grid;
  gap: 1.25rem;
}

.title-shell {
  position: relative;
  min-height: 120px;
}

.title-hero {
  position: sticky;
  top: 0;
  z-index: 2;
  padding: 0.25rem 0 0.5rem;
  pointer-events: none;
}

.title-anim {
  text-align: center;
  animation: titleDrop 900ms ease forwards;
  transform-origin: center;
}

.title-anim h2 {
  margin: 0;
  font-size: clamp(2rem, 4vw, 2.8rem);
}

.title-anim .muted {
  margin: 0.25rem 0 0;
}

.title-anim.settled {
  animation: titleSettle 400ms ease forwards;
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.75rem;
  opacity: 0;
  pointer-events: none;
}

.photo-grid.show {
  opacity: 1;
  pointer-events: auto;
  animation: gridReveal 380ms ease forwards;
}

.photo-card {
  border-radius: 14px;
  overflow: hidden;
  background: #0b0f1a;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.3);
  animation: fadeScale 560ms ease forwards;
}

.frame img {
  display: block;
  width: 100%;
  height: auto;
  object-fit: cover;
}

@keyframes titleDrop {
  from {
    transform: translateY(35vh) scale(1.25);
    opacity: 0;
  }
  40% {
    opacity: 1;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

@keyframes titleSettle {
  from {
    transform: translateY(0) scale(1);
  }
  to {
    transform: translateY(-4px) scale(0.96);
  }
}

@keyframes gridReveal {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes fadeScale {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
