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
      <ArrowLeftRight class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">上传需要处理的图片</p>
      <p class="text-sm text-brand-mid">支持调整尺寸、裁剪、旋转、翻转</p>
    </div>

    <div v-else class="space-y-6">
      <div class="flex flex-col lg:flex-row gap-6">
        <!-- Preview -->
        <div class="flex-1">
          <p class="text-sm font-medium mb-2 text-brand-mid">预览</p>
          <div class="rounded-2xl overflow-hidden bg-brand-subtle/20 border border-brand-subtle/50 flex items-center justify-center min-h-[300px]">
            <img
              v-if="!processing"
              :src="processedUrl || previewUrl"
              class="max-w-full max-h-[400px] object-contain"
              :style="imageStyle"
              alt="Preview"
            />
            <Loader2 v-else class="w-10 h-10 animate-spin text-brand-orange" />
          </div>
        </div>

        <!-- Controls -->
        <div class="lg:w-80 space-y-5">
          <!-- Resize -->
          <div class="p-4 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50 space-y-3">
            <p class="font-medium text-sm">调整尺寸</p>
            <div class="flex gap-3">
              <div class="flex-1">
                <label class="text-xs text-brand-mid">宽度</label>
                <input v-model.number="width" type="number" min="1" class="w-full px-3 py-2 rounded-lg border border-brand-subtle/50 bg-transparent text-sm" />
              </div>
              <div class="flex items-end pb-2">
                <button @click="toggleLock" class="p-1.5 rounded-lg hover:bg-brand-subtle/50 transition-colors">
                  <Link2 v-if="locked" class="w-4 h-4 text-brand-orange" />
                  <Link2 v-else class="w-4 h-4 text-brand-mid rotate-45" />
                </button>
              </div>
              <div class="flex-1">
                <label class="text-xs text-brand-mid">高度</label>
                <input v-model.number="height" type="number" min="1" class="w-full px-3 py-2 rounded-lg border border-brand-subtle/50 bg-transparent text-sm" />
              </div>
            </div>
            <div class="flex gap-2">
              <button v-for="preset in presets" :key="preset.label" @click="applyPreset(preset)" class="flex-1 py-1.5 text-xs rounded-lg bg-brand-subtle/30 hover:bg-brand-subtle/50 transition-colors">
                {{ preset.label }}
              </button>
            </div>
          </div>

          <!-- Rotate & Flip -->
          <div class="p-4 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50 space-y-3">
            <p class="font-medium text-sm">旋转与翻转</p>
            <div class="flex gap-2">
              <button @click="rotate -= 90" class="flex-1 py-2 rounded-lg bg-brand-subtle/30 hover:bg-brand-subtle/50 transition-colors flex items-center justify-center gap-1">
                <RotateCcw class="w-4 h-4" />
                <span class="text-xs">左转</span>
              </button>
              <button @click="rotate += 90" class="flex-1 py-2 rounded-lg bg-brand-subtle/30 hover:bg-brand-subtle/50 transition-colors flex items-center justify-center gap-1">
                <RotateCw class="w-4 h-4" />
                <span class="text-xs">右转</span>
              </button>
            </div>
            <div class="flex gap-2">
              <button @click="flipH = !flipH" :class="['flex-1 py-2 rounded-lg transition-colors flex items-center justify-center gap-1', flipH ? 'bg-brand-orange text-white' : 'bg-brand-subtle/30 hover:bg-brand-subtle/50']">
                <FlipHorizontal class="w-4 h-4" />
                <span class="text-xs">水平翻转</span>
              </button>
              <button @click="flipV = !flipV" :class="['flex-1 py-2 rounded-lg transition-colors flex items-center justify-center gap-1', flipV ? 'bg-brand-orange text-white' : 'bg-brand-subtle/30 hover:bg-brand-subtle/50']">
                <FlipVertical class="w-4 h-4" />
                <span class="text-xs">垂直翻转</span>
              </button>
            </div>
          </div>

          <!-- Quality -->
          <div>
            <label class="block text-sm font-medium mb-2">输出质量 ({{ quality }}%)</label>
            <input v-model.number="quality" type="range" min="10" max="100" class="w-full accent-brand-orange" />
          </div>

          <div class="flex gap-3">
            <button @click="apply" :disabled="processing" class="btn-primary flex-1 flex items-center justify-center gap-2">
              <Check class="w-4 h-4" />
              应用
            </button>
            <button v-if="processedUrl" @click="download" class="btn-secondary flex items-center justify-center gap-2">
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
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  ArrowLeftRight, RotateCcw, RotateCw,
  FlipHorizontal, FlipVertical, Link2,
  Check, Download, Loader2
} from 'lucide-vue-next'
import { useToast } from '../composables/useToast'

