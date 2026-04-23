<template>
  <nav
    class="fixed top-0 left-0 right-0 z-40 transition-all duration-300"
    :class="isScrolled ? 'bg-white/80 dark:bg-brand-dark/80 backdrop-blur-xl shadow-sm' : 'bg-transparent'"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16 md:h-20">
        <!-- Logo -->
        <a href="/" class="flex items-center gap-2.5 group">
          <div class="w-9 h-9 rounded-xl bg-brand-orange flex items-center justify-center transition-transform group-hover:scale-105">
            <Wrench class="w-5 h-5 text-white" />
          </div>
          <span class="text-xl font-bold tracking-tight">ToolBox</span>
        </a>

        <!-- Desktop Nav -->
        <div class="hidden md:flex items-center gap-8">
          <a href="#tools" class="text-sm font-medium text-brand-mid hover:text-brand-dark dark:hover:text-brand-light transition-colors">
            全部工具
          </a>
          <a href="#" class="text-sm font-medium text-brand-mid hover:text-brand-dark dark:hover:text-brand-light transition-colors">
            使用指南
          </a>
          <button
            @click="toggle"
            class="flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-brand-subtle/50 dark:hover:bg-white/10 transition-colors text-sm font-medium"
            :title="themeLabel"
          >
            <component :is="themeIcon" class="w-4 h-4" />
            <span class="hidden lg:inline">{{ themeLabel }}</span>
          </button>
        </div>

        <!-- Mobile Menu Button -->
        <div class="flex md:hidden items-center gap-2">
          <button
            @click="toggle"
            class="p-2.5 rounded-xl hover:bg-brand-subtle/50 dark:hover:bg-white/10 transition-colors"
            :title="themeLabel"
          >
            <component :is="themeIcon" class="w-5 h-5" />
          </button>
          <button
            @click="mobileMenuOpen = !mobileMenuOpen"
            class="p-2.5 rounded-xl hover:bg-brand-subtle/50 dark:hover:bg-white/10 transition-colors"
          >
            <Menu v-if="!mobileMenuOpen" class="w-5 h-5" />
            <X v-else class="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Menu -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="mobileMenuOpen"
        class="md:hidden bg-white/95 dark:bg-brand-dark/95 backdrop-blur-xl border-t border-brand-subtle/50 dark:border-white/10"
      >
        <div class="px-4 py-4 space-y-3">
          <a
            href="#tools"
            @click="mobileMenuOpen = false"
            class="block px-4 py-3 rounded-xl text-sm font-medium hover:bg-brand-subtle/50 dark:hover:bg-white/10 transition-colors"
          >
            全部工具
          </a>
          <a
            href="#"
            @click="mobileMenuOpen = false"
            class="block px-4 py-3 rounded-xl text-sm font-medium hover:bg-brand-subtle/50 dark:hover:bg-white/10 transition-colors"
          >
            使用指南
          </a>
        </div>
      </div>
    </Transition>
  </nav>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Wrench, Sun, Moon, Monitor, Menu, X } from 'lucide-vue-next'
import { useTheme } from '../composables/useTheme'

const { preference, toggle } = useTheme()
const isScrolled = ref(false)
const mobileMenuOpen = ref(false)

const themeIcon = computed(() => {
  if (preference.value === 'system') return Monitor
  if (preference.value === 'light') return Sun
  return Moon
})

const themeLabel = computed(() => {
  if (preference.value === 'system') return '跟随系统'
  if (preference.value === 'light') return '浅色模式'
  return '深色模式'
})

function handleScroll() {
  isScrolled.value = window.scrollY > 20
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>
