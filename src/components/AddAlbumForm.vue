<script setup>
import { ref } from 'vue'

const emit = defineEmits(['add-album'])

const title = ref('')
const location = ref('')
const cover = ref('')
const photoUrls = ref('')
const files = ref([])
const isSubmitting = ref(false)
const statusText = ref('')
const statusType = ref('') // 'success' | 'error'

const slugify = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')

const uploadFiles = async (tour, fileList) => {
  const form = new FormData()
  form.append('tour', tour)
  Array.from(fileList || []).forEach((file) => form.append('photos', file))
  const res = await fetch('http://localhost:4000/api/upload', {
    method: 'POST',
    body: form,
  })
  if (!res.ok) throw new Error(`Upload failed with status ${res.status}`)
  const data = await res.json()
  const origin = window.location.origin
  return (data.urls || []).map((u) => (u.startsWith('http') ? u : `${origin}${u}`))
}

const handleFiles = (event) => {
  files.value = Array.from(event.target.files || [])
}

const resetForm = () => {
  title.value = ''
  location.value = ''
  cover.value = ''
  photoUrls.value = ''
  files.value = []
}

const handleSubmit = async (e) => {
  e.preventDefault()
  if (!title.value.trim()) return
  isSubmitting.value = true
  statusText.value = ''
  statusType.value = ''
  const typedUrls = photoUrls.value
    .split('\n')
    .map((u) => u.trim())
    .filter(Boolean)

  const tourSlug = slugify(title.value || 'tour')

  let uploadedUrls = []
  if (files.value.length) {
    try {
      uploadedUrls = await uploadFiles(tourSlug, files.value)
    } catch (err) {
      console.error(err)
      statusText.value = 'Upload failed. Please try again.'
      statusType.value = 'error'
      isSubmitting.value = false
      return
    }
  }

  const photos = [...typedUrls, ...uploadedUrls]
  if (!photos.length) {
    statusText.value = 'Please add at least one photo URL or file.'
    statusType.value = 'error'
    isSubmitting.value = false
    return
  }
  emit('add-album', {
    title: title.value.trim(),
    location: location.value.trim(),
    cover: cover.value.trim(),
    photos,
  })
  statusText.value = 'Uploaded and added successfully.'
  statusType.value = 'success'
  resetForm()
  isSubmitting.value = false
}
</script>

<template>
  <form class="add-album" @submit="handleSubmit">
    <div class="form-head">
      <div>
        <p class="eyebrow">Add a tour</p>
        <h3>Create a new album</h3>
        <p class="muted">Paste image URLs or drop files; the first photo will become the cover.</p>
      </div>
      <button class="primary" type="submit" :disabled="isSubmitting">
        {{ isSubmitting ? 'Adding...' : 'Add album' }}
      </button>
    </div>

    <label class="field">
      <span>Title *</span>
      <input v-model="title" type="text" placeholder="Eg. Iceland Aurora" required />
    </label>

    <label class="field">
      <span>Location</span>
      <input v-model="location" type="text" placeholder="Eg. Reykjavik, Iceland" />
    </label>

    <label class="field">
      <span>Cover image URL (optional)</span>
      <input v-model="cover" type="url" placeholder="https://example.com/cover.jpg" />
    </label>

    <label class="field">
      <span>Photo URLs (one per line)</span>
      <textarea
        v-model="photoUrls"
        rows="4"
        placeholder="https://example.com/photo1.jpg&#10;https://example.com/photo2.jpg"
      ></textarea>
    </label>

    <label class="field file-field">
      <span>Or upload photos</span>
      <input type="file" accept="image/*" multiple @change="handleFiles" />
      <p class="muted tiny">{{ files.length }} file(s) selected</p>
    </label>

    <p v-if="statusText" :class="['status-note', statusType]">{{ statusText }}</p>
  </form>
</template>

<style scoped>
.add-album {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: clamp(1rem, 3vw, 1.5rem);
  background: rgba(255, 255, 255, 0.02);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.28);
  display: grid;
  gap: 0.8rem;
}

.form-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.field {
  display: grid;
  gap: 0.35rem;
}

.field span {
  font-size: 0.95rem;
  color: #d7e7ff;
}

input,
textarea {
  width: 100%;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 0.65rem 0.8rem;
  color: #eef4ff;
  font-size: 1rem;
  font-family: inherit;
}

input:focus,
textarea:focus {
  outline: 2px solid rgba(127, 96, 249, 0.4);
  border-color: rgba(127, 96, 249, 0.5);
}

.file-field input {
  padding: 0.4rem;
  background: rgba(255, 255, 255, 0.03);
}

.muted {
  color: #9fb5d8;
  margin: 0;
}

.tiny {
  font-size: 0.9rem;
}

button.primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.status-note {
  margin: 0.25rem 0 0;
  font-weight: 600;
}
.status-note.success {
  color: #8ff5c4;
}
.status-note.error {
  color: #ffb4c0;
}
</style>
