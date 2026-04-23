<template>
  <div class="space-y-6">
    <div
      v-if="!imageUrl"
      class="border-2 border-dashed border-brand-mid/30 rounded-2xl p-10 text-center transition-all hover:border-brand-orange/50 hover:bg-brand-orange/[0.02]"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @click="fileInput?.click()"
    >
      <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="handleFileSelect" />
      <Eraser class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">上传需要去水印的图片</p>
      <p class="text-sm text-brand-mid">支持涂抹区域进行修复</p>
    </div>

    <div v-else class="space-y-4">
      <!-- Toolbar -->
      <div class="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50">
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium">画笔大小</span>
          <input v-model.number="brushSize" type="range" min="5" max="80" class="w-24 accent-brand-orange" />
          <span class="text-xs text-brand-mid w-8">{{ brushSize }}px</span>
        </div>
        <div class="w-px h-6 bg-brand-subtle/50" />
        <button
          @click="mode = 'draw'"
          :class="['p-2 rounded-lg transition-colors', mode === 'draw' ? 'bg-brand-orange text-white' : 'hover:bg-brand-subtle/50']"
          title="涂抹"
        >
          <Paintbrush class="w-4 h-4" />
        </button>
        <button
          @click="undo"
          :disabled="history.length <= 1"
          class="p-2 rounded-lg hover:bg-brand-subtle/50 transition-colors disabled:opacity-30"
          title="撤销"
        >
          <Undo2 class="w-4 h-4" />
        </button>
        <button
          @click="resetCanvas"
          class="p-2 rounded-lg hover:bg-brand-subtle/50 transition-colors"
          title="重置"
        >
          <RotateCcw class="w-4 h-4" />
        </button>
        <div class="flex-1" />
        <button @click="processInpaint" :disabled="processing" class="btn-primary text-sm py-2 px-4 flex items-center gap-2">
          <Loader2 v-if="processing" class="w-4 h-4 animate-spin" />
          <Wand2 v-else class="w-4 h-4" />
          {{ processing ? '处理中...' : '智能修复' }}
        </button>
        <button v-if="resultUrl" @click="downloadResult" class="btn-secondary text-sm py-2 px-4 flex items-center gap-2">
          <Download class="w-4 h-4" />
          下载
        </button>
      </div>

      <!-- Canvas Area -->
      <div class="relative rounded-2xl overflow-hidden border border-brand-subtle/50 bg-brand-subtle/10 flex justify-center">
        <canvas
          ref="canvasRef"
          @mousedown="startDrawing"
          @mousemove="draw"
          @mouseup="stopDrawing"
          @mouseleave="stopDrawing"
          @touchstart.prevent="startDrawingTouch"
          @touchmove.prevent="drawTouch"
          @touchend.prevent="stopDrawing"
          class="cursor-crosshair touch-none"
        />
        <div
          v-if="!isDrawing && mode === 'draw'"
          class="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-black/60 text-white text-xs pointer-events-none"
        >
          在需要去除的区域涂抹
        </div>
      </div>

      <!-- Result -->
      <div v-if="resultUrl" class="space-y-2">
        <p class="font-medium text-sm">修复结果</p>
        <div class="rounded-2xl overflow-hidden border border-brand-subtle/50 bg-brand-subtle/20">
          <img :src="resultUrl" class="w-full h-auto max-h-96 object-contain" />
        </div>
      </div>

      <button @click="resetAll" class="w-full py-2 text-sm text-brand-mid hover:text-brand-dark dark:hover:text-brand-light transition-colors">
        重新选择图片
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { Eraser, Paintbrush, Undo2, RotateCcw, Wand2, Download, Loader2 } from 'lucide-vue-next'
import { useToast } from '../composables/useToast'

const fileInput = ref<HTMLInputElement>()
const canvasRef = ref<HTMLCanvasElement>()
const imageUrl = ref('')
const resultUrl = ref('')
const brushSize = ref(25)
const mode = ref<'draw' | 'undo'>('draw')
const isDrawing = ref(false)
const processing = ref(false)
const history = ref<ImageData[]>([])

let originalImage: HTMLImageElement | null = null
let maskCanvas: HTMLCanvasElement | null = null

function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.[0]) loadFile(input.files[0])
}

function handleDrop(e: DragEvent) {
  const file = e.dataTransfer?.files[0]
  if (file && file.type.startsWith('image/')) loadFile(file)
}

function loadFile(file: File) {
  const reader = new FileReader()
  reader.onload = (e) => {
    imageUrl.value = e.target?.result as string
    initCanvas()
  }
  reader.readAsDataURL(file)
}

async function initCanvas() {
  await nextTick()
  const canvas = canvasRef.value
  if (!canvas) return

  originalImage = new Image()
  originalImage.src = imageUrl.value
  await new Promise<void>(resolve => { originalImage!.onload = () => resolve() })

  // Fit within max dimensions while maintaining aspect ratio
  const maxW = 900
  const maxH = 600
  let w = originalImage.naturalWidth
  let h = originalImage.naturalHeight
  const scale = Math.min(1, maxW / w, maxH / h)
  w *= scale
  h *= scale

  canvas.width = w
  canvas.height = h

  const ctx = canvas.getContext('2d')!
  ctx.drawImage(originalImage, 0, 0, w, h)

  // Initialize mask canvas
  maskCanvas = document.createElement('canvas')
  maskCanvas.width = w
  maskCanvas.height = h
  const maskCtx = maskCanvas.getContext('2d')!
  maskCtx.fillStyle = 'black'
  maskCtx.fillRect(0, 0, w, h)

  saveHistory()
}

