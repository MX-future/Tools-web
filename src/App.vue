<template>
  <div class="min-h-[100dvh] flex flex-col">
    <Navbar />
    <main class="flex-1 px-4 sm:px-6 lg:px-8 xl:px-12 pb-24 md:pb-8">
      <div class="max-w-7xl mx-auto pt-24 md:pt-32">
        <!-- Hero Section -->
        <section class="mb-16 md:mb-24 text-center md:text-left">
          <div class="md:flex md:items-center md:justify-between gap-12">
            <div class="md:w-1/2 space-y-6">
              <h1
                ref="heroTitle"
                class="text-4xl md:text-6xl font-bold tracking-tight leading-tight"
              >
                <span class="block">文件转换</span>
                <span class="block text-brand-orange">如此简单</span>
              </h1>
              <p
                ref="heroDesc"
                class="text-lg md:text-xl text-brand-mid max-w-lg leading-relaxed"
              >
                支持图片、PDF、文档等多种格式相互转换，以及图片去水印等实用工具。无需上传服务器，本地即可完成处理，安全高效。
              </p>
              <div ref="heroCta" class="flex flex-wrap gap-4 justify-center md:justify-start">
                <button class="btn-primary" @click="scrollToTools">
                  开始使用
                </button>
                <button class="btn-secondary" @click="scrollToTools">
                  浏览全部工具
                </button>
              </div>
            </div>
            <div class="md:w-1/2 mt-12 md:mt-0 flex justify-center">
              <div class="relative w-72 h-72 md:w-96 md:h-96">
                <div class="absolute inset-0 rounded-full bg-gradient-to-br from-brand-orange/20 to-brand-blue/20 animate-pulse-slow" />
                <div class="absolute inset-4 rounded-full bg-gradient-to-br from-brand-orange/10 to-brand-blue/10 animate-float" />
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="grid grid-cols-2 gap-4 p-8">
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white dark:bg-white/10 shadow-lg flex items-center justify-center animate-float" style="animation-delay: 0s">
                      <FileImage class="w-10 h-10 text-brand-orange" />
                    </div>
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white dark:bg-white/10 shadow-lg flex items-center justify-center animate-float" style="animation-delay: 0.5s">
                      <FileText class="w-10 h-10 text-brand-blue" />
                    </div>
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white dark:bg-white/10 shadow-lg flex items-center justify-center animate-float" style="animation-delay: 1s">
                      <FileType class="w-10 h-10 text-brand-green" />
                    </div>
                    <div class="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white dark:bg-white/10 shadow-lg flex items-center justify-center animate-float" style="animation-delay: 1.5s">
                      <Droplets class="w-10 h-10 text-brand-orange" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Tools Grid -->
        <section id="tools" class="mb-16">
          <div class="flex items-center justify-between mb-8">
            <h2 class="text-2xl md:text-3xl font-bold tracking-tight">全部工具</h2>
            <span class="text-sm text-brand-mid">{{ filteredTools.length }} 个工具</span>
          </div>

          <!-- Categories -->
          <div class="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
            <button
              v-for="cat in categories"
              :key="cat.id"
              @click="activeCategory = cat.id"
              :class="[
                'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all',
                activeCategory === cat.id
                  ? 'bg-brand-orange text-white'
                  : 'bg-brand-subtle/50 text-brand-mid hover:text-brand-dark dark:hover:text-brand-light'
              ]"
            >
              {{ cat.name }}
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <ToolCard
              v-for="(tool, index) in filteredTools"
              :key="tool.id"
              :tool="tool"
              :index="index"
              @click="openTool(tool.id)"
            />
          </div>
        </section>
      </div>
    </main>

    <!-- Tool Modal -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="activeTool"
        class="fixed inset-0 z-50 flex items-start md:items-center justify-center p-4 md:p-8 bg-black/50 backdrop-blur-sm overflow-y-auto"
        @click.self="closeTool"
      >
        <div
          class="w-full max-w-4xl max-h-[85dvh] bg-white dark:bg-brand-dark rounded-3xl shadow-2xl overflow-hidden mt-16 md:mt-0 animate-slide-up flex flex-col"
        >
          <div class="flex items-center justify-between p-6 border-b border-brand-subtle/50 dark:border-white/10 flex-shrink-0">
            <div class="flex items-center gap-3">
              <component :is="getToolIcon(activeTool)" class="w-6 h-6 text-brand-orange" />
              <h3 class="text-xl font-bold">{{ getToolTitle(activeTool) }}</h3>
            </div>
            <button
              @click="closeTool"
              class="p-2 rounded-full hover:bg-brand-subtle/50 dark:hover:bg-white/10 transition-colors"
            >
              <X class="w-5 h-5" />
            </button>
          </div>
          <div class="p-6 overflow-y-auto min-h-[300px]">
            <component :is="toolComponents[activeTool]" />
          </div>
        </div>
      </div>
    </Transition>

    <!-- Mobile Bottom Nav -->
    <div class="fixed bottom-0 left-0 right-0 z-40 md:hidden glass-panel border-t border-brand-subtle/50 dark:border-white/10 px-4 py-2 safe-area-pb">
      <div class="flex items-center justify-around">
        <button
          v-for="cat in categories"
          :key="cat.id"
          @click="activeCategory = cat.id; scrollToTools()"
          :class="[
            'flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors',
            activeCategory === cat.id ? 'text-brand-orange' : 'text-brand-mid'
          ]"
        >
          <component :is="cat.icon" class="w-5 h-5" />
          <span class="text-[10px] font-medium">{{ cat.name }}</span>
        </button>
      </div>
    </div>

    <Footer />
    <Toast />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, defineAsyncComponent } from 'vue'
