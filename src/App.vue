<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import AddAlbumForm from './components/AddAlbumForm.vue'
import AlbumGallery from './components/AlbumGallery.vue'
import GalleryWall from './components/GalleryWall.vue'
import LightboxOverlay from './components/LightboxOverlay.vue'

const seedAlbums = [
  {
    id: 'bled',
    title: 'Lake Bled',
    location: 'Slovenia',
    cover:
      'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=1200&q=80',
    photos: [
      'https://picsum.photos/id/1015/1200/800',
      'https://picsum.photos/id/1016/1200/900',
      'https://picsum.photos/id/1018/1200/900',
      'https://picsum.photos/id/1019/1200/800',
      'https://picsum.photos/id/1020/1200/900',
      'https://picsum.photos/id/1024/1200/900',
      'https://picsum.photos/id/1027/1200/900',
      'https://picsum.photos/id/1035/1200/900',
      'https://picsum.photos/id/1056/1200/900',
      'https://picsum.photos/id/1069/1200/850',
    ],
  },
  {
    id: 'tokyo',
    title: 'Tokyo Neon',
    location: 'Japan',
    cover:
      'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80',
    photos: [
      'https://picsum.photos/id/1074/1200/850',
      'https://picsum.photos/id/1080/1200/900',
      'https://picsum.photos/id/1084/1200/900',
      'https://picsum.photos/id/1081/1200/900',
      'https://picsum.photos/id/1082/1200/900',
      'https://picsum.photos/id/1083/1200/900',
      'https://picsum.photos/id/1084/1200/900',
      'https://picsum.photos/id/1085/1200/900',
      'https://picsum.photos/id/109/1200/900',
      'https://picsum.photos/id/110/1200/900',
    ],
  },
  {
    id: 'sahara',
    title: 'Sahara Lines',
    location: 'Morocco',
    cover:
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80',
    photos: [
      'https://picsum.photos/id/200/1200/900',
      'https://picsum.photos/id/201/1200/900',
      'https://picsum.photos/id/202/1200/900',
      'https://picsum.photos/id/203/1200/900',
      'https://picsum.photos/id/204/1200/900',
      'https://picsum.photos/id/205/1200/900',
      'https://picsum.photos/id/206/1200/900',
      'https://picsum.photos/id/207/1200/900',
      'https://picsum.photos/id/208/1200/900',
      'https://picsum.photos/id/209/1200/900',
    ],
  },
  {
    id: 'fjords',
    title: 'Norway Fjords',
    location: 'Norway',
    cover:
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80',
    photos: [
      'https://picsum.photos/id/230/1200/900',
      'https://picsum.photos/id/231/1200/900',
      'https://picsum.photos/id/232/1200/900',
      'https://picsum.photos/id/233/1200/900',
      'https://picsum.photos/id/234/1200/900',
      'https://picsum.photos/id/235/1200/900',
      'https://picsum.photos/id/236/1200/900',
      'https://picsum.photos/id/237/1200/900',
      'https://picsum.photos/id/238/1200/900',
      'https://picsum.photos/id/239/1200/900',
    ],
  },
]

const albums = ref([...seedAlbums])
const selectedAlbumId = ref(null)
const galleryVariant = ref('masonry')
const lightboxIndex = ref(0)
const isLightboxOpen = ref(false)
const showAddView = ref(false)
const statusMessage = ref('')
const albumPanelRef = ref(null)
const animateAlbum = ref(false)
const galleryAnimationKey = ref(0)
const isLoadingAlbums = ref(true)
const addPhotoStatus = ref('')
const addPhotoType = ref('')
const addPhotoInput = ref(null)

const selectedAlbum = computed(() =>
  albums.value.find((album) => album.id === selectedAlbumId.value),
)

