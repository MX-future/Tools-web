<template>
  <div class="space-y-6">
    <div
      v-if="images.length === 0"
      class="border-2 border-dashed border-brand-mid/30 rounded-2xl p-10 text-center transition-all hover:border-brand-orange/50 hover:bg-brand-orange/[0.02]"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @click="fileInput?.click()"
    >
      <input ref="fileInput" type="file" accept="image/*" multiple class="hidden" @change="handleFileSelect" />
      <Upload class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">点击或拖拽上传图片</p>
      <p class="text-sm text-brand-mid">支持多张图片，可拖拽排序</p>
    </div>

    <div v-else class="space-y-6">
      <!-- Image List -->
      <div class="flex gap-3 overflow-x-auto pb-2">
        <div
          v-for="(img, index) in images"
          :key="img.id"
          class="flex-shrink-0 relative group w-28"
        >
          <div class="rounded-xl overflow-hidden border border-brand-subtle/50 bg-brand-subtle/20 aspect-square">
            <img :src="img.url" class="w-full h-full object-cover" />
          </div>
          <button
            @click="removeImage(index)"
            class="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X class="w-3 h-3" />
          </button>
          <p class="text-xs text-brand-mid mt-1 truncate">{{ img.file.name }}</p>
        </div>

        <!-- Add More -->
        <div
          @click="fileInput?.click()"
          class="flex-shrink-0 w-28 aspect-square rounded-xl border-2 border-dashed border-brand-mid/30 flex items-center justify-center cursor-pointer hover:border-brand-orange/50 transition-colors"
        >
          <Plus class="w-8 h-8 text-brand-mid" />
        </div>
      </div>

      <!-- Settings -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium mb-2">页面方向</label>
          <div class="flex gap-2">
            <button
              v-for="opt in orientations"
              :key="opt.value"
              @click="orientation = opt.value"
              :class="[
                'flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all',
                orientation === opt.value
                  ? 'bg-brand-orange text-white'
                  : 'bg-brand-subtle/30 hover:bg-brand-subtle/50'
              ]"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium mb-2">页面尺寸</label>
          <select v-model="pageSize" class="w-full px-3 py-2 rounded-xl border border-brand-subtle/50 bg-transparent text-sm">
            <option value="a4">A4</option>
            <option value="letter">Letter</option>
            <option value="original">原图尺寸</option>
          </select>
        </div>
      </div>

      <div class="flex gap-3">
        <button @click="generatePdf" :disabled="generating" class="btn-primary flex-1 flex items-center justify-center gap-2">
          <Loader2 v-if="generating" class="w-4 h-4 animate-spin" />
          <FileText v-else class="w-4 h-4" />
          {{ generating ? '生成中...' : '生成 PDF' }}
        </button>
        <button v-if="pdfUrl" @click="downloadPdf" class="btn-secondary flex items-center justify-center gap-2">
          <Download class="w-4 h-4" />
          下载
        </button>
      </div>

      <button @click="reset" class="w-full py-2 text-sm text-brand-mid hover:text-brand-dark dark:hover:text-brand-light transition-colors">
        重新选择
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Upload, X, Plus, FileText, Download, Loader2 } from 'lucide-vue-next'
import { PDFDocument } from 'pdf-lib'
import { useToast } from '../composables/useToast'

interface ImageItem {
  id: string
  file: File
  url: string
}

const fileInput = ref<HTMLInputElement>()
const images = ref<ImageItem[]>([])
const orientation = ref<'portrait' | 'landscape'>('portrait')
const pageSize = ref('a4')
const generating = ref(false)
const pdfUrl = ref('')

const orientations = [
  { label: '纵向', value: 'portrait' as const },
  { label: '横向', value: 'landscape' as const },
]

function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  addFiles(Array.from(input.files || []))
}

function handleDrop(e: DragEvent) {
  addFiles(Array.from(e.dataTransfer?.files || []).filter(f => f.type.startsWith('image/')))
}

function addFiles(files: File[]) {
  files.forEach(file => {
    const reader = new FileReader()
    reader.onload = (e) => {
      images.value.push({
        id: Math.random().toString(36).slice(2),
        file,
        url: e.target?.result as string,
      })
    }
    reader.readAsDataURL(file)
  })
}

function removeImage(index: number) {
  images.value.splice(index, 1)
}

async function generatePdf() {
  if (images.value.length === 0) return
  generating.value = true

  try {
    const pdfDoc = await PDFDocument.create()

    for (const img of images.value) {
      const image = await loadImage(img.url)
      let pdfImage

      if (img.file.type === 'image/png') {
        const arrayBuffer = await img.file.arrayBuffer()
        pdfImage = await pdfDoc.embedPng(arrayBuffer)
      } else {
        const arrayBuffer = await img.file.arrayBuffer()
        pdfImage = await pdfDoc.embedJpg(arrayBuffer)
      }

      let pageWidth = 595, pageHeight = 842 // A4 portrait
      if (pageSize.value === 'letter') {
        pageWidth = 612; pageHeight = 792
      } else if (pageSize.value === 'original') {
        pageWidth = image.width
        pageHeight = image.height
      }

      if (orientation.value === 'landscape') {
        [pageWidth, pageHeight] = [pageHeight, pageWidth]
      }

      const page = pdfDoc.addPage([pageWidth, pageHeight])

      // Scale image to fit page with margin
      const margin = 36
      const maxW = pageWidth - margin * 2
      const maxH = pageHeight - margin * 2
      const scale = Math.min(maxW / pdfImage.width, maxH / pdfImage.height, 1)
      const w = pdfImage.width * scale
      const h = pdfImage.height * scale
      const x = (pageWidth - w) / 2
      const y = (pageHeight - h) / 2

      page.drawImage(pdfImage, { x, y, width: w, height: h })
    }

    const pdfBytes = await pdfDoc.save()
    const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
    pdfUrl.value = URL.createObjectURL(blob)
  } catch (err) {
    useToast().error('生成失败：' + (err as Error).message)
  } finally {
    generating.value = false
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.src = src
  })
}

function downloadPdf() {
  if (!pdfUrl.value) return
  const link = document.createElement('a')
  link.href = pdfUrl.value
  link.download = `images_${Date.now()}.pdf`
  link.click()
}

function reset() {
  images.value = []
  pdfUrl.value = ''
  if (fileInput.value) fileInput.value.value = ''
}
</script>
