<template>
  <div class="space-y-6">
    <div
      v-if="!previewUrl"
      class="border-2 border-dashed border-brand-mid/30 rounded-2xl p-10 text-center transition-all hover:border-brand-orange/50 hover:bg-brand-orange/[0.02]"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @click="fileInput?.click()"
    >
      <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="handleFileSelect" />
      <Upload class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">点击或拖拽上传图片</p>
      <p class="text-sm text-brand-mid">支持 JPG、PNG、WEBP</p>
    </div>

    <div v-else class="space-y-6">
      <div class="flex flex-col lg:flex-row gap-6">
        <!-- Before -->
        <div class="flex-1">
          <p class="text-sm font-medium mb-2 text-brand-mid">原始图片</p>
          <div class="rounded-2xl overflow-hidden bg-brand-subtle/20 border border-brand-subtle/50">
            <img :src="previewUrl" class="w-full h-64 object-contain" alt="Original" />
          </div>
          <div class="mt-2 text-sm text-brand-mid flex items-center gap-2">
            <span>{{ formatSize(originalFile!.size) }}</span>
            <span class="text-xs">{{ imgNaturalWidth }} x {{ imgNaturalHeight }}</span>
          </div>
        </div>

        <!-- After -->
        <div class="flex-1">
          <p class="text-sm font-medium mb-2 text-brand-mid">压缩后</p>
          <div class="rounded-2xl overflow-hidden bg-brand-subtle/20 border border-brand-subtle/50">
            <img v-if="compressedUrl" :src="compressedUrl" class="w-full h-64 object-contain" alt="Compressed" />
            <div v-else class="w-full h-64 flex items-center justify-center text-brand-mid">等待压缩</div>
          </div>
          <div v-if="compressedUrl" class="mt-2 text-sm text-brand-mid flex items-center gap-2">
            <span>{{ formatSize(compressedSize) }}</span>
            <span class="text-brand-green font-medium">-{{ compressionRatio }}%</span>
            <span v-if="outputWidth && outputHeight" class="text-xs">{{ outputWidth }} x {{ outputHeight }}</span>
          </div>
        </div>
      </div>

      <!-- Settings -->
      <div class="max-w-xl mx-auto space-y-5">
        <!-- Output Format -->
        <div>
          <label class="block text-sm font-medium mb-2">输出格式</label>
          <div class="flex gap-2">
            <button
              v-for="fmt in outputFormats"
              :key="fmt.value"
              @click="outputFormat = fmt.value"
              :class="[
                'flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all',
                outputFormat === fmt.value ? 'bg-brand-orange text-white' : 'bg-brand-subtle/30 hover:bg-brand-subtle/50'
              ]"
            >
              {{ fmt.label }}
            </button>
          </div>
          <p v-if="originalFile?.type === 'image/png' && outputFormat === 'original'" class="text-xs text-amber-600 dark:text-amber-400 mt-1.5">
            PNG 为无损格式，降低质量不会减小体积。建议切换为「自动」或「JPG」
          </p>
        </div>

        <!-- Max Dimension -->
        <div>
          <label class="block text-sm font-medium mb-2">最大边长 ({{ maxDimension }}px)</label>
          <input v-model.number="maxDimension" type="range" min="100" max="4096" step="50" class="w-full accent-brand-orange" />
          <div class="flex justify-between text-xs text-brand-mid mt-1">
            <span>100px</span>
            <span>原尺寸</span>
          </div>
        </div>

        <!-- Quality -->
        <div>
          <label class="block text-sm font-medium mb-2">压缩质量 ({{ quality }}%)</label>
          <input v-model.number="quality" type="range" min="1" max="100" class="w-full accent-brand-orange" />
          <div class="flex justify-between text-xs text-brand-mid mt-1">
            <span>体积更小</span>
            <span>画质更好</span>
          </div>
        </div>

        <div class="flex gap-3">
          <button @click="smartCompress" :disabled="compressing" class="btn-primary flex-1 flex items-center justify-center gap-2">
            <Loader2 v-if="compressing" class="w-4 h-4 animate-spin" />
            <Sparkles v-else class="w-4 h-4" />
            {{ compressing ? '压缩中...' : '智能压缩' }}
          </button>
          <button v-if="compressedUrl" @click="download" class="btn-secondary flex items-center justify-center gap-2">
            <Download class="w-4 h-4" />
            下载
          </button>
        </div>

        <button @click="reset" class="w-full py-2 text-sm text-brand-mid hover:text-brand-dark dark:hover:text-brand-light transition-colors">
          重新选择
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Upload, Download, Loader2, Sparkles } from 'lucide-vue-next'
import { useToast } from '../composables/useToast'

