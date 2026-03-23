import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useContextConfigStore } from './contextConfigStore'
import { useTimerConfigStore } from './timerConfigStore'

// 1. 直接使用 basename 作为映射名称
const defaultMappings = [
  { name: 'InputPort00', mapType: 'gpio', pin: 6, shift: 0, hwInverted: true, desc: '读取输入口00信号' },
  { name: 'InputPort01', mapType: 'gpio', pin: 8, shift: 0, hwInverted: true, desc: '读取输入口01信号' },
  { name: 'InputPort02', mapType: 'gpio', pin: 10, shift: 0, hwInverted: true, desc: '读取输入口02信号' },
  { name: 'InputPort03', mapType: 'gpio', pin: 7, shift: 0, hwInverted: true, desc: '读取输入口03信号' },
  { name: 'InputPort04', mapType: 'gpio', pin: 9, shift: 0, hwInverted: true, desc: '读取输入口04信号' },
  { name: 'InputPort05', mapType: 'gpio', pin: 11, shift: 0, hwInverted: true, desc: '读取输入口05信号' },
  { name: 'InputPort06', mapType: 'gpio', pin: 12, shift: 0, hwInverted: true, desc: '读取输入口06信号' },
  { name: 'InputPort07', mapType: 'gpio', pin: 13, shift: 0, hwInverted: true, desc: '读取输入口07信号' },

  { name: 'InputPort08', mapType: 'bus', pin: 0, shift: 0, hwInverted: false, desc: '读取输入口08信号' },
  { name: 'InputPort09', mapType: 'bus', pin: 0, shift: 1, hwInverted: false, desc: '读取输入口09信号' },
  { name: 'InputPort10', mapType: 'bus', pin: 0, shift: 2, hwInverted: false, desc: '读取输入口10信号' },
  { name: 'InputPort11', mapType: 'bus', pin: 0, shift: 3, hwInverted: false, desc: '读取输入口11信号' },
  { name: 'InputPort12', mapType: 'bus', pin: 0, shift: 4, hwInverted: false, desc: '读取输入口12信号' },
  { name: 'InputPort13', mapType: 'bus', pin: 0, shift: 5, hwInverted: false, desc: '读取输入口13信号' },
  { name: 'InputPort14', mapType: 'bus', pin: 0, shift: 6, hwInverted: false, desc: '读取输入口14信号' },
  { name: 'InputPort15', mapType: 'bus', pin: 0, shift: 7, hwInverted: false, desc: '读取输入口15信号' },

  { name: 'VMMOK', mapType: 'gpio', pin: 15, shift: 0, hwInverted: true, desc: '读取继电器得电信号' },
  { name: 'OSF', mapType: 'gpio', pin: 17, shift: 0, hwInverted: false, desc: '读取短路反馈信号' },
  { name: 'MntnPshBttn', mapType: 'gpio', pin: 27, shift: 0, hwInverted: true, desc: '读取维护按钮信号' }
]

const generateInitialData = () => {
  return defaultMappings.map((d, index) => {
    return {
      id: Date.now() + index,
      name: d.name,
      isUsed: true,
      description: d.desc,
      mapType: d.mapType,
      gpioPin: d.pin,
      bitShift: d.shift,
      hwInverted: d.hwInverted,
      logicInverted: false,
      enableFilter: true,
      filterTimeUp: '20',
      filterTimeDn: '20',
      mappedContextVar: ''
    }
  })
}

export const useInputConfigStore = defineStore('inputConfig', () => {
  const useIoComposeStatus = ref(true)
  const useSyncoInport = ref(false)
  const busConfig = ref({
    addrMacro: 'INPUT_PORT_ADDR',
    addrValue: '0x4000',
    valMacro: 'INPUT_PORT_08_15',
    valInvert: true
  })
  const addrConfig = ref({
    address: '0x4080',       // 地址状态地址
    enableFilter: true,      // 是否开启双沿滤波
    minAddr: 1,              // 最小有效地址 (十进制)
    maxAddr: 64              // 最大有效地址 (十进制)
  })

  const inputPorts = ref(generateInitialData())

  // --- 极简联动逻辑 ---
  watch([inputPorts, useIoComposeStatus, addrConfig], ([ports, composeStatus, addr]) => {
    const contextStore = useContextConfigStore()
    const iogenStruct = contextStore.structs.find(s => s.typeName === 'IOGEN')

    if (iogenStruct) {
      const expectedMembers: any[] = []

      ports.filter(p => p.isUsed).forEach(p => {
        // 直接使用 p.name 作为基础名称进行拼接，告别正则解析
        const baseName = p.name
        const rawDesc = p.description || p.name

        // 1. 硬件直读信号
        expectedMembers.push({
          id: `io_auto_in_hw_${p.name}`,
          name: `uM${baseName}`,
          type: 'unsigned int',
          defaultValue: '0',
          description: `[硬件读] ${rawDesc}`
        })

        // 2. 反向后信号
        expectedMembers.push({
          id: `io_auto_in_rev_${p.name}`,
          name: `uI${baseName}`,
          type: 'unsigned int',
          defaultValue: '0',
          description: `[反向后] ${rawDesc}`
        })

        // 3. 上一时刻信号
        expectedMembers.push({
          id: `io_auto_in_pre_${p.name}`,
          name: `uMIPre${baseName}`,
          type: 'unsigned int',
          defaultValue: '0',
          description: `[上一时刻] ${rawDesc}`
        })

        // 4. 滤波后信号
        expectedMembers.push({
          id: `io_auto_in_fltr_${p.name}`,
          name: `uF${baseName}Fltr`,
          type: 'unsigned int',
          defaultValue: '0',
          description: `[滤波后] ${rawDesc}`
        })
      })

      const manualAndOtherAutoMembers = iogenStruct.members.filter(m => !m.id.startsWith('io_auto_in_'))
      const existingNames = new Set(manualAndOtherAutoMembers.map(m => m.name))

      const finalAutoMembers = expectedMembers.filter(m => !existingNames.has(m.name))
      iogenStruct.members = [...manualAndOtherAutoMembers, ...finalAutoMembers]
    }
    // ========== 2. 定时器自动联动逻辑 (新增逻辑) ==========
    const timerStore = useTimerConfigStore()
    const t10msTimers = timerStore.timers['10ms']

    // 整理出所有期待存在的 10ms 滤波定时器名称
    const expectedTimerNames = new Set<string>()

    // 2.1 各个输入端口的滤波定时器
    ports.filter(p => p.isUsed && p.enableFilter).forEach(p => {
      expectedTimerNames.add(`TIMER_${p.name.toUpperCase()}_FLTR_T10MS`)
    })

    // 2.2 组合状态滤波定时器
    if (composeStatus) {
      expectedTimerNames.add('TIMER_TEMP_STATUS_T10MS')
    }

    // 2.3 门地址双沿滤波定时器
    if (addr.enableFilter) {
      expectedTimerNames.add('TIMER_ADRR_FLTR_T10MS')
    }

    // 2.4 清理冗余的联动定时器
    for (let i = t10msTimers.length - 1; i >= 0; i--) {
      const tName = t10msTimers[i].name
      // 识别是否是输入模块自动生成的定时器特征
      const isAutoFilterTimer =
        (tName.startsWith('TIMER_') && tName.endsWith('_FLTR_T10MS')) ||
        tName === 'TIMER_TEMP_STATUS_T10MS'

      if (isAutoFilterTimer && !expectedTimerNames.has(tName)) {
        timerStore.removeTimer('10ms', i)
      }
    }

    // 2.5 添加缺失的定时器
    expectedTimerNames.forEach(expectedName => {
      const exists = t10msTimers.some(t => t.name === expectedName)
      if (!exists) {
        timerStore.addNewTimer('10ms')
        const newTimer = t10msTimers[t10msTimers.length - 1]
        newTimer.name = expectedName
        newTimer.isUsed = true

        // 匹配生成友好的描述信息
        if (expectedName === 'TIMER_TEMP_STATUS_T10MS') {
          newTimer.description = '[联动生成] IO组合状态滤波定时器'
        } else if (expectedName === 'TIMER_ADRR_FLTR_T10MS') {
          newTimer.description = '[联动生成] 门地址双沿滤波定时器'
        } else {
          // 提取端口名用于描述
          const portName = expectedName.replace('TIMER_', '').replace('_FLTR_T10MS', '')
          // 找到对应的原始端口以获取中文描述
          const matchedPort = ports.find(p => p.name.toUpperCase() === portName)
          newTimer.description = `[联动生成] ${matchedPort ? matchedPort.name : portName} 端口滤波定时器`
        }
      }
    })
  }, { deep: true, immediate: true })

  // --- Actions ---
  const enableAll = () => {
    inputPorts.value.forEach(p => p.isUsed = true)
  }

  const resetDefaults = () => {
    inputPorts.value = generateInitialData()
  }

  const addNewPort = () => {
    inputPorts.value.push({
      id: Date.now(),
      name: `NewInput${inputPorts.value.length}`, // 新增端口的默认名字也一并简化
      isUsed: true,
      description: '新增信号',
      mapType: 'gpio',
      gpioPin: 0,
      bitShift: 0,
      hwInverted: false,
      logicInverted: false,
      enableFilter: false,
      filterTimeUp: '20',
      filterTimeDn: '20',
      mappedContextVar: ''
    })
  }

  const removePort = (index: number) => {
    inputPorts.value.splice(index, 1)
  }

  return {
    useIoComposeStatus,
    useSyncoInport,
    busConfig,
    addrConfig,
    inputPorts,
    enableAll,
    resetDefaults,
    addNewPort,
    removePort
  }
})