import { gsap } from 'gsap'
import {
  FileImage, FileText, FileType, Droplets,
  X, Image, Images, FileDown, Eraser, ArrowLeftRight,
  LayoutGrid, Image as ImageIcon, Files, Repeat, Table, Presentation
} from 'lucide-vue-next'
import { useTheme } from './composables/useTheme'
import Navbar from './components/Navbar.vue'
import ToolCard from './components/ToolCard.vue'
import Footer from './components/Footer.vue'
import Toast from './components/Toast.vue'
import LoadingPlaceholder from './components/LoadingPlaceholder.vue'

function createAsyncTool(loader: () => Promise<any>) {
  return defineAsyncComponent({
    loader,
    loadingComponent: LoadingPlaceholder,
    delay: 0,
  })
}

const ImageConverter = createAsyncTool(() => import('./views/ImageConverter.vue'))
const ImageToPdf = createAsyncTool(() => import('./views/ImageToPdf.vue'))
const PdfToImage = createAsyncTool(() => import('./views/PdfToImage.vue'))
const WatermarkRemover = createAsyncTool(() => import('./views/WatermarkRemover.vue'))
const ImageCompressor = createAsyncTool(() => import('./views/ImageCompressor.vue'))
const ImageFormatConvert = createAsyncTool(() => import('./views/ImageFormatConvert.vue'))
const WordToPdf = createAsyncTool(() => import('./views/WordToPdf.vue'))
const ExcelConverter = createAsyncTool(() => import('./views/ExcelConverter.vue'))
const PptxExtractor = createAsyncTool(() => import('./views/PptxExtractor.vue'))

gsap.registerPlugin()

useTheme() // Initialize theme
const heroTitle = ref<HTMLElement>()
const heroDesc = ref<HTMLElement>()
const heroCta = ref<HTMLElement>()
const activeTool = ref<string | null>(null)
const activeCategory = ref('all')

const categories = [
  { id: 'all', name: '全部', icon: LayoutGrid },
  { id: 'image', name: '图片', icon: ImageIcon },
  { id: 'pdf', name: 'PDF', icon: Files },
  { id: 'doc', name: '文档', icon: FileText },
  { id: 'convert', name: '转换', icon: Repeat },
]

