import express from 'express'
import multer from 'multer'
import cors from 'cors'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 4000

app.use(cors())

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const tour = (req.body.tour || 'tour').toLowerCase()
    const targetDir = path.join(__dirname, 'public', 'data', tour)
    fs.mkdirSync(targetDir, { recursive: true })
    cb(null, targetDir)
  },
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e6)
    const ext = path.extname(file.originalname)
    cb(null, `${unique}${ext}`)
  },
})

const upload = multer({ storage })

app.post('/api/upload', upload.array('photos'), (req, res) => {
  const tour = (req.body.tour || 'tour').toLowerCase()
  const urls = (req.files || []).map((file) => `/data/${tour}/${path.basename(file.filename)}`)
  res.json({ urls })
})

app.get('/api/albums', (req, res) => {
  const dataRoot = path.join(__dirname, 'public', 'data')
  if (!fs.existsSync(dataRoot)) return res.json([])

  const albums = fs
    .readdirSync(dataRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((dir) => {
      const folder = path.join(dataRoot, dir.name)
      const files = fs
        .readdirSync(folder, { withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => `/data/${dir.name}/${f.name}`)

      return {
        id: dir.name,
        title: dir.name,
        location: '',
        cover: files[0] || '',
        photos: files,
      }
    })
    .filter((a) => a.photos.length)

  res.json(albums)
})

app.listen(PORT, () => {
  console.log(`Upload server listening on http://localhost:${PORT}`)
})
