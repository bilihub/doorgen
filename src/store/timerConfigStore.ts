// src/store/timerConfigStore.ts
import { defineStore } from 'pinia'
import { reactive, computed } from 'vue'

export type TimeBaseType = 'us' | '1ms' | '10ms' | '100ms' | '100ms2'

export interface TimerItem {
  id: string
  name: string
  isUsed: boolean
  description: string
  index: number // 自动分配的数组索引
}

export const useTimerConfigStore = defineStore('timerConfig', () => {
  // 1. 恢复全局 ADC 转换比例配置
  const globalConfig = reactive({
    msToAdc: 16,
    sToAdc: 16000
  })

  // 2. 各组的当前数组容量配置
  const capacities = reactive<Record<TimeBaseType, number>>({
    'us': 3,
    '1ms': 25,
    '10ms': 32,
    '100ms': 23,
    '100ms2': 27
  })

  // 3. 按时基分组的定时器列表
  const timers = reactive<Record<TimeBaseType, TimerItem[]>>({
    'us': [
      { id: '1', name: 'TIMER_ERROR_BREATHE_CTRL', isUsed: true, description: 'ERROR闪亮专用', index: 0 }
    ],
    '1ms': [],
    '10ms': [],
    '100ms': [],
    '100ms2': []
  })

  // 内部算法：寻找该组最小未使用的索引 (填补空缺)
  const allocateNextIndex = (base: TimeBaseType) => {
    const usedIndices = timers[base].map(t => t.index)
    let i = 0
    while (usedIndices.includes(i)) {
      i++
    }
    return i
  }

  // 4. 新增定时器：自动分配索引 + 自动扩充容量
  const addNewTimer = (base: TimeBaseType) => {
    const nextIndex = allocateNextIndex(base)

    // 【核心逻辑】：如果分配的索引触及或超过了当前定义的容量，自动增加该组容量
    if (nextIndex >= capacities[base]) {
      capacities[base] = nextIndex + 1
    }

    timers[base].push({
      id: crypto.randomUUID(),
      name: `NEW_TIMER_${base.toUpperCase()}_${nextIndex}`,
      isUsed: true,
      description: '',
      index: nextIndex
    })
  }

  // 5. 删除定时器
  const removeTimer = (base: TimeBaseType, rowIndex: number) => {
    timers[base].splice(rowIndex, 1)
  }

  // 6. 保护机制：计算每组的最小允许容量（防止用户手动把容量改得比当前已有索引还小）
  const minCapacities = computed(() => {
    const mins = {} as Record<TimeBaseType, number>
    const keys: TimeBaseType[] = ['us', '1ms', '10ms', '100ms', '100ms2']
    keys.forEach(k => {
      // 找出当前组里最大的索引，容量至少要比最大索引大 1
      const maxIdx = timers[k].reduce((max, t) => Math.max(max, t.index), -1)
      mins[k] = Math.max(1, maxIdx + 1)
    })
    return mins
  })

  const availableTimers = computed(() => {
    const options: { value: string; label: string }[] = []
    const keys: TimeBaseType[] = ['us', '1ms', '10ms', '100ms', '100ms2']

    keys.forEach(base => {
      timers[base].forEach(t => {
        if (t.isUsed && t.name) {
          options.push({
            value: `tmr->${t.name}`,
            // 标签上带上时基，方便配置动作时知道定时器精度
            label: `${t.name} [${base}] - ${t.description || '未填写描述'}`
          })
        }
      })
    })
    return options
  })

  return {
    globalConfig,
    capacities,
    timers,
    minCapacities,
    availableTimers,
    addNewTimer,
    removeTimer
  }
})