const fileInput = ref<HTMLInputElement>()
const originalFile = ref<File | null>(null)
const previewUrl = ref('')
const compressedUrl = ref('')
const compressedSize = ref(0)
const quality = ref(80)
const compressing = ref(false)
const outputFormat = ref('auto')
const maxDimension = ref(4096)
const imgNaturalWidth = ref(0)
const imgNaturalHeight = ref(0)
const outputWidth = ref(0)
const outputHeight = ref(0)

const outputFormats = [
  { label: '自动', value: 'auto' },
  { label: '原格式', value: 'original' },
  { label: 'JPG', value: 'image/jpeg' },
  { label: 'WEBP', value: 'image/webp' },
]

const compressionRatio = computed(() => {
  if (!originalFile.value || !compressedSize.value) return 0
  return Math.round((1 - compressedSize.value / originalFile.value.size) * 100)
})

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
  if (file && file.type.startsWith('image/')) loadFile(file)
}

function loadFile(file: File) {
  originalFile.value = file
  const reader = new FileReader()
  reader.onload = (e) => {
    previewUrl.value = e.target?.result as string
    const img = new Image()
    img.onload = () => {
      imgNaturalWidth.value = img.naturalWidth
      imgNaturalHeight.value = img.naturalHeight
      maxDimension.value = Math.max(img.naturalWidth, img.naturalHeight)
    }
    img.src = previewUrl.value
  }
  reader.readAsDataURL(file)
  compressedUrl.value = ''
  compressedSize.value = 0
}

function getTargetMimeType(): string {
  if (outputFormat.value === 'auto') {
    // PNG -> JPEG for better compression; keep others as-is
    if (originalFile.value?.type === 'image/png') return 'image/jpeg'
    return originalFile.value?.type || 'image/jpeg'
  }
  if (outputFormat.value === 'original') {
    return originalFile.value?.type || 'image/jpeg'
  }
  return outputFormat.value
}

function calcOutputSize(srcW: number, srcH: number, maxDim: number) {
  const max = Math.max(srcW, srcH)
  if (max <= maxDim) return { w: srcW, h: srcH }
  const ratio = maxDim / max
  return {
    w: Math.round(srcW * ratio),
    h: Math.round(srcH * ratio),
  }
}

async function smartCompress() {
  if (!originalFile.value || !previewUrl.value) return
  compressing.value = true

  try {
    const img = new Image()
    img.src = previewUrl.value
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('图片加载失败'))
    })

    const { w, h } = calcOutputSize(img.naturalWidth, img.naturalHeight, maxDimension.value)
    outputWidth.value = w
    outputHeight.value = h

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!

    // Use better quality scaling
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, w, h)

    const mimeType = getTargetMimeType()
    const dataUrl = canvas.toDataURL(mimeType, quality.value / 100)

    // Calculate actual file size accurately
    const base64 = dataUrl.split(',')[1]
    const bytes = atob(base64).length
    compressedSize.value = bytes
    compressedUrl.value = dataUrl

    // Fallback to original if compressed is not smaller
    if (compressedSize.value >= originalFile.value.size) {
      compressedUrl.value = previewUrl.value
      compressedSize.value = originalFile.value.size
      outputWidth.value = img.naturalWidth
      outputHeight.value = img.naturalHeight
      useToast().info('当前参数无法进一步压缩，已保留原图')
    }
  } catch (err) {
    useToast().error('压缩失败：' + (err as Error).message)
  } finally {
    compressing.value = false
  }
}

function download() {
  if (!compressedUrl.value) return
  const link = document.createElement('a')
  link.href = compressedUrl.value

  const mimeType = getTargetMimeType()
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  }
  const ext = extMap[mimeType] || 'jpg'
  const name = originalFile.value!.name.replace(/\.[^/.]+$/, '')
  link.download = `${name}_compressed.${ext}`
  link.click()
}

function reset() {
  originalFile.value = null
  previewUrl.value = ''
  compressedUrl.value = ''
  compressedSize.value = 0
  imgNaturalWidth.value = 0
  imgNaturalHeight.value = 0
  outputWidth.value = 0
  outputHeight.value = 0
  quality.value = 80
  outputFormat.value = 'auto'
  maxDimension.value = 4096
  if (fileInput.value) fileInput.value.value = ''
}

// Auto-compress when settings change (debounced)
let debounceTimer: ReturnType<typeof setTimeout> | null = null
watch([quality, outputFormat, maxDimension], () => {
  if (!originalFile.value || !previewUrl.value) return
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    smartCompress()
  }, 400)
})
</script>
