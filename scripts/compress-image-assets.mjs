import {
  checkImageAssets,
  compressImageAssets,
  formatBytes,
  MAX_IMAGE_BYTES,
  resolveCompressionTargets,
} from './image-assets.mjs'

try {
  const targets = await resolveCompressionTargets(process.cwd(), process.argv.slice(2))
  if (targets.length === 0) {
    console.log(`[assets:compress] 没有超过 ${formatBytes(MAX_IMAGE_BYTES)} 的图片资源。`)
    process.exit(0)
  }

  const results = await compressImageAssets(targets)
  for (const result of results) {
    if (result.skipped) {
      console.log(`- ${result.relativePath} 已符合要求，跳过。`)
      continue
    }
    const reduction = ((1 - result.outputSize / result.size) * 100).toFixed(1)
    console.log(`✓ ${result.relativePath}`)
    console.log(
      `  ${formatBytes(result.size)} -> ${formatBytes(result.outputSize)}，减少 ${reduction}%` +
        `，输出尺寸 ${result.outputWidth}×${result.outputHeight}`,
    )
  }

  const oversizedImages = await checkImageAssets()
  if (oversizedImages.length > 0) {
    console.error(`\n[assets:compress] 已处理指定图片，但项目中仍有 ${oversizedImages.length} 个超标资源：`)
    for (const image of oversizedImages) {
      console.error(`- ${image.relativePath}  ${formatBytes(image.size)}`)
    }
    console.error('\n请执行 npm run assets:compress 处理全部超标图片。')
    process.exit(1)
  }

  console.log(`\n[assets:compress] 所有图片资源均不超过 ${formatBytes(MAX_IMAGE_BYTES)}。`)
} catch (error) {
  console.error(`[assets:compress] ${error instanceof Error ? error.message : String(error)}`)
  console.error('本次未覆盖任何尚未完成候选压缩的源文件。')
  process.exit(1)
}
