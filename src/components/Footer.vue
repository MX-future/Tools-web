<template>
  <footer class="border-t border-brand-subtle/50 dark:border-white/10 py-8 px-4 sm:px-6 lg:px-8">
    <div class="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
      <div class="flex items-center gap-2">
        <div class="w-7 h-7 rounded-lg bg-brand-orange flex items-center justify-center">
          <Wrench class="w-4 h-4 text-white" />
        </div>
        <span class="font-bold text-sm">ToolBox</span>
      </div>
      <p class="text-sm text-brand-mid text-center">
        所有文件处理均在本地完成，保护您的隐私安全
      </p>
      <p class="text-sm text-brand-mid">
        © 2026 ToolBox
      </p>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { Wrench } from 'lucide-vue-next'
</script>