const tools = [
  {
    id: 'image-format',
    title: '图片格式转换',
    desc: 'JPG、PNG、WEBP、BMP 等格式互转',
    icon: Image,
    category: 'image',
    color: 'text-brand-orange',
    bgColor: 'bg-brand-orange/10',
  },
  {
    id: 'image-compress',
    title: '图片压缩',
    desc: '智能压缩图片体积，保持画质',
    icon: FileDown,
    category: 'image',
    color: 'text-brand-green',
    bgColor: 'bg-brand-green/10',
  },
  {
    id: 'image-to-pdf',
    title: '图片转 PDF',
    desc: '将多张图片合并为 PDF 文件',
    icon: FileText,
    category: 'pdf',
    color: 'text-brand-blue',
    bgColor: 'bg-brand-blue/10',
  },
  {
    id: 'pdf-to-image',
    title: 'PDF 转图片',
    desc: '将 PDF 页面转为高清图片',
    icon: Images,
    category: 'pdf',
    color: 'text-brand-orange',
    bgColor: 'bg-brand-orange/10',
  },
  {
    id: 'watermark-remove',
    title: '图片去水印',
    desc: '涂抹去除图片中的水印或杂物',
    icon: Eraser,
    category: 'image',
    color: 'text-brand-blue',
    bgColor: 'bg-brand-blue/10',
  },
  {
    id: 'image-convert-advanced',
    title: '图片高级转换',
    desc: '调整尺寸、裁剪、旋转、翻转',
    icon: ArrowLeftRight,
    category: 'convert',
    color: 'text-brand-green',
    bgColor: 'bg-brand-green/10',
  },
  {
    id: 'word-to-pdf',
    title: 'Word 转 PDF',
    desc: '将 Word 文档转换为 PDF 格式',
    icon: FileText,
    category: 'doc',
    color: 'text-brand-blue',
    bgColor: 'bg-brand-blue/10',
  },
  {
    id: 'excel-convert',
    title: 'Excel 转换器',
    desc: 'Excel 转 CSV、JSON、PDF、文本',
    icon: Table,
    category: 'doc',
    color: 'text-brand-green',
    bgColor: 'bg-brand-green/10',
  },
  {
    id: 'pptx-extract',
    title: 'PPTX 提取图片',
    desc: '提取 PPT 中的所有图片资源',
    icon: Presentation,
    category: 'doc',
    color: 'text-brand-orange',
    bgColor: 'bg-brand-orange/10',
  },
]

const toolComponents: Record<string, any> = {
  'image-format': ImageFormatConvert,
  'image-compress': ImageCompressor,
  'image-to-pdf': ImageToPdf,
  'pdf-to-image': PdfToImage,
  'watermark-remove': WatermarkRemover,
  'image-convert-advanced': ImageConverter,
  'word-to-pdf': WordToPdf,
  'excel-convert': ExcelConverter,
  'pptx-extract': PptxExtractor,
}

const filteredTools = computed(() => {
  if (activeCategory.value === 'all') return tools
  return tools.filter(t => t.category === activeCategory.value)
})

function getToolIcon(id: string) {
  return tools.find(t => t.id === id)?.icon || FileType
}

function getToolTitle(id: string) {
  return tools.find(t => t.id === id)?.title || ''
}

function openTool(id: string) {
  activeTool.value = id
  document.body.style.overflow = 'hidden'
}

function closeTool() {
  activeTool.value = null
  document.body.style.overflow = ''
}

function scrollToTools() {
  document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })
}

onMounted(() => {
  if (heroTitle.value) {
    gsap.from(heroTitle.value, {
      y: 30,
      opacity: 0,
      duration: 0.8,
      ease: 'power3.out',
    })
  }
  if (heroDesc.value) {
    gsap.from(heroDesc.value, {
      y: 30,
      opacity: 0,
      duration: 0.8,
      delay: 0.2,
      ease: 'power3.out',
    })
  }
  if (heroCta.value) {
    gsap.from(heroCta.value, {
      y: 30,
      opacity: 0,
      duration: 0.8,
      delay: 0.4,
      ease: 'power3.out',
    })
  }
})
</script>
