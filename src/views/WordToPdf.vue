<template>
  <div class="space-y-6">
    <div
      v-if="!docFile"
      class="border-2 border-dashed border-brand-mid/30 rounded-2xl p-10 text-center transition-all hover:border-brand-orange/50 hover:bg-brand-orange/[0.02]"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @click="fileInput?.click()"
    >
      <input ref="fileInput" type="file" accept=".docx,.doc" class="hidden" @change="handleFileSelect" />
      <FileText class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">上传 Word 文档</p>
      <p class="text-sm text-brand-mid">支持 .docx 格式，保留图片与排版</p>
    </div>

    <div v-else class="space-y-5">
      <div class="flex items-center gap-3 p-4 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50">
        <FileText class="w-8 h-8 text-brand-blue" />
        <div class="flex-1 min-w-0">
          <p class="font-medium truncate">{{ docFile.name }}</p>
          <p class="text-sm text-brand-mid">{{ formatSize(docFile.size) }}</p>
        </div>
        <button @click="reset" class="p-2 rounded-lg hover:bg-brand-subtle/50 transition-colors">
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Progress -->
      <div v-if="converting" class="space-y-2">
        <div class="flex justify-between text-sm">
          <span class="text-brand-mid">{{ progressText }}</span>
          <span class="font-medium text-brand-orange">{{ progress }}%</span>
        </div>
        <div class="h-2.5 rounded-full bg-brand-subtle/30 overflow-hidden">
          <div
            class="h-full rounded-full bg-brand-orange transition-all duration-300 ease-out"
            :style="{ width: progress + '%' }"
          />
        </div>
      </div>

      <div class="flex gap-3">
        <button @click="convert" :disabled="converting" class="btn-primary flex-1 flex items-center justify-center gap-2">
          <Loader2 v-if="converting" class="w-4 h-4 animate-spin" />
          <FileOutput v-else class="w-4 h-4" />
          {{ converting ? '转换中...' : '转换为 PDF' }}
        </button>
        <button v-if="pdfUrl" @click="download" class="btn-secondary flex items-center justify-center gap-2">
          <Download class="w-4 h-4" />
          下载
        </button>
      </div>

      <!-- Preview -->
      <div v-if="previewHtml && !converting" class="p-4 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50">
        <p class="text-sm font-medium mb-2 text-brand-mid">内容预览</p>
        <div class="max-h-64 overflow-y-auto prose dark:prose-invert prose-sm max-w-none" v-html="previewHtml" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { FileText, X, FileOutput, Download, Loader2 } from 'lucide-vue-next'
import { useToast } from '../composables/useToast'

const fileInput = ref<HTMLInputElement>()
const docFile = ref<File | null>(null)
const converting = ref(false)
const pdfUrl = ref('')
const previewHtml = ref('')
const progress = ref(0)
const progressText = ref('')

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.[0]) loadFile(input.files[0])
}

function handleDrop(e: DragEvent) {
  const file = e.dataTransfer?.files[0]
  if (file && (file.name.endsWith('.docx') || file.name.endsWith('.doc'))) loadFile(file)
}

async function loadFile(file: File) {
  docFile.value = file
  try {
    const arrayBuffer = await file.arrayBuffer()
    const mammoth = await import('mammoth')
    const result = await mammoth.convertToHtml({ arrayBuffer })
    previewHtml.value = result.value
  } catch {
    previewHtml.value = ''
  }
}

