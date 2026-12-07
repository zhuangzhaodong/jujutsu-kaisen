import { randomUUID } from 'node:crypto'
import { chmod, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import fg from 'fast-glob'
import sharp from 'sharp'

export const MAX_IMAGE_BYTES = 512 * 1024
export const COMPRESSION_TARGET_BYTES = 500 * 1024

const IMAGE_EXTENSIONS = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp'])
const IMAGE_GLOB = `**/*{${[...IMAGE_EXTENSIONS].join(',')}}`
const APP_IMAGE_PATTERNS = [`src/${IMAGE_GLOB}`, `public/${IMAGE_GLOB}`]
const MIN_LONG_EDGE = 320
const MAX_LONG_EDGE = 2048

function normalizeRelativePath(root, filePath) {
  return path.relative(root, filePath).split(path.sep).join('/')
}

function isInsideDirectory(parent, child) {
  const relative = path.relative(parent, child)
  return relative !== '' && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative)
}

function isAppImagePath(root, absolutePath) {
  const extension = path.extname(absolutePath).toLowerCase()
  return (
    IMAGE_EXTENSIONS.has(extension) &&
    (isInsideDirectory(path.join(root, 'src'), absolutePath) ||
      isInsideDirectory(path.join(root, 'public'), absolutePath))
  )
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KiB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`
}

export async function scanImageAssets(root = process.cwd()) {
  const entries = await fg(APP_IMAGE_PATTERNS, {
    cwd: root,
    absolute: true,
    caseSensitiveMatch: false,
    followSymbolicLinks: false,
    onlyFiles: true,
    unique: true,
  })

  return Promise.all(
    entries.sort().map(async (absolutePath) => {
      const fileStat = await stat(absolutePath)
      return {
        absolutePath,
        relativePath: normalizeRelativePath(root, absolutePath),
        size: fileStat.size,
      }
    }),
  )
}

export function findOversizedImages(images) {
  return images.filter((image) => image.size > MAX_IMAGE_BYTES)
}

export async function checkImageAssets(root = process.cwd()) {
  return findOversizedImages(await scanImageAssets(root))
}

export async function resolveCompressionTargets(root, requestedPaths) {
  if (requestedPaths.length === 0 || (requestedPaths.length === 1 && requestedPaths[0] === '--all')) {
    return findOversizedImages(await scanImageAssets(root))
  }

  if (requestedPaths.includes('--all')) {
    throw new Error('不能同时使用 --all 和指定图片路径。')
  }

  const targets = []
  const seen = new Set()

  for (const requestedPath of requestedPaths) {
    const absolutePath = path.resolve(root, requestedPath)
    if (!isAppImagePath(root, absolutePath)) {
      throw new Error(`只能压缩 src/ 或 public/ 中受支持的图片：${requestedPath}`)
    }

    let fileStat
    try {
      fileStat = await stat(absolutePath)
    } catch {
      throw new Error(`图片不存在：${requestedPath}`)
    }
    if (!fileStat.isFile()) {
      throw new Error(`目标不是文件：${requestedPath}`)
    }

    if (!seen.has(absolutePath)) {
      seen.add(absolutePath)
      targets.push({
        absolutePath,
        relativePath: normalizeRelativePath(root, absolutePath),
        size: fileStat.size,
      })
    }
  }

  return targets.sort((left, right) => left.relativePath.localeCompare(right.relativePath))
}

function dimensionCandidates(width, height) {
  const originalLongEdge = Math.max(width, height)
  const firstLongEdge = Math.min(originalLongEdge, MAX_LONG_EDGE)
  const candidates = []
  let current = firstLongEdge

  while (current > MIN_LONG_EDGE) {
    candidates.push(Math.round(current))
    current *= 0.85
  }
  candidates.push(Math.min(firstLongEdge, MIN_LONG_EDGE))

  return [...new Set(candidates)]
}

function outputOptions(extension) {
  switch (extension) {
    case '.jpg':
    case '.jpeg':
      return [85, 80, 75, 70, 65, 60].map((quality) => ({ format: 'jpeg', quality }))
    case '.webp':
      return [85, 80, 75, 70, 65, 60, 55].map((quality) => ({ format: 'webp', quality }))
    case '.avif':
      return [60, 55, 50, 45, 40, 35].map((quality) => ({ format: 'avif', quality }))
    case '.png':
      return [100, 90, 85, 80, 75, 70].map((quality) => ({ format: 'png', quality }))
    case '.gif':
      return [256, 192, 128, 96, 64].map((colours) => ({ format: 'gif', colours }))
    default:
      return []
  }
}

function applyOutputOptions(pipeline, options) {
  switch (options.format) {
    case 'jpeg':
      return pipeline.jpeg({ quality: options.quality, progressive: true, optimiseCoding: true })
    case 'webp':
      return pipeline.webp({ quality: options.quality, effort: 6, smartSubsample: true })
    case 'avif':
      return pipeline.avif({ quality: options.quality, effort: 6 })
    case 'png':
      return pipeline.png({
        adaptiveFiltering: true,
        compressionLevel: 9,
        effort: 10,
        palette: options.quality < 100,
        quality: options.quality,
      })
    case 'gif':
      return pipeline.gif({ colours: options.colours, effort: 10 })
    default:
      throw new Error(`不支持的输出格式：${options.format}`)
  }
}

export async function createCompressedCandidate(image) {
  if (image.size <= MAX_IMAGE_BYTES) {
    return { ...image, skipped: true }
  }

  const extension = path.extname(image.absolutePath).toLowerCase()
  if (extension === '.svg') {
    throw new Error(`${image.relativePath} 是 SVG，请先清理嵌入图片或冗余节点。`)
  }

  const input = await readFile(image.absolutePath)
  const animated = extension === '.gif' || extension === '.webp'
  const metadata = await sharp(input, { animated }).metadata()
  const width = metadata.width
  const height = metadata.pageHeight ?? metadata.height
  if (!width || !height) {
    throw new Error(`${image.relativePath} 无法读取有效的图片尺寸。`)
  }

  for (const longEdge of dimensionCandidates(width, height)) {
    const resize = width >= height ? { width: longEdge } : { height: longEdge }

    for (const options of outputOptions(extension)) {
      let pipeline = sharp(input, { animated }).rotate().resize({
        ...resize,
        fit: 'inside',
        withoutEnlargement: true,
      })
      pipeline = applyOutputOptions(pipeline, options)
      const { data, info } = await pipeline.toBuffer({ resolveWithObject: true })

      if (data.byteLength <= COMPRESSION_TARGET_BYTES) {
        return {
          ...image,
          buffer: data,
          outputHeight: info.pageHeight ?? info.height,
          outputSize: data.byteLength,
          outputWidth: info.width,
          skipped: false,
          sourceBuffer: input,
        }
      }
    }
  }

  throw new Error(
    `${image.relativePath} 无法在合理质量范围内压缩至 ${formatBytes(MAX_IMAGE_BYTES)}；` +
      '请裁剪图片、减少动画帧数，或转换为更适合 Web 的格式。',
  )
}

async function replaceFile(candidate) {
  const fileStat = await stat(candidate.absolutePath)
  const temporaryPath = `${candidate.absolutePath}.${randomUUID()}.tmp`
  await writeFile(temporaryPath, candidate.buffer)
  await chmod(temporaryPath, fileStat.mode)
  try {
    await rename(temporaryPath, candidate.absolutePath)
  } catch (error) {
    await unlink(temporaryPath).catch(() => {})
    throw error
  }
}

async function restoreFile(candidate) {
  const temporaryPath = `${candidate.absolutePath}.${randomUUID()}.rollback.tmp`
  await writeFile(temporaryPath, candidate.sourceBuffer)
  await rename(temporaryPath, candidate.absolutePath)
}

export async function compressImageAssets(targets) {
  const candidates = []
  for (const target of targets) {
    candidates.push(await createCompressedCandidate(target))
  }

  const changed = candidates.filter((candidate) => !candidate.skipped)
  const replaced = []
  try {
    for (const candidate of changed) {
      await replaceFile(candidate)
      replaced.push(candidate)
    }
  } catch (error) {
    for (const candidate of replaced.reverse()) {
      await restoreFile(candidate)
    }
    throw error
  }

  return candidates
}
