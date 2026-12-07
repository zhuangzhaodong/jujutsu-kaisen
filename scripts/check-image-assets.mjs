import { checkImageAssets, formatBytes, MAX_IMAGE_BYTES } from './image-assets.mjs'

const oversizedImages = await checkImageAssets()

if (oversizedImages.length === 0) {
  console.log(`[assets:check] 图片资源检查通过，单文件均不超过 ${formatBytes(MAX_IMAGE_BYTES)}。`)
  process.exit(0)
}

console.error(
  `[assets:check] 发现 ${oversizedImages.length} 个图片资源超过 ${formatBytes(MAX_IMAGE_BYTES)}：`,
)
for (const image of oversizedImages) {
  console.error(`- ${image.relativePath}  ${formatBytes(image.size)}`)
}
console.error('\n执行以下命令自动压缩：\nnpm run assets:compress')
process.exit(1)
