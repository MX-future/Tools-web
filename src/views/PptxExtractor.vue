<template>
  <div class="space-y-6">
    <div
      v-if="!pptxFile"
      class="border-2 border-dashed border-brand-mid/30 rounded-2xl p-10 text-center transition-all hover:border-brand-orange/50 hover:bg-brand-orange/[0.02]"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @click="fileInput?.click()"
    >
      <input ref="fileInput" type="file" accept=".pptx,.ppt" class="hidden" @change="handleFileSelect" />
      <Presentation class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">上传 PPTX 文件</p>
      <p class="text-sm text-brand-mid">提取幻灯片中的图片资源</p>
    </div>

    <div v-else class="space-y-5">
      <div class="flex items-center gap-3 p-4 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50">
        <Presentation class="w-8 h-8 text-brand-orange" />
        <div class="flex-1 min-w-0">
          <p class="font-medium truncate">{{ pptxFile.name }}</p>
          <p class="text-sm text-brand-mid">{{ formatSize(pptxFile.size) }}</p>
        </div>
        <button @click="reset" class="p-2 rounded-lg hover:bg-brand-subtle/50 transition-colors">
          <X class="w-4 h-4" />
        </button>
      </div>

      <button @click="extract" :disabled="extracting" class="btn-primary w-full flex items-center justify-center gap-2">
        <Loader2 v-if="extracting" class="w-4 h-4 animate-spin" />
        <Images v-else class="w-4 h-4" />
        {{ extracting ? '提取中...' : '提取图片' }}
      </button>

      <div v-if="extractedImages.length > 0" class="space-y-4">
        <div class="flex items-center justify-between">
          <p class="font-medium">提取结果 ({{ extractedImages.length }} 张)</p>
          <button @click="downloadAll" class="btn-secondary text-sm py-2 px-4 flex items-center gap-2">
            <Download class="w-4 h-4" />
            打包下载
          </button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          <div v-for="(img, i) in extractedImages" :key="i" class="group relative">
            <div class="rounded-xl overflow-hidden border border-brand-subtle/50 bg-brand-subtle/20 aspect-square">
              <img :src="img.url" class="w-full h-full object-contain" />
            </div>
            <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button @click="downloadSingle(img)" class="p-2 rounded-full bg-white/20 text-white hover:bg-white/30 transition-colors">
                <Download class="w-5 h-5" />
              </button>
            </div>
            <p class="text-xs text-brand-mid mt-1 text-center truncate px-1">{{ img.name }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Presentation, X, Images, Download, Loader2 } from 'lucide-vue-next'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import { useToast } from '../composables/useToast'

const fileInput = ref<HTMLInputElement>()
const pptxFile = ref<File | null>(null)
const extracting = ref(false)
const extractedImages = ref<{ url: string; name: string; blob: Blob }[]>([])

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
  if (file && (file.name.endsWith('.pptx') || file.name.endsWith('.ppt'))) {
    loadFile(file)
  }
}

function loadFile(file: File) {
  pptxFile.value = file
  extractedImages.value = []
}

async function extract() {
  if (!pptxFile.value) return
  extracting.value = true
  extractedImages.value = []

  try {
    const arrayBuffer = await pptxFile.value.arrayBuffer()
    const zip = await JSZip.loadAsync(arrayBuffer)

    // PPTX images are stored in ppt/media/
    const imagePromises: Promise<void>[] = []

    zip.forEach((relativePath, zipEntry) => {
      if (relativePath.startsWith('ppt/media/') && !zipEntry.dir) {
        const ext = relativePath.split('.').pop()?.toLowerCase() || ''
        const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg', 'emf', 'wmf']
        if (imageExts.includes(ext)) {
          const promise = zipEntry.async('blob').then((blob) => {
            const mimeType = ext === 'svg' ? 'image/svg+xml' :
              ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
              ext === 'gif' ? 'image/gif' :
              ext === 'bmp' ? 'image/bmp' :
              ext === 'webp' ? 'image/webp' :
              'image/png'
            const typedBlob = new Blob([blob], { type: mimeType })
            const url = URL.createObjectURL(typedBlob)
            extractedImages.value.push({ url, name: zipEntry.name, blob: typedBlob })
          })
          imagePromises.push(promise)
        }
      }
    })

    await Promise.all(imagePromises)
    extractedImages.value.sort((a, b) => a.name.localeCompare(b.name))
  } catch (err) {
    useToast().error('提取失败：' + (err as Error).message)
  } finally {
    extracting.value = false
  }
}

function downloadSingle(img: { url: string; name: string; blob: Blob }) {
  const link = document.createElement('a')
  link.href = img.url
  link.download = img.name
  link.click()
}

async function downloadAll() {
  const zip = new JSZip()
  const baseName = pptxFile.value!.name.replace(/\.[^/.]+$/, '')

  extractedImages.value.forEach((img) => {
    zip.file(img.name, img.blob)
  })

  const blob = await zip.generateAsync({ type: 'blob' })
  saveAs(blob, `${baseName}_images.zip`)
}

function reset() {
  pptxFile.value = null
  extractedImages.value = []
  if (fileInput.value) fileInput.value.value = ''
}
</script>