async function convert() {
  if (!docFile.value) return
  converting.value = true
  progress.value = 0
  progressText.value = '正在加载转换模块...'

  try {
    const [mammoth, html2canvasModule, pdfLib] = await Promise.all([
      import('mammoth'),
      import('html2canvas'),
      import('pdf-lib'),
    ])
    const html2canvas = html2canvasModule.default
    const { PDFDocument } = pdfLib

    const arrayBuffer = await docFile.value.arrayBuffer()
    progress.value = 8
    progressText.value = '正在解析文档...'

    const result = await mammoth.convertToHtml({
      arrayBuffer,
      convertImage: mammoth.images.dataUri,
    })
    const html = result.value
    progress.value = 18
    progressText.value = '正在渲染内容与图片...'

    // Create hidden container for rendering
    const container = document.createElement('div')
    container.style.cssText = `
      position: fixed;
      left: -9999px;
      top: 0;
      width: 794px;
      min-height: 100px;
      padding: 72px 64px;
      background: #ffffff;
      color: #1a1a1a;
      font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", "WenQuanYi Micro Hei", sans-serif;
      font-size: 15px;
      line-height: 1.75;
      word-wrap: break-word;
      overflow-wrap: break-word;
    `
    // Inject custom styles for mammoth HTML
    container.innerHTML = `
      <style>
        img { max-width: 100%; height: auto; display: block; margin: 12px 0; }
        p { margin: 0 0 12px 0; }
        h1, h2, h3, h4, h5, h6 { margin: 20px 0 12px 0; font-weight: 600; line-height: 1.4; }
        h1 { font-size: 26px; }
        h2 { font-size: 22px; }
        h3 { font-size: 19px; }
        h4 { font-size: 16px; }
        strong, b { font-weight: 600; }
        table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 14px; }
        td, th { border: 1px solid #ddd; padding: 8px 10px; text-align: left; }
        th { background: #f5f5f5; font-weight: 600; }
        ul, ol { margin: 0 0 12px 0; padding-left: 24px; }
        li { margin-bottom: 4px; }
        blockquote { margin: 12px 0; padding-left: 16px; border-left: 3px solid #ddd; color: #555; }
        a { color: #d97757; text-decoration: none; }
        pre { background: #f5f5f5; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 13px; }
        code { background: #f5f5f5; padding: 2px 6px; border-radius: 3px; font-size: 13px; }
      </style>
      ${html}
    `
    document.body.appendChild(container)
    progress.value = 25

    // Wait for images to load
    const images = container.querySelectorAll('img')
    if (images.length > 0) {
      progressText.value = `正在加载 ${images.length} 张图片...`
      await Promise.all(
        Array.from(images).map(
          (img) =>
            new Promise<void>((resolve) => {
              if (img.complete) resolve()
              else {
                img.onload = () => resolve()
                img.onerror = () => resolve()
              }
            })
        )
      )
    }
    progress.value = 35
    progressText.value = '正在截图...'

    // Small delay to ensure layout is stable
    await nextTick()
    await new Promise((r) => setTimeout(r, 300))

    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff',
    })
    document.body.removeChild(container)
    progress.value = 50
    progressText.value = '正在生成 PDF 页面...'

    // Split long screenshot into A4 pages
    const pdfDoc = await PDFDocument.create()
    const a4Width = 595
    const a4Height = 842
    const aspectRatio = a4Width / a4Height
    const pageHeightPx = Math.floor(canvas.width / aspectRatio)
    const totalPages = Math.ceil(canvas.height / pageHeightPx)

    for (let i = 0; i < totalPages; i++) {
      const sliceHeight = Math.min(pageHeightPx, canvas.height - i * pageHeightPx)
      const pageCanvas = document.createElement('canvas')
      pageCanvas.width = canvas.width
      pageCanvas.height = sliceHeight

      const ctx = pageCanvas.getContext('2d')!
      ctx.drawImage(
        canvas,
        0,
        i * pageHeightPx,
        canvas.width,
        sliceHeight,
        0,
        0,
        pageCanvas.width,
        pageCanvas.height
      )

      const pngData = pageCanvas.toDataURL('image/png')
      const pngImage = await pdfDoc.embedPng(pngData)
      const page = pdfDoc.addPage([a4Width, a4Height])

      // Fit to page while maintaining aspect ratio
      const imgAspect = pageCanvas.width / pageCanvas.height
      const pageAspect = a4Width / a4Height

      let drawW: number, drawH: number, drawX: number, drawY: number
      if (imgAspect > pageAspect) {
        drawW = a4Width
        drawH = a4Width / imgAspect
        drawX = 0
        drawY = (a4Height - drawH) / 2
      } else {
        drawH = a4Height
        drawW = a4Height * imgAspect
        drawX = (a4Width - drawW) / 2
        drawY = 0
      }

      page.drawImage(pngImage, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      })

      progress.value = 50 + Math.round(((i + 1) / totalPages) * 45)
      progressText.value = `正在生成第 ${i + 1}/${totalPages} 页...`
    }

    progress.value = 96
    progressText.value = '正在保存 PDF...'

    const pdfBytes = await pdfDoc.save()
    const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
    pdfUrl.value = URL.createObjectURL(blob)

    progress.value = 100
    progressText.value = '转换完成'
  } catch (err) {
    useToast().error('转换失败：' + (err as Error).message)
  } finally {
    converting.value = false
  }
}

function download() {
  if (!pdfUrl.value) return
  const link = document.createElement('a')
  link.href = pdfUrl.value
  const name = docFile.value!.name.replace(/\.[^/.]+$/, '')
  link.download = `${name}.pdf`
  link.click()
}

function reset() {
  docFile.value = null
  pdfUrl.value = ''
  previewHtml.value = ''
  progress.value = 0
  progressText.value = ''
  if (fileInput.value) fileInput.value.value = ''
}
</script>
