import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useTimerConfigStore } from './timerConfigStore'
import { useContextConfigStore } from './contextConfigStore'

// 根据底层宏定义解析出的默认映射关系，将类型分为 normal, pwm, other
const defaultMappings = [
    { name: 'O0', pin: 48, type: 'pwm', desc: '输出口00 (支持高频方波)' },
    { name: 'O1', pin: 49, type: 'normal', desc: '输出口01' },
    { name: 'O2', pin: 50, type: 'pwm', desc: '输出口02 (支持高频方波)' },
    { name: 'O3', pin: 51, type: 'normal', desc: '输出口03' },
    { name: 'O4', pin: 52, type: 'normal', desc: '输出口04' },
    { name: 'O5', pin: 53, type: 'normal', desc: '输出口05' },
    { name: 'O6', pin: 58, type: 'pwm', desc: '输出口06 (支持高频方波)' },
    { name: 'OC', pin: 63, type: 'other', desc: 'OC指示灯' },
    { name: 'ERR', pin: 62, type: 'other', desc: 'ERR指示灯' },
    { name: '5V', pin: 60, type: 'other', desc: '5V指示灯' },
    { name: 'VDD', pin: 18, type: 'other', desc: 'VDD控制' },
    { name: 'VMM', pin: 23, type: 'other', desc: 'VMM控制' }
]

const generateInitialData = () => {
    return defaultMappings.map((d, index) => {
        return {
            id: Date.now() + index,
            name: d.name,
            isUsed: true,           // 默认启用
            description: d.desc,
            gpioPin: d.pin,
            outType: d.type,        // normal | pwm | other
            hwActiveLow: true,      // 硬件有效电平
            signalSource: '',
            contextVarName: '',
            bitPosition: index
        }
    })
}

// 采用 Setup API 形式定义 Store，方便使用 Vue 的响应式 API
export const useOutputConfigStore = defineStore('outputConfig', () => {
    const outputPorts = ref(generateInitialData())

    // --- 核心联动逻辑：监听端口变化，自动同步 us 定时器 ---
    watch(outputPorts, (ports) => {
        // 在用到时才实例化 timerStore，避免 Pinia 挂载时的循环依赖
        const timerStore = useTimerConfigStore()
        const usTimers = timerStore.timers['us']

        // 1. 整理出当前【已启用】且【类型为 PWM】所期望具有的定时器名称集合
        const expectedTimerNames = new Set(
            ports.filter(p => p.isUsed && p.outType === 'pwm')
                .map(p => `TIMER_OUTPUT${p.name}_ENABLE_CTRL`)
        )

        // 2. 清理冗余的联动定时器 (反向遍历以安全删除数组元素)
        // 规则：只要是以 TIMER_OUTPUT 开头并以 _ENABLE_CTRL 结尾，但在期待列表中找不到的，一律清理
        for (let i = usTimers.length - 1; i >= 0; i--) {
            const tName = usTimers[i].name
            if (tName.startsWith('TIMER_OUTPUT') && tName.endsWith('_ENABLE_CTRL')) {
                if (!expectedTimerNames.has(tName)) {
                    timerStore.removeTimer('us', i)
                }
            }
        }

        // 3. 添加缺失的定时器
        expectedTimerNames.forEach(expectedName => {
            const exists = usTimers.some(t => t.name === expectedName)
            if (!exists) {
                // 调用 timerStore 现成的添加方法（会自动分配索引并扩容）
                timerStore.addNewTimer('us')
                // addNewTimer 默认会将新元素 push 到数组末尾，我们直接拿到它修改默认值
                const newTimer = usTimers[usTimers.length - 1]
                newTimer.name = expectedName

                // 找回对应的端口来拼接描述
                const relatedPort = ports.find(p => `TIMER_OUTPUT${p.name}_ENABLE_CTRL` === expectedName)
                newTimer.description = `[联动生成] ${relatedPort?.name} 端口PWM使能定时器`
                newTimer.isUsed = true
            }
            // ========== 2. IOGEN 变量极简动态生成与回填逻辑 ==========
            const contextStore = useContextConfigStore()
            const iogenStruct = contextStore.structs.find(s => s.typeName === 'IOGEN')

            if (iogenStruct) {
                const expectedMembers: any[] = []

                // 【修改 1】：加上 _out_ 前缀
                expectedMembers.push({
                    id: 'io_auto_out_uMCmpsOutputSgnl',
                    name: 'uMCmpsOutputSgnl',
                    type: 'unsigned int',
                    defaultValue: '0',
                    description: '组合输出变量(按 bit 位映射各输出口)'
                })

                ports.filter(p => p.isUsed).forEach(p => {
                    let varName = ''

                    const matchO = /^O(\d+)$/i.exec(p.name)
                    if (matchO) {
                        varName = `uFOutput${matchO[1]}Ctrl`
                    } else {
                        varName = `uF${p.name}Ctrl`
                    }

                    p.contextVarName = varName
                    const fullVarPath = `io->${varName}`

                    if (!p.signalSource || p.signalSource.startsWith('io->uF')) {
                        p.signalSource = fullVarPath
                    }

                    // 【修改 2】：加上 _out_ 前缀
                    expectedMembers.push({
                        id: `io_auto_out_${p.name}`,
                        name: varName,
                        type: 'unsigned int',
                        defaultValue: '0',
                        description: `${p.description || p.name + '输出控制'} [Bit: ${p.bitPosition}]`
                    })
                })

                // 【修改 3】：严格匹配 _out_，绝不误伤 input 的 io_auto_in_ 变量
                const manualAndOtherMembers = iogenStruct.members.filter(m => !m.id.startsWith('io_auto_out_'))
                const existingNames = new Set(manualAndOtherMembers.map(m => m.name))

                const finalAutoMembers = expectedMembers.filter(m => !existingNames.has(m.name))
                iogenStruct.members = [...manualAndOtherMembers, ...finalAutoMembers]
            }
        })
    }, { deep: true, immediate: true }) // immediate: true 保证页面一刷新就会初始化默认需要的3个定时器

    // --- Actions ---

    const enableAll = () => {
        outputPorts.value.forEach(p => p.isUsed = true)
    }

    const resetDefaults = () => {
        outputPorts.value = generateInitialData()
    }

    const addNewPort = () => {
        outputPorts.value.push({
            id: Date.now(),
            name: `NEW_OUT_${outputPorts.value.length}`,
            isUsed: true,
            description: '新增输出',
            gpioPin: 0,
            outType: 'normal', // 新增端口默认类型为 normal
            hwActiveLow: true,
            signalSource: '',
            contextVarName: '',
            bitPosition: outputPorts.value.length
        })
    }

    const removePort = (index: number) => {
        outputPorts.value.splice(index, 1)
    }

    return {
        outputPorts,
        enableAll,
        resetDefaults,
        addNewPort,
        removePort
    }
})