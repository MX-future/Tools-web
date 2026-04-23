<template>
  <div class="space-y-6">
    <div
      v-if="!excelFile"
      class="border-2 border-dashed border-brand-mid/30 rounded-2xl p-10 text-center transition-all hover:border-brand-orange/50 hover:bg-brand-orange/[0.02]"
      @drop.prevent="handleDrop"
      @dragover.prevent
      @click="fileInput?.click()"
    >
      <input ref="fileInput" type="file" accept=".xlsx,.xls,.csv" class="hidden" @change="handleFileSelect" />
      <Table class="w-12 h-12 mx-auto mb-4 text-brand-mid" />
      <p class="text-lg font-medium mb-2">上传 Excel 文件</p>
      <p class="text-sm text-brand-mid">支持 .xlsx、.xls、.csv 格式</p>
    </div>

    <div v-else class="space-y-5">
      <div class="flex items-center gap-3 p-4 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50">
        <Table class="w-8 h-8 text-brand-green" />
        <div class="flex-1 min-w-0">
          <p class="font-medium truncate">{{ excelFile.name }}</p>
          <p class="text-sm text-brand-mid">{{ formatSize(excelFile.size) }}</p>
        </div>
        <button @click="reset" class="p-2 rounded-lg hover:bg-brand-subtle/50 transition-colors">
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Sheet Selector -->
      <div v-if="sheetNames.length > 0" class="space-y-2">
        <label class="block text-sm font-medium">选择工作表</label>
        <div class="flex gap-2 flex-wrap">
          <button
            v-for="name in sheetNames"
            :key="name"
            @click="activeSheet = name"
            :class="[
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
              activeSheet === name ? 'bg-brand-orange text-white' : 'bg-brand-subtle/30 hover:bg-brand-subtle/50'
            ]"
          >
            {{ name }}
          </button>
        </div>
      </div>

      <!-- Output Format -->
      <div class="space-y-2">
        <label class="block text-sm font-medium">输出格式</label>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="fmt in outputFormats"
            :key="fmt.value"
            @click="outputFormat = fmt.value"
            :class="[
              'px-3 py-2 rounded-xl text-sm font-medium transition-all',
              outputFormat === fmt.value ? 'bg-brand-orange text-white' : 'bg-brand-subtle/30 hover:bg-brand-subtle/50'
            ]"
          >
            {{ fmt.label }}
          </button>
        </div>
      </div>

      <!-- Progress -->
      <div v-if="converting" class="space-y-2">
        <div class="flex justify-between text-sm">
          <span class="text-brand-mid">{{ progressStage }}</span>
          <span class="font-medium">{{ progress }}%</span>
        </div>
        <div class="h-2 bg-brand-subtle/30 rounded-full overflow-hidden">
          <div
            class="h-full bg-brand-orange rounded-full transition-all duration-300 ease-out"
            :style="{ width: progress + '%' }"
          />
        </div>
      </div>

      <div class="flex gap-3">
        <button @click="convert" :disabled="converting" class="btn-primary flex-1 flex items-center justify-center gap-2">
          <Loader2 v-if="converting" class="w-4 h-4 animate-spin" />
          <FileOutput v-else class="w-4 h-4" />
          {{ converting ? '转换中...' : '开始转换' }}
        </button>
        <button v-if="resultUrl" @click="download" class="btn-secondary flex items-center justify-center gap-2">
          <Download class="w-4 h-4" />
          下载
        </button>
      </div>

      <!-- Preview -->
      <div v-if="previewData.length > 0" class="p-4 rounded-xl bg-brand-subtle/20 border border-brand-subtle/50">
        <p class="text-sm font-medium mb-2 text-brand-mid">数据预览（前 10 行）</p>
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead>
              <tr class="border-b border-brand-subtle/50">
                <th v-for="(header, i) in previewHeaders" :key="i" class="text-left py-1.5 pr-3 font-medium text-brand-mid whitespace-nowrap">
                  {{ header }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, ri) in previewData" :key="ri" class="border-b border-brand-subtle/30">
                <td v-for="(cell, ci) in row" :key="ci" class="py-1.5 pr-3 whitespace-nowrap">
                  {{ cell }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Table, X, FileOutput, Download, Loader2 } from 'lucide-vue-next'
import * as XLSX from 'xlsx'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { useToast } from '../composables/useToast'

const fileInput = ref<HTMLInputElement>()
const excelFile = ref<File | null>(null)
const converting = ref(false)
const progress = ref(0)
const progressStage = ref('')
const resultUrl = ref('')
const resultExt = ref('csv')
const outputFormat = ref('csv')
const workbook = ref<any>(null)
const sheetNames = ref<string[]>([])
const activeSheet = ref('')
const previewHeaders = ref<string[]>([])
const previewData = ref<any[][]>([])

const outputFormats = [
  { label: 'CSV', value: 'csv' },
  { label: 'JSON', value: 'json' },
  { label: 'PDF', value: 'pdf' },
  { label: '纯文本', value: 'txt' },
]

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
  if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv'))) {
    loadFile(file)
  }
}

async function loadFile(file: File) {
  excelFile.value = file
  const arrayBuffer = await file.arrayBuffer()
  workbook.value = XLSX.read(arrayBuffer, { type: 'array' })
  sheetNames.value = workbook.value.SheetNames
  activeSheet.value = sheetNames.value[0] || ''
}

