<template>
  <div
    class="tool-card p-6 group"
    :style="{ animationDelay: `${index * 50}ms` }"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  >
    <!-- Hover Gradient -->
    <div
      class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
      :class="tool.bgColor.replace('/10', '/5')"
    />

    <div class="relative z-10">
      <!-- Icon -->
      <div
        class="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
        :class="tool.bgColor"
      >
        <component :is="tool.icon" class="w-6 h-6" :class="tool.color" />
      </div>

      <!-- Content -->
      <h3 class="text-lg font-bold mb-1.5">{{ tool.title }}</h3>
      <p class="text-sm text-brand-mid leading-relaxed">{{ tool.desc }}</p>

      <!-- Arrow -->
      <div class="mt-4 flex items-center gap-1 text-sm font-medium text-brand-orange opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <span>开始使用</span>
        <ArrowRight class="w-4 h-4 transition-transform group-hover:translate-x-1" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ArrowRight } from 'lucide-vue-next'

interface Tool {
  id: string
  title: string
  desc: string
  icon: any
  category: string
  color: string
  bgColor: string
}

const props = defineProps<{
  tool: Tool
  index: number
}>()

const isHovered = ref(false)
</script>