const handleSelectAlbum = (albumId) => {
  selectedAlbumId.value = albumId
  galleryVariant.value = 'masonry'
  showAddView.value = false
  galleryAnimationKey.value += 1
  nextTick(() => {
    if (albumPanelRef.value) {
      const top = albumPanelRef.value.getBoundingClientRect().top + window.scrollY - 20
      window.scrollTo({ top, behavior: 'smooth' })
      animateAlbum.value = true
      setTimeout(() => {
        animateAlbum.value = false
      }, 700)
    }
  })
}

const handleAddAlbum = (album) => {
  const nextAlbum = {
    id: `${album.title}-${Date.now()}`,
    title: album.title,
    location: album.location || 'Unknown',
    cover: album.cover || album.photos[0] || '',
    photos: album.photos,
  }
  albums.value = [nextAlbum, ...albums.value]
  selectedAlbumId.value = nextAlbum.id
  galleryVariant.value = 'masonry'
  statusMessage.value = 'Tour added successfully.'
  showAddView.value = false
}

const loadLocalAlbums = async () => {
  try {
    const res = await fetch('http://localhost:4000/api/albums')
    if (!res.ok) throw new Error('Failed to load local albums')
    const data = await res.json()
    const localAlbums = Array.isArray(data) ? data : []
    const external = seedAlbums.map((a, idx) => ({
      ...a,
      id: `${a.id || 'seed'}-${idx}`,
    }))
    const combined =
      localAlbums.length >= 3
        ? localAlbums
        : [...localAlbums, ...external].slice(0, Math.max(3, localAlbums.length + external.length))

    albums.value = combined
    selectedAlbumId.value = combined[0]?.id || null
  } catch (err) {
    console.warn('Falling back to seed albums:', err.message)
    albums.value = seedAlbums
    selectedAlbumId.value = seedAlbums[0]?.id || null
  } finally {
    isLoadingAlbums.value = false
  }
}

const slugify = (value) =>
  (value || 'tour')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')

const appendPhotosToAlbum = (albumId, urls) => {
  const idx = albums.value.findIndex((a) => a.id === albumId)
  if (idx === -1) return
  const current = albums.value[idx]
  const nextAlbum = {
    ...current,
    cover: current.cover || urls[0] || current.cover,
    photos: [...current.photos, ...urls],
  }
  albums.value.splice(idx, 1, nextAlbum)
}

const uploadExtraPhotos = async (files) => {
  if (!selectedAlbum.value || !files.length) return
  addPhotoStatus.value = ''
  addPhotoType.value = ''
  const tourSlug = slugify(selectedAlbum.value.title || selectedAlbum.value.id)
  const form = new FormData()
  form.append('tour', tourSlug)
  files.forEach((file) => form.append('photos', file))
  try {
    const res = await fetch('http://localhost:4000/api/upload', {
      method: 'POST',
      body: form,
    })
    if (!res.ok) throw new Error(`Upload failed (${res.status})`)
    const data = await res.json()
    const origin = window.location.origin
    const urls = (data.urls || []).map((u) => (u.startsWith('http') ? u : `${origin}${u}`))
    appendPhotosToAlbum(selectedAlbum.value.id, urls)
    addPhotoStatus.value = 'Added photos successfully.'
    addPhotoType.value = 'success'
  } catch (err) {
    console.error(err)
    addPhotoStatus.value = 'Upload failed. Please try again.'
    addPhotoType.value = 'error'
  }
}

const handleExtraPhotoChange = async (event) => {
  const files = Array.from(event.target.files || [])
  if (!files.length) return
  await uploadExtraPhotos(files)
  // reset input so selecting same files works again
  if (addPhotoInput.value) addPhotoInput.value.value = ''
}

onMounted(loadLocalAlbums)

const startAddTour = () => {
  statusMessage.value = ''
  showAddView.value = true
}

const exitAddTour = () => {
  showAddView.value = false
}

const openLightbox = (index) => {
  lightboxIndex.value = index
  isLightboxOpen.value = true
}

const closeLightbox = () => {
  isLightboxOpen.value = false
}

const showNext = () => {
  if (!selectedAlbum.value) return
  lightboxIndex.value = (lightboxIndex.value + 1) % selectedAlbum.value.photos.length
}

const showPrev = () => {
  if (!selectedAlbum.value) return
  lightboxIndex.value =
    (lightboxIndex.value - 1 + selectedAlbum.value.photos.length) %
    selectedAlbum.value.photos.length
}
</script>

<template>
  <main class="page">
    <div class="background-glow" aria-hidden="true"></div>

    <section class="content hero-stack">
      <header class="hero-copy">
        <p class="eyebrow">Immersive tour wall</p>
        <h1>Hover to tilt, click to dive in.</h1>
        <p class="lede">
          Each frame is a place you visited. The wall bends slightly with your cursor, and clicking
          a frame opens the full set for that tour.
        </p>
        <div class="actions">
          <button v-if="!showAddView" class="primary" @click="startAddTour">Add a tour</button>
          <button v-else class="primary" @click="exitAddTour">Back to wall</button>
          <button class="ghost">Share a tour</button>
        </div>
        <p v-if="statusMessage" class="status">{{ statusMessage }}</p>
      </header>

      <section class="wall-copy">
        <h2>Curate your memories</h2>
        <p>
          Drop your tour images into the wall and link each frame to a gallery or blog post. The
          layout keeps clean, consistent columns similar to the inspiration you shared.
        </p>
        <ul>
          <li>Mouse / touch friendly tilt</li>
          <li>Each frame is clickable</li>
          <li>Swap in your own photos and links</li>
        </ul>
      </section>
    </section>

    <section v-if="showAddView" class="panel-grid single">
      <AddAlbumForm @add-album="handleAddAlbum" />
    </section>

    <template v-else>
      <section class="wall-full">
        <div class="wall-label">
          <p class="eyebrow">Explore the wall</p>
          <p>Move your cursor or finger - click any frame to open its tour.</p>
        </div>
        <GalleryWall :items="albums" :columns="4" @select="handleSelectAlbum" />
      </section>

      <section class="panel-grid">
        <section
          v-if="selectedAlbum"
          ref="albumPanelRef"
          :class="['album-panel', { 'pop-in': animateAlbum }]"
        >
          <header class="album-header">
            <div>
              <p class="eyebrow">Album</p>
              <h2>{{ selectedAlbum.title }}</h2>
              <p class="lede muted">Captured in {{ selectedAlbum.location }}</p>
            </div>
            <div class="album-actions">
              <span class="variant-label">View:</span>
              <div class="segmented">
                <button
                  :class="['segment', { active: galleryVariant === 'masonry' }]"
                  @click="galleryVariant = 'masonry'"
                >
                  Masonry
                </button>
                <button
                  :class="['segment', { active: galleryVariant === 'rows' }]"
                  @click="galleryVariant = 'rows'"
                >
                  Rows
                </button>
              </div>
              <label class="add-photos">
                <input
                  ref="addPhotoInput"
                  type="file"
                  accept="image/*"
                  multiple
                  @change="handleExtraPhotoChange"
                  hidden
                />
                <span class="add-photos-btn">+ Add photos</span>
              </label>
            </div>
          </header>

          <AlbumGallery
            :album="selectedAlbum"
            :variant="galleryVariant"
            :animate-key="galleryAnimationKey"
            @open-lightbox="openLightbox"
          />

          <p v-if="addPhotoStatus" :class="['status-note', addPhotoType]">
            {{ addPhotoStatus }}
          </p>
        </section>
      </section>
    </template>

    <LightboxOverlay
      v-if="isLightboxOpen && selectedAlbum"
      :photos="selectedAlbum.photos"
      :current-index="lightboxIndex"
      :title="selectedAlbum.title"
      @close="closeLightbox"
      @next="showNext"
      @prev="showPrev"
    />
  </main>
</template>