function getPos(e: MouseEvent): { x: number; y: number } {
  const canvas = canvasRef.value!
  const rect = canvas.getBoundingClientRect()
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height),
  }
}

function getTouchPos(e: TouchEvent): { x: number; y: number } {
  const canvas = canvasRef.value!
  const rect = canvas.getBoundingClientRect()
  const touch = e.touches[0]
  return {
    x: (touch.clientX - rect.left) * (canvas.width / rect.width),
    y: (touch.clientY - rect.top) * (canvas.height / rect.height),
  }
}

function startDrawing(e: MouseEvent) {
  if (mode.value !== 'draw') return
  isDrawing.value = true
  draw(e)
}

function draw(e: MouseEvent) {
  if (!isDrawing.value || mode.value !== 'draw') return
  const { x, y } = getPos(e)
  drawStroke(x, y)
}

function startDrawingTouch(e: TouchEvent) {
  if (mode.value !== 'draw') return
  isDrawing.value = true
  drawTouch(e)
}

function drawTouch(e: TouchEvent) {
  if (!isDrawing.value || mode.value !== 'draw') return
  const { x, y } = getTouchPos(e)
  drawStroke(x, y)
}

function drawStroke(x: number, y: number) {
  const canvas = canvasRef.value!
  const ctx = canvas.getContext('2d')!

  // Draw on main canvas (red overlay)
  ctx.globalCompositeOperation = 'source-over'
  ctx.beginPath()
  ctx.arc(x, y, brushSize.value / 2, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 0, 0, 0.5)'
  ctx.fill()

  // Draw on mask canvas (white = area to inpaint)
  if (maskCanvas) {
    const maskCtx = maskCanvas.getContext('2d')!
    maskCtx.beginPath()
    maskCtx.arc(x, y, brushSize.value / 2, 0, Math.PI * 2)
    maskCtx.fillStyle = 'white'
    maskCtx.fill()
  }
}

function stopDrawing() {
  if (isDrawing.value) {
    isDrawing.value = false
    saveHistory()
  }
}

function saveHistory() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')!
  history.value.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
  if (history.value.length > 10) history.value.shift()
}

function resetCanvas() {
  if (!originalImage || !canvasRef.value) return
  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height)

  // Reset mask
  if (maskCanvas) {
    const maskCtx = maskCanvas.getContext('2d')!
    maskCtx.fillStyle = 'black'
    maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height)
  }

  saveHistory()
  resultUrl.value = ''
}

// Simple local inpainting using neighbor averaging
async function processInpaint() {
  if (!canvasRef.value || !maskCanvas || !originalImage) return
  processing.value = true

  try {
    const canvas = canvasRef.value
    const w = canvas.width
    const h = canvas.height
    const ctx = canvas.getContext('2d')!

    // Get original and mask data
    const origCanvas = document.createElement('canvas')
    origCanvas.width = w
    origCanvas.height = h
    const origCtx = origCanvas.getContext('2d')!
    origCtx.drawImage(originalImage, 0, 0, w, h)
    const origData = origCtx.getImageData(0, 0, w, h)
    const maskData = maskCanvas.getContext('2d')!.getImageData(0, 0, w, h)
    const result = new ImageData(w, h)

    const radius = Math.max(5, Math.floor(brushSize.value / 2))

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4
        const isMasked = maskData.data[idx] > 128

        if (!isMasked) {
          result.data[idx] = origData.data[idx]
          result.data[idx + 1] = origData.data[idx + 1]
          result.data[idx + 2] = origData.data[idx + 2]
          result.data[idx + 3] = 255
          continue
        }

        // Sample neighbors
        let r = 0, g = 0, b = 0, count = 0
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const ny = y + dy
            const nx = x + dx
            if (ny < 0 || ny >= h || nx < 0 || nx >= w) continue
            const nidx = (ny * w + nx) * 4
            if (maskData.data[nidx] <= 128) {
              r += origData.data[nidx]
              g += origData.data[nidx + 1]
              b += origData.data[nidx + 2]
              count++
            }
          }
        }

        if (count > 0) {
          result.data[idx] = r / count
          result.data[idx + 1] = g / count
          result.data[idx + 2] = b / count
        } else {
          result.data[idx] = origData.data[idx]
          result.data[idx + 1] = origData.data[idx + 1]
          result.data[idx + 2] = origData.data[idx + 2]
        }
        result.data[idx + 3] = 255
      }
    }

    ctx.putImageData(result, 0, 0)
    resultUrl.value = canvas.toDataURL('image/png')
    saveHistory()
  } catch (err) {
    useToast().error('处理失败')
  } finally {
    processing.value = false
  }
}

function downloadResult() {
  if (!resultUrl.value) return
  const link = document.createElement('a')
  link.href = resultUrl.value
  link.download = `removed_watermark_${Date.now()}.png`
  link.click()
}

function undo() {
  if (history.value.length <= 1) return
  history.value.pop()
  if (canvasRef.value) {
    const ctx = canvasRef.value.getContext('2d')!
    ctx.putImageData(history.value[history.value.length - 1], 0, 0)
  }
}

function resetAll() {
  imageUrl.value = ''
  resultUrl.value = ''
  history.value = []
  originalImage = null
  maskCanvas = null
  if (fileInput.value) fileInput.value.value = ''
}

onMounted(() => {
  // Component mounted
})
</script>
