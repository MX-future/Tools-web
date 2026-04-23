<template>
  <Teleport to="body">
    <div class="fixed top-4 left-4 right-4 z-[100] flex flex-col items-center gap-2 pointer-events-none">
      <TransitionGroup
        enter-active-class="transition duration-300 ease-out"
        enter-from-class="opacity-0 -translate-y-2 scale-95"
        enter-to-class="opacity-100 translate-y-0 scale-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="opacity-100 translate-y-0 scale-100"
        leave-to-class="opacity-0 -translate-y-2 scale-95"
      >
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="pointer-events-auto max-w-xl w-full flex items-start gap-3 px-4 py-3.5 rounded-2xl shadow-xl border backdrop-blur-xl"
          :class="toastClass(toast.type)"
        >
          <component :is="iconMap[toast.type]" class="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p class="text-sm font-medium leading-relaxed flex-1 break-words">{{ toast.message }}</p>
          <button
            @click="remove(toast.id)"
            class="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex-shrink-0"
          >
            <X class="w-4 h-4 opacity-60" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { CircleX, CircleCheck, Info, X } from 'lucide-vue-next'
import { useToast } from '../composables/useToast'

const { toasts, remove } = useToast()

const iconMap = {
  error: CircleX,
  success: CircleCheck,
  info: Info,
}

function toastClass(type: string) {
  switch (type) {
    case 'error':
      return 'bg-red-50/90 dark:bg-red-950/80 border-red-200 dark:border-red-800/50 text-red-800 dark:text-red-200'
    case 'success':
      return 'bg-green-50/90 dark:bg-green-950/80 border-green-200 dark:border-green-800/50 text-green-800 dark:text-green-200'
    default:
      return 'bg-white/90 dark:bg-white/10 border-brand-subtle/50 dark:border-white/10 text-brand-dark dark:text-brand-light'
  }
}
</script>
