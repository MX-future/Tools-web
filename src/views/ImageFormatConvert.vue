<template>
  <div class="space-y-6">
    <!-- Upload Area -->
    <div
      v-if="!previewUrl"
      class="border-2 border-dashed border-brand-mid/30 rounded-2xl p-10 text-center transition-all hover:border-brand-orange/50 hover:bg-brand-orange/[0.02]"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @click="fileInput?.click()"
    >
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        class="hidden"
        @change="handleFileSelect"
      />
      <Upload class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">点击或拖拽上传图片</p>
      <p class="text-sm text-brand-mid">支持 JPG、PNG、WEBP、BMP、GIF</p>
    </div>

    <!-- Preview & Settings -->
    <div v-else class="space-y-6">
      <div class="flex flex-col md:flex-row gap-6">
        <!-- Image Preview -->
        <div class="flex-1">
          <div class="rounded-2xl overflow-hidden bg-brand-subtle/20 border border-brand-subtle/50">
            <img
              :src="previewUrl"
              class="w-full h-auto max-h-80 object-contain"
              alt="Preview"
            />
          </div>
          <div class="mt-3 flex items-center gap-3 text-sm text-brand-mid">
            <span>{{ originalFile?.name }}</span>
            <span class="w-1 h-1 rounded-full bg-brand-mid" />
            <span>{{ formatSize(originalFile?.size || 0) }}</span>
          </div>
        </div>

        <!-- Settings -->
        <div class="md:w-72 space-y-5">
          <div>
            <label class="block text-sm font-medium mb-2">目标格式</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="fmt in formats"
                :key="fmt"
                @click="targetFormat = fmt"
                :class="[
                  'px-3 py-2 rounded-xl text-sm font-medium transition-all',
                  targetFormat === fmt
                    ? 'bg-brand-orange text-white'
                    : 'bg-brand-subtle/30 hover:bg-brand-subtle/50'
                ]"
              >
                {{ fmt.toUpperCase() }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">图片质量 ({{ quality }}%)</label>
            <input
              v-model.number="quality"
              type="range"
              min="10"
              max="100"
              class="w-full accent-brand-orange"
            />
          </div>

          <div v-if="outputSize" class="p-4 rounded-xl bg-brand-subtle/20 text-sm">
            <div class="flex justify-between mb-1">
              <span class="text-brand-mid">预计大小</span>
              <span class="font-medium">{{ formatSize(outputSize) }}</span>
            </div>
          </div>

          <button
            @click="convert"
            :disabled="converting"
            class="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Loader2 v-if="converting" class="w-4 h-4 animate-spin" />
            <RefreshCw v-else class="w-4 h-4" />
            {{ converting ? '转换中...' : '开始转换' }}
          </button>

          <button
            v-if="convertedUrl"
            @click="download"
            class="btn-secondary w-full flex items-center justify-center gap-2"
          >
            <Download class="w-4 h-4" />
            下载文件
          </button>

          <button
            @click="reset"
            class="w-full py-2 text-sm text-brand-mid hover:text-brand-dark dark:hover:text-brand-light transition-colors"
          >
            重新选择
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Upload, RefreshCw, Download, Loader2 } from 'lucide-vue-next'
import { useToast } from '../composables/useToast'

const fileInput = ref<HTMLInputElement>()
const originalFile = ref<File | null>(null)
const previewUrl = ref('')
const convertedUrl = ref('')
const targetFormat = ref('png')
const quality = ref(90)
const converting = ref(false)

const formats = ['png', 'jpg', 'webp', 'bmp']

const outputSize = computed(() => {
  if (!originalFile.value) return 0
  // Rough estimate
  const ratio = targetFormat.value === 'webp' ? 0.6 : targetFormat.value === 'jpg' ? 0.5 : 1.2
  return Math.round(originalFile.value.size * ratio * (quality.value / 100))
})

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.[0]) {
    loadFile(input.files[0])
  }
}

function handleDrop(e: DragEvent) {
  const file = e.dataTransfer?.files[0]
  if (file && file.type.startsWith('image/')) {
    loadFile(file)
  }
}

function loadFile(file: File) {
  originalFile.value = file
  const reader = new FileReader()
  reader.onload = (e) => {
    previewUrl.value = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

async function convert() {
  if (!originalFile.value || !previewUrl.value) return
  converting.value = true

  try {
    const img = new Image()
    img.src = previewUrl.value
    await new Promise<void>((resolve) => { img.onload = () => resolve() })

    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)

    let mimeType = 'image/png'
    if (targetFormat.value === 'jpg') mimeType = 'image/jpeg'
    else if (targetFormat.value === 'webp') mimeType = 'image/webp'
    else if (targetFormat.value === 'bmp') mimeType = 'image/bmp'

    const dataUrl = canvas.toDataURL(mimeType, quality.value / 100)
    convertedUrl.value = dataUrl
  } catch (err) {
    useToast().error('转换失败，请重试')
  } finally {
    converting.value = false
  }
}

function download() {
  if (!convertedUrl.value) return
  const link = document.createElement('a')
  link.href = convertedUrl.value
  const ext = targetFormat.value
  const originalName = originalFile.value!.name.replace(/\.[^/.]+$/, '')
  link.download = `${originalName}_converted.${ext}`
  link.click()
}

function reset() {
  originalFile.value = null
  previewUrl.value = ''
  convertedUrl.value = ''
  if (fileInput.value) fileInput.value.value = ''
}
</script>
