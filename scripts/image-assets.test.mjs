import { randomBytes } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import sharp from 'sharp'
import {
  checkImageAssets,
  compressImageAssets,
  COMPRESSION_TARGET_BYTES,
  MAX_IMAGE_BYTES,
  resolveCompressionTargets,
} from './image-assets.mjs'

const temporaryDirectories = []

async function createProject() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'image-assets-test-'))
  temporaryDirectories.push(root)
  await mkdir(path.join(root, 'src', 'assets'), { recursive: true })
  await mkdir(path.join(root, 'public'), { recursive: true })
  return root
}

async function createLargeJpeg(filePath) {
  const width = 1200
  const height = 1200
  const pixels = randomBytes(width * height * 3)
  await sharp(pixels, { raw: { channels: 3, height, width } }).jpeg({ quality: 100 }).toFile(filePath)
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { force: true, recursive: true })))
})

describe('image asset gate', () => {
  it('accepts exactly 512 KiB and reports every larger app image', async () => {
    const root = await createProject()
    await writeFile(path.join(root, 'src', 'assets', 'allowed.png'), Buffer.alloc(MAX_IMAGE_BYTES))
    await writeFile(path.join(root, 'src', 'assets', 'large.jpg'), Buffer.alloc(MAX_IMAGE_BYTES + 1))
    await writeFile(path.join(root, 'public', 'large.svg'), Buffer.alloc(MAX_IMAGE_BYTES + 2))
    await mkdir(path.join(root, 'dist'), { recursive: true })
    await writeFile(path.join(root, 'dist', 'ignored.png'), Buffer.alloc(MAX_IMAGE_BYTES + 3))

    const oversized = await checkImageAssets(root)

    expect(oversized.map((image) => image.relativePath)).toEqual([
      'public/large.svg',
      'src/assets/large.jpg',
    ])
  })

  it('compresses an oversized raster image below the shared target', async () => {
    const root = await createProject()
    const imagePath = path.join(root, 'src', 'assets', 'photo.jpg')
    await createLargeJpeg(imagePath)
    const targets = await resolveCompressionTargets(root, [])

    const [result] = await compressImageAssets(targets)
    const output = await readFile(imagePath)

    expect(result.skipped).toBe(false)
    expect(output.byteLength).toBeLessThanOrEqual(COMPRESSION_TARGET_BYTES)
    expect(await checkImageAssets(root)).toEqual([])
  }, 20_000)

  it('does not overwrite any source when a batch contains an unsupported oversized SVG', async () => {
    const root = await createProject()
    const imagePath = path.join(root, 'src', 'assets', 'photo.jpg')
    const svgPath = path.join(root, 'public', 'large.svg')
    await createLargeJpeg(imagePath)
    await writeFile(svgPath, Buffer.alloc(MAX_IMAGE_BYTES + 1, 'x'))
    const originalImage = await readFile(imagePath)
    const targets = await resolveCompressionTargets(root, [])

    await expect(compressImageAssets(targets)).rejects.toThrow('是 SVG')
    expect(await readFile(imagePath)).toEqual(originalImage)
  }, 20_000)
})