function updatePreview() {
  if (!workbook.value || !activeSheet.value) return
  const sheet = workbook.value.Sheets[activeSheet.value]
  const json = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][]
  if (json.length > 0) {
    previewHeaders.value = json[0].map(String)
    previewData.value = json.slice(1, 11).map(row =>
      previewHeaders.value.map((_, i) => String(row[i] ?? ''))
    )
  } else {
    previewHeaders.value = []
    previewData.value = []
  }
}

watch(activeSheet, updatePreview)

async function convert() {
  if (!workbook.value || !activeSheet.value) return
  converting.value = true
  progress.value = 0
  progressStage.value = '读取数据...'

  try {
    const sheet = workbook.value.Sheets[activeSheet.value]

    if (outputFormat.value === 'csv') {
      progress.value = 30
      progressStage.value = '生成 CSV...'
      await new Promise(r => setTimeout(r, 50))
      const csv = XLSX.utils.sheet_to_csv(sheet)
      progress.value = 70
      progressStage.value = '打包文件...'
      await new Promise(r => setTimeout(r, 50))
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      resultUrl.value = URL.createObjectURL(blob)
      resultExt.value = 'csv'
      progress.value = 100
      progressStage.value = '转换完成'
    } else if (outputFormat.value === 'json') {
      progress.value = 30
      progressStage.value = '生成 JSON...'
      await new Promise(r => setTimeout(r, 50))
      const json = XLSX.utils.sheet_to_json(sheet)
      progress.value = 70
      progressStage.value = '打包文件...'
      await new Promise(r => setTimeout(r, 50))
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' })
      resultUrl.value = URL.createObjectURL(blob)
      resultExt.value = 'json'
      progress.value = 100
      progressStage.value = '转换完成'
    } else if (outputFormat.value === 'txt') {
      progress.value = 30
      progressStage.value = '生成文本...'
      await new Promise(r => setTimeout(r, 50))
      const txt = XLSX.utils.sheet_to_txt(sheet)
      progress.value = 70
      progressStage.value = '打包文件...'
      await new Promise(r => setTimeout(r, 50))
      const blob = new Blob([txt], { type: 'text/plain;charset=utf-8;' })
      resultUrl.value = URL.createObjectURL(blob)
      resultExt.value = 'txt'
      progress.value = 100
      progressStage.value = '转换完成'
    } else if (outputFormat.value === 'pdf') {
      progress.value = 10
      progressStage.value = '解析表格数据...'
      const json = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][]
      progress.value = 20
      progressStage.value = '初始化 PDF 文档...'
      const pdfDoc = await PDFDocument.create()
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

      const pageWidth = 595
      const pageHeight = 842
      const margin = 40
      const rowHeight = 14
      const colWidth = Math.min(100, (pageWidth - margin * 2) / Math.max(1, json[0]?.length || 1))

      let page = pdfDoc.addPage([pageWidth, pageHeight])
      let y = pageHeight - margin - 20

      // Title
      page.drawText(excelFile.value!.name, { x: margin, y: pageHeight - margin, size: 14, font: boldFont })
      progress.value = 25
      progressStage.value = '写入内容...'

      const totalRows = json.length
      for (let rowIdx = 0; rowIdx < totalRows; rowIdx++) {
        const row = json[rowIdx]
        if (y < margin + rowHeight) {
          page = pdfDoc.addPage([pageWidth, pageHeight])
          y = pageHeight - margin
        }

        for (let colIdx = 0; colIdx < row.length; colIdx++) {
          const cell = String(row[colIdx] ?? '')
          const cellFont = rowIdx === 0 ? boldFont : font
          const displayText = cell.length > 25 ? cell.slice(0, 22) + '...' : cell
          page.drawText(displayText, {
            x: margin + colIdx * colWidth,
            y,
            size: 9,
            font: cellFont,
          })
        }
        y -= rowHeight

        // 每 5 行更新一次进度，避免过度渲染
        if (rowIdx % 5 === 0 || rowIdx === totalRows - 1) {
          progress.value = 25 + Math.round((rowIdx / Math.max(1, totalRows - 1)) * 60)
        }
      }

      progress.value = 90
      progressStage.value = '生成 PDF 文件...'
      const pdfBytes = await pdfDoc.save()
      progress.value = 95
      progressStage.value = '打包文件...'
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
      resultUrl.value = URL.createObjectURL(blob)
      resultExt.value = 'pdf'
      progress.value = 100
      progressStage.value = '转换完成'
    }
  } catch (err) {
    useToast().error('转换失败：' + (err as Error).message)
  } finally {
    converting.value = false
  }
}

function download() {
  if (!resultUrl.value) return
  const link = document.createElement('a')
  link.href = resultUrl.value
  const name = excelFile.value!.name.replace(/\.[^/.]+$/, '')
  link.download = `${name}_${activeSheet.value}.${resultExt.value}`
  link.click()
}

function reset() {
  excelFile.value = null
  workbook.value = null
  sheetNames.value = []
  activeSheet.value = ''
  resultUrl.value = ''
  progress.value = 0
  progressStage.value = ''
  previewHeaders.value = []
  previewData.value = []
  if (fileInput.value) fileInput.value.value = ''
}
</script>
