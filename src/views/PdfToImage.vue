<template>
  <div class="space-y-6">
    <div
      v-if="!pdfFile"
      class="border-2 border-dashed border-brand-mid/30 rounded-2xl p-10 text-center transition-all hover:border-brand-orange/50 hover:bg-brand-orange/[0.02]"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @click="fileInput?.click()"
    >
      <input ref="fileInput" type="file" accept=".pdf" class="hidden" @change="handleFileSelect" />
      <FileText class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">点击或拖拽上传 PDF</p>
      <p class="text-sm text-brand-mid">将 PDF 页面转换为高清图片</p>
      <p class="text-xs text-brand-mid mt-2">文件大小限制：20MB</p>
    </div>

    <div v-else class="space-y-6">
      <div class="flex items-center gap-3 p-4 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50">
        <FileText class="w-8 h-8 text-brand-blue" />
        <div class="flex-1 min-w-0">
          <p class="font-medium truncate">{{ pdfFile.name }}</p>
          <p class="text-sm text-brand-mid">{{ formatSize(pdfFile.size) }}</p>
        </div>
        <button @click="reset" class="p-2 rounded-lg hover:bg-brand-subtle/50 transition-colors">
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Settings -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="block text-sm font-medium mb-2">输出格式</label>
          <div class="flex gap-2">
            <button
              v-for="fmt in ['png', 'jpg', 'webp']"
              :key="fmt"
              @click="outputFormat = fmt"
              :class="[
                'flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all',
                outputFormat === fmt ? 'bg-brand-orange text-white' : 'bg-brand-subtle/30'
              ]"
            >
              {{ fmt.toUpperCase() }}
            </button>
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium mb-2">DPI ({{ dpi }})</label>
          <input v-model.number="dpi" type="range" min="72" max="300" step="10" class="w-full accent-brand-orange" />
        </div>
        <div>
          <label class="block text-sm font-medium mb-2">页面范围</label>
          <input
            v-model="pageRange"
            type="text"
            placeholder="如: 1,3-5 或留空转换全部"
            class="w-full px-3 py-2 rounded-xl border border-brand-subtle/50 bg-transparent text-sm"
          />
        </div>
      </div>

      <button @click="convert" :disabled="converting" class="btn-primary w-full flex items-center justify-center gap-2">
        <Loader2 v-if="converting" class="w-4 h-4 animate-spin" />
        <Images v-else class="w-4 h-4" />
        {{ converting ? '转换中...' : '开始转换' }}
      </button>

      <!-- Results -->
      <div v-if="convertedImages.length > 0" class="space-y-4">
        <div class="flex items-center justify-between">
          <p class="font-medium">转换结果 ({{ convertedImages.length }} 页)</p>
          <button @click="downloadAll" class="btn-secondary text-sm py-2 px-4 flex items-center gap-2">
            <Download class="w-4 h-4" />
            打包下载
          </button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          <div v-for="(img, i) in convertedImages" :key="i" class="group relative">
            <div class="rounded-xl overflow-hidden border border-brand-subtle/50 bg-brand-subtle/20 aspect-[3/4]">
              <img :src="img.url" class="w-full h-full object-contain" />
            </div>
            <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button @click="downloadSingle(img)" class="p-2 rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors">
                <Download class="w-5 h-5" />
              </button>
            </div>
            <p class="text-xs text-brand-mid mt-1 text-center">第 {{ img.page }} 页</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { FileText, X, Images, Download, Loader2 } from 'lucide-vue-next'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import { useToast } from '../composables/useToast'
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

const pdfFile = ref<File | null>(null)
const fileInput = ref<HTMLInputElement>()
const outputFormat = ref('png')
const dpi = ref(150)
const pageRange = ref('')
const converting = ref(false)
const convertedImages = ref<{ url: string; page: number }[]>([])

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.[0]) {
    const file = input.files[0]
    if (file.size > 20 * 1024 * 1024) {
      useToast().error('文件大小超过 20MB 限制，请选择较小的 PDF 文件')
      return
    }
    pdfFile.value = file
    convertedImages.value = []
  }
}

function handleDrop(e: DragEvent) {
  const file = e.dataTransfer?.files[0]
  if (file && file.type === 'application/pdf') {
    if (file.size > 20 * 1024 * 1024) {
      useToast().error('文件大小超过 20MB 限制，请选择较小的 PDF 文件')
      return
    }
    pdfFile.value = file
    convertedImages.value = []
  }
}

function parsePageRange(total: number): number[] {
  if (!pageRange.value.trim()) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages = new Set<number>()
  const parts = pageRange.value.split(',')
  for (const part of parts) {
    if (part.includes('-')) {
      const [start, end] = part.split('-').map(Number)
      for (let i = start; i <= end && i <= total; i++) pages.add(i)
    } else {
      const n = Number(part.trim())
      if (n > 0 && n <= total) pages.add(n)
    }
  }
  return Array.from(pages).sort((a, b) => a - b)
}

async function convert() {
  if (!pdfFile.value) return
  converting.value = true
  convertedImages.value = []

  try {
    // Dynamically import pdfjs-dist
    const pdfjs = await import('pdfjs-dist')
    const pdfjsLib = pdfjs.default || pdfjs

    // Use local worker bundled by Vite instead of CDN
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl

    const arrayBuffer = await pdfFile.value.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
    const pagesToConvert = parsePageRange(pdf.numPages)

    const scale = dpi.value / 72

    for (const pageNum of pagesToConvert) {
      const page = await pdf.getPage(pageNum)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      canvas.width = viewport.width
      canvas.height = viewport.height

      await page.render({ canvasContext: ctx, viewport }).promise

      let mimeType = 'image/png'
      if (outputFormat.value === 'jpg') mimeType = 'image/jpeg'
      else if (outputFormat.value === 'webp') mimeType = 'image/webp'

      const url = canvas.toDataURL(mimeType, 0.9)
      convertedImages.value.push({ url, page: pageNum })
    }
  } catch (err) {
    useToast().error('转换失败：' + (err as Error).message)
  } finally {
    converting.value = false
  }
}

function downloadSingle(img: { url: string; page: number }) {
  const link = document.createElement('a')
  link.href = img.url
  link.download = `page_${img.page}.${outputFormat.value}`
  link.click()
}

async function downloadAll() {
  const zip = new JSZip()
  const baseName = pdfFile.value!.name.replace('.pdf', '')

  convertedImages.value.forEach((img) => {
    const base64 = img.url.split(',')[1]
    zip.file(`${baseName}_page_${img.page}.${outputFormat.value}`, base64, { base64: true })
  })

  const blob = await zip.generateAsync({ type: 'blob' })
  saveAs(blob, `${baseName}_images.zip`)
}

function reset() {
  pdfFile.value = null
  convertedImages.value = []
  if (fileInput.value) fileInput.value.value = ''
}
</script>
