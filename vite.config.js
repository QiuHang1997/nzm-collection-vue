import path from 'node:path'
import { defineConfig, normalizePath } from 'vite'
import vue from '@vitejs/plugin-vue'
import { buildData, gameDir, indexIcons } from './scripts/build-data.mjs'

const moduleId = 'virtual:nzm-collections'
const resolvedId = '\0' + moduleId

// 直接把解析结果交给 Vue，只为被引用的图标创建静态资源导入。
const collections = {
  name: 'nzm-collections',
  resolveId(id) {
    if (id === moduleId) return resolvedId
  },
  load(id) {
    if (id !== resolvedId) return
    const icons = indexIcons()
    const catalog = buildData(gameDir, icons, file => this.addWatchFile(normalizePath(file)))
    const names = new Set(catalog.mainTypes.flatMap(main =>
      main.subTypes.flatMap(sub => sub.items.map(item => item.icon).filter(Boolean))
    ))
    const imports = []
    const entries = []
    for (const name of names) {
      const file = normalizePath(icons.get(name.toLowerCase()))
      // 开发时直接使用 Vite 原图地址，避免给每张图片额外请求一次 URL 模块。
      if (this.environment.config.command === 'serve') {
        entries.push(`${JSON.stringify(name)}: ${JSON.stringify('/@fs/' + file)}`)
        continue
      }
      const variable = 'icon' + imports.length
      imports.push(`import ${variable} from ${JSON.stringify(file + '?url')}`)
      entries.push(`${JSON.stringify(name)}: ${variable}`)
    }
    return `${imports.join('\n')}
      export const iconUrls = { ${entries.join(',')} }
      export default ${JSON.stringify(catalog)}`
  },
}

export default defineConfig({
  base: './',
  plugins: [vue(), collections],
  server: {
    // 保持开发地址稳定，避免端口变化后读取到另一份浏览器存档。
    host: '127.0.0.1',
    port: Number(process.env.PORT) || 5173,
    strictPort: true,
    fs: { allow: ['.', path.join(gameDir, 'UI/UI_Textures/Icons')] },
  },
  preview: { port: Number(process.env.PORT) || 4173 },
})
