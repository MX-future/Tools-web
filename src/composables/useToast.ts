import { reactive } from 'vue'

export interface ToastItem {
  id: number
  message: string
  type: 'error' | 'success' | 'info'
  duration: number
}

const toasts = reactive<ToastItem[]>([])
let nextId = 1

export function useToast() {
  function show(message: string, type: ToastItem['type'] = 'info', duration = 3000) {
    const id = nextId++
    const toast: ToastItem = { id, message, type, duration }
    toasts.push(toast)

    if (duration > 0) {
      setTimeout(() => {
        remove(id)
      }, duration)
    }

    return id
  }

  function remove(id: number) {
    const index = toasts.findIndex(t => t.id === id)
    if (index > -1) {
      toasts.splice(index, 1)
    }
  }

  return {
    toasts,
    show,
    remove,
    error: (msg: string, duration?: number) => show(msg, 'error', duration),
    success: (msg: string, duration?: number) => show(msg, 'success', duration),
    info: (msg: string, duration?: number) => show(msg, 'info', duration),
  }
}