const fileInput = ref<HTMLInputElement>()
const originalFile = ref<File | null>(null)
const previewUrl = ref('')
const processedUrl = ref('')
const processing = ref(false)

const width = ref(0)
const height = ref(0)
const naturalWidth = ref(0)
const naturalHeight = ref(0)
const locked = ref(true)
const rotate = ref(0)
const flipH = ref(false)
const flipV = ref(false)
const quality = ref(90)

const presets = [
  { label: '1:1', w: 1, h: 1 },
  { label: '16:9', w: 16, h: 9 },
  { label: '4:3', w: 4, h: 3 },
  { label: '3:4', w: 3, h: 4 },
]

const imageStyle = computed(() => {
  let transform = `rotate(${rotate.value}deg)`
  if (flipH.value) transform += ' scaleX(-1)'
  if (flipV.value) transform += ' scaleY(-1)'
  return { transform }
})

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
      naturalWidth.value = img.naturalWidth
      naturalHeight.value = img.naturalHeight
      width.value = img.naturalWidth
      height.value = img.naturalHeight
    }
    img.src = previewUrl.value
  }
  reader.readAsDataURL(file)
}

function toggleLock() {
  locked.value = !locked.value
}

function applyPreset(preset: { w: number; h: number }) {
  const currentRatio = naturalWidth.value / naturalHeight.value
  const targetRatio = preset.w / preset.h

  if (currentRatio > targetRatio) {
    width.value = Math.round(naturalHeight.value * targetRatio)
    height.value = naturalHeight.value
  } else {
    width.value = naturalWidth.value
    height.value = Math.round(naturalWidth.value / targetRatio)
  }
}

let updating = false

watch([width, locked], ([w]) => {
  if (updating || !locked.value || !naturalWidth.value) return
  updating = true
  height.value = Math.round(w * naturalHeight.value / naturalWidth.value)
  updating = false
})

watch([height, locked], ([h]) => {
  if (updating || !locked.value || !naturalHeight.value) return
  updating = true
  width.value = Math.round(h * naturalWidth.value / naturalHeight.value)
  updating = false
})

async function apply() {
  if (!previewUrl.value) return
  processing.value = true

  try {
    const img = new Image()
    img.src = previewUrl.value
    await new Promise<void>(resolve => { img.onload = () => resolve() })

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!

    const targetW = Math.max(1, width.value)
    const targetH = Math.max(1, height.value)

    // Calculate dimensions accounting for rotation
    const rad = (rotate.value * Math.PI) / 180
    const absCos = Math.abs(Math.cos(rad))
    const absSin = Math.abs(Math.sin(rad))
    const canvasW = targetW * absCos + targetH * absSin
    const canvasH = targetW * absSin + targetH * absCos

    canvas.width = Math.max(1, canvasW)
    canvas.height = Math.max(1, canvasH)

    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.rotate(rad)
    ctx.scale(flipH.value ? -1 : 1, flipV.value ? -1 : 1)
    ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH)

    const mimeType = originalFile.value?.type || 'image/png'
    processedUrl.value = canvas.toDataURL(mimeType, quality.value / 100)
  } catch (err) {
    useToast().error('处理失败')
  } finally {
    processing.value = false
  }
}

function download() {
  if (!processedUrl.value) return
  const link = document.createElement('a')
  link.href = processedUrl.value
  const ext = originalFile.value?.name.split('.').pop() || 'png'
  const name = originalFile.value?.name.replace(/\.[^/.]+$/, '') || 'image'
  link.download = `${name}_edited.${ext}`
  link.click()
}

function reset() {
  originalFile.value = null
  previewUrl.value = ''
  processedUrl.value = ''
  width.value = 0
  height.value = 0
  rotate.value = 0
  flipH.value = false
  flipV.value = false
  if (fileInput.value) fileInput.value.value = ''
}
</script>
