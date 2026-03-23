// src/store/contextConfigStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { TimeBaseType, useTimerConfigStore } from './timerConfigStore'

export interface StructMember {
  id: string
  name: string         // 变量名，如 'uFIsolated'
  type: string         // 数据类型，如 'unsigned int'
  defaultValue: string // 【新增】默认初始值，如 '0', '-1'
  description: string  // 注释描述，如 '隔离执行标志位'
}

export interface StructDef {
  id: string
  typeName: string     // 结构体类型，如 'DOORLGEN'
  varName: string      // 全局上下文指针/变量名，如 'drl'
  description: string  // 结构体描述，如 '门逻辑主结构体'
  members: StructMember[]
}

export const useContextConfigStore = defineStore('contextConfig', () => {
  // 1. 定义系统所有的结构体变量库
  const structs = ref<StructDef[]>([
    {
      id: 'struct_doorlgen',
      typeName: 'DOORLGEN',
      varName: 'drl',
      description: '门逻辑状态全局结构体',
      members: [
        // 普通数值
        { id: 'm1', name: 'iRCounNum', type: 'int', defaultValue: '-1', description: '用于SPI传输计数' },
        { id: 'm2', name: 'uFIsolated', type: 'unsigned int', defaultValue: '0', description: '隔离执行标志位' },

        // 数组演示 (一维数组)
        { id: 'm3', name: 'iRCloseForce[9]', type: 'unsigned int', defaultValue: '{0x0d00, 0x0d00, 0x0d00, 0x0d00, 0x0d00, 0x0d00, 0x0d00, 0x0d00, 0x0d00}', description: '关门力' },

        // 数组演示 (多维数组)
        { id: 'm4', name: 'uaDrawData[10][10]', type: 'unsigned int', defaultValue: '{{0}}', description: '曲线画图数据' },

        // 指针/地址演示
        { id: 'm5', name: 'uPSRAMCheckPoint', type: 'unsigned int*', defaultValue: '(unsigned int*)0x200000', description: 'SRAM检测指针地址' },
        { id: 'm6', name: 'iDataRecord', type: 'unsigned int*', defaultValue: '(unsigned int*)0x263000', description: '数据记录指针' }
      ]
    },
    {
      id: 'struct_iogen',
      typeName: 'IOGEN',
      varName: 'io',
      description: '底层IO映射结构体',
      members: [
        { id: 'm6', name: 'uMCmpsOutputSgnl', type: 'unsigned int', defaultValue: '0', description: '输出口信号组合变量' }
      ]
    }
  ])

  const cascaderOptions = computed(() => {
    const options: any[] = []

    // 1. 结构体分组
    structs.value.forEach(st => {
      const children = st.members.map(m => ({
        // 【核心技巧】：叶子节点的 value 直接设为完整引用路径，配合 emitPath: false 使用
        value: `${st.varName}->${m.name}`,
        label: `${m.name} ${m.description ? '(' + m.description + ')' : ''}`
      }))

      // 只有当结构体有成员时才作为父节点加入
      if (children.length > 0) {
        options.push({
          value: st.varName,
          label: `${st.varName} (${st.typeName})`,
          children: children
        })
      }
    })

    // 2. 定时器分组 (可选，如果你也需要选定时器作为变量)
    const timerStore = useTimerConfigStore()
    const timeBases: TimeBaseType[] = ['us', '1ms', '10ms', '100ms', '100ms2']
    const timerChildren: any[] = []

    timeBases.forEach(base => {
      timerStore.timers[base].forEach(t => {
        if (t.isUsed && t.name) {
          timerChildren.push({
            value: `tmr->${t.name}`,
            label: `${t.name} [${base}]`
          })
        }
      })
    })

    if (timerChildren.length > 0) {
      options.push({
        value: 'tmr_group',
        label: 'tmr (定时器组)',
        children: timerChildren
      })
    }

    return options
  })

  // 2. 核心计算属性：提供给下拉框的“扁平化”选项
  const availableFlags = computed(() => {
    const flags: { value: string; label: string }[] = []
    structs.value.forEach(st => {
      st.members.forEach(m => {
        const fullVarName = `${st.varName}->${m.name}`
        flags.push({
          value: fullVarName,
          label: `${fullVarName} - ${m.description}`
        })
      })
    })

    // 跨 Store 获取动态生成的定时器宏
    const timerStore = useTimerConfigStore()
    const timeBases: TimeBaseType[] = ['us', '1ms', '10ms', '100ms', '100ms2']

    timeBases.forEach(base => {
      timerStore.timers[base].forEach(t => {
        if (t.isUsed && t.name) {
          // 根据你的底层代码习惯，定时器通常是通过 tmr->宏名称 来操作的
          const fullVarName = `tmr->${t.name}`
          flags.push({
            value: fullVarName,
            // 加上 [定时器] 前缀，方便在下拉列表里和普通变量区分开
            label: `[定时器] ${fullVarName} - ${t.description || base + '时基'}`
          })
        }
      })
    })

    return flags
  })


  // 3. 基础操作方法
  const addStruct = () => {
    structs.value.push({
      id: `struct_${Date.now()}`,
      typeName: 'NEW_STRUCT',
      varName: 'var',
      description: '新建结构体',
      members: []
    })
  }

  const deleteStruct = (id: string) => {
    const idx = structs.value.findIndex(s => s.id === id)
    if (idx !== -1) structs.value.splice(idx, 1)
  }

  return {
    structs,
    availableFlags,
    addStruct,
    deleteStruct,
    cascaderOptions
  }
})