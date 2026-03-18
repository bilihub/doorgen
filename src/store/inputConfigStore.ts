import { defineStore } from 'pinia'

// 1. 严格按照提供的底层宏定义解析出的默认映射关系
const defaultMappings = [
  // GPIO 映射区域 (带 ! 取反的均设置 hwInverted: true)
  { name: 'READ_INPUT_PORT_00', mapType: 'gpio', pin: 6,  shift: 0, hwInverted: true,  desc: '读取输入口00信号' },
  { name: 'READ_INPUT_PORT_01', mapType: 'gpio', pin: 8,  shift: 0, hwInverted: true,  desc: '读取输入口01信号' },
  { name: 'READ_INPUT_PORT_02', mapType: 'gpio', pin: 10, shift: 0, hwInverted: true,  desc: '读取输入口02信号' },
  { name: 'READ_INPUT_PORT_03', mapType: 'gpio', pin: 7,  shift: 0, hwInverted: true,  desc: '读取输入口03信号' },
  { name: 'READ_INPUT_PORT_04', mapType: 'gpio', pin: 9,  shift: 0, hwInverted: true,  desc: '读取输入口04信号' },
  { name: 'READ_INPUT_PORT_05', mapType: 'gpio', pin: 11, shift: 0, hwInverted: true,  desc: '读取输入口05信号' },
  { name: 'READ_INPUT_PORT_06', mapType: 'gpio', pin: 12, shift: 0, hwInverted: true,  desc: '读取输入口06信号' },
  { name: 'READ_INPUT_PORT_07', mapType: 'gpio', pin: 13, shift: 0, hwInverted: true,  desc: '读取输入口07信号' },
  
  // 数据总线 映射区域 (不带 ! 取反的均设置 hwInverted: false)
  { name: 'READ_INPUT_PORT_08', mapType: 'bus',  pin: 0,  shift: 0, hwInverted: false, desc: '读取输入口08信号' },
  { name: 'READ_INPUT_PORT_09', mapType: 'bus',  pin: 0,  shift: 1, hwInverted: false, desc: '读取输入口09信号' },
  { name: 'READ_INPUT_PORT_10', mapType: 'bus',  pin: 0,  shift: 2, hwInverted: false, desc: '读取输入口10信号' },
  { name: 'READ_INPUT_PORT_11', mapType: 'bus',  pin: 0,  shift: 3, hwInverted: false, desc: '读取输入口11信号' },
  { name: 'READ_INPUT_PORT_12', mapType: 'bus',  pin: 0,  shift: 4, hwInverted: false, desc: '读取输入口12信号' },
  { name: 'READ_INPUT_PORT_13', mapType: 'bus',  pin: 0,  shift: 5, hwInverted: false, desc: '读取输入口13信号' },
  { name: 'READ_INPUT_PORT_14', mapType: 'bus',  pin: 0,  shift: 6, hwInverted: false, desc: '读取输入口14信号' },
  { name: 'READ_INPUT_PORT_15', mapType: 'bus',  pin: 0,  shift: 7, hwInverted: false, desc: '读取输入口15信号' },
  
  // 其他特殊硬件信号
  { name: 'READ_INPUT_VMMOK',   mapType: 'gpio', pin: 15, shift: 0, hwInverted: true,  desc: '读取继电器得电信号' },
  { name: 'READ_INPUT_OSF',     mapType: 'gpio', pin: 17, shift: 0, hwInverted: false, desc: '读取短路反馈信号' },
  { name: 'READ_INPUT_MPB',     mapType: 'gpio', pin: 27, shift: 0, hwInverted: true,  desc: '读取维护按钮信号' }
]

// 2. 初始数据生成器 (根据 defaultMappings 的长度动态生成)
const generateInitialData = () => {
  return defaultMappings.map((d, index) => {
    return {
      id: Date.now() + index, // 生成唯一标识符，便于 Vue 列表渲染
      name: d.name,
      isUsed: true,           // 默认启用
      description: d.desc,
      mapType: d.mapType,
      gpioPin: d.pin,
      bitShift: d.shift,
      hwInverted: d.hwInverted,
      logicInverted: false,   // 逻辑取反默认为 false
      enableFilter: true,     // 默认开启滤波
      filterTimeUp: 20,
      filterTimeDn: 20
    }
  })
}

// 3. 定义并导出 Store
export const useInputConfigStore = defineStore('inputConfig', {
  state: () => ({
    // 全局数据总线配置，完美对应您的宏定义
    busConfig: {
      addrMacro: 'INPUT_PORT_ADDR',     // IO状态地址宏
      addrValue: '0x4000',              // 物理地址
      valMacro: 'INPUT_PORT_08_15',     // 取值宏
      valInvert: true                   // 对应 (~(*((unsigned int *)INPUT_PORT_ADDR))) 里的 ~ 符号
    },
    // 将解析好的 19 个管脚作为初始列表
    inputPorts: generateInitialData()
  }),

  actions: {
    enableAll() {
      this.inputPorts.forEach(p => p.isUsed = true)
    },
    
    resetDefaults() {
      this.inputPorts = generateInitialData()
    },
    
    addNewPort() {
      this.inputPorts.push({
        id: Date.now(),
        name: `READ_NEW_PORT_${this.inputPorts.length}`,
        isUsed: true,
        description: '新增信号',
        mapType: 'gpio',
        gpioPin: 0,
        bitShift: 0,
        hwInverted: false,
        logicInverted: false,
        enableFilter: false,
        filterTimeUp: 20,
        filterTimeDn: 20
      })
    },
    
    removePort(index:number) {
      this.inputPorts.splice(index, 1)
    }
  }
})