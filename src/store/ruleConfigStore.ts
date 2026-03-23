import { defineStore } from 'pinia'
import { ref } from 'vue'
import { actionTemplates, getTemplateById } from '../utils/actionTemplates'

// --- 类型定义 ---

export interface Condition {
    id: string
    name: string
    expression: string
    description: string
}

export interface ActionTemplate {
    templateId: string           // 关联的动作模板 ID (如 'outTimeSet', 'rawCode')
    params: Record<string, any>  // 动态保存用户填写的参数字典
}

export interface ActionInstance {
    id: string
    name: string
    description: string
    templates: ActionTemplate[]
    finalCode?: string           // 缓存生成的 C 代码
}

export interface Rule {
    id: string
    conditionId: string
    actionId: string
}

export interface Scenario {
    id: string
    name: string
    description: string
    rules: Rule[]
}

// --- Store 定义 ---

export const useRuleStore = defineStore('ruleStore', () => {
    // 1. 判断条件字典 (Check_Func) - 预置蜂鸣器相关条件
    const conditions = ref<Condition[]>([
        { id: 'c1', name: 'Check_IsIsolated', expression: 'drl->uFIsolated == 1', description: '门被隔离' },
        { id: 'c2', name: 'Check_IsEmergency', expression: 'drl->uFEmergency == 1', description: '紧急情况' },
        { id: 'c3', name: 'Check_EedFire', expression: '(drl->uFEedBypass == 0) && (drl->uFEedClosed == 0)', description: '端门火灾联动' },
        { id: 'c4', name: 'Check_AntiPinchLimit', expression: '(drl->uFDoorProcess == 0) && (drl->uFCloseTimesFault == 1)', description: '防夹故障' },
        { id: 'c5', name: 'Check_Closing', expression: '(drl->uFDoorProcess == 2) && (drl->uFCloseTimeSet == 0)', description: '正在关门' },
        { id: 'c6', name: 'Check_MsdDelay', expression: '(drl->uFBuzzyPrphrlFnctn == 1) && (drl->uFMsdBuzzyRequest == 1)', description: '主控延时' },
        { id: 'c99', name: 'Check_Default', expression: 'true', description: '默认垫底条件' }
    ])

    // 2. 执行动作字典 (Act_Func) - 预置蜂鸣器相关动作实例
    const actions = ref<ActionInstance[]>([
        {
            id: 'a1',
            name: 'BuzzerMute',
            description: '蜂鸣器静音',
            templates:
                [{
                    templateId: 'rawCode',
                    params: {
                        code: 'drl->uIOutputBuzzerLamp = 0;\ntmr->TIMER_BUZZER_CONTROL = -1;'
                    }
                }]
        },
        {
            id: 'a2',
            name: 'BuzzerOn',
            description: '蜂鸣器长鸣',
            templates:
                [{
                    templateId: 'rawCode',
                    params: {
                        code: 'drl->uIOutputBuzzerLamp = 0;\ntmr->TIMER_BUZZER_CONTROL = -1;'
                    }
                }]
        },
        {
            id: 'a3',
            name: 'BuzzerFastFlash',
            description: '蜂鸣器快闪(占空比5:5)',
            templates:
                [{
                    templateId: 'rawCode',
                    params: {
                        code: 'drl->uIOutputBuzzerLamp = 0;\ntmr->TIMER_BUZZER_CONTROL = -1;'
                    }
                }]
        },
        {
            id: 'a4',
            name: 'BuzzerSlowFlash',
            description: '蜂鸣器慢闪(占空比2:3)',
            templates:
                [{
                    templateId: 'outTimeSet',
                    params: {
                        timerVar: 'tmr->TIMER_BUZZER_CONTROL',
                        timeUp: 2,
                        timeDn: 3,
                        nodes: [{ target: 'drl->uIOutputBuzzerLamp', phaseA: 1, phaseB: 0 }]
                    }
                }]

        }
    ])

    // 3. 场景配置 (Scenarios) - 对应 RuleSet_t，包含规则执行链
    const scenarios = ref<Scenario[]>([
        {
            id: 's1',
            name: 'BuzzerControl',
            description: '蜂鸣器主控规则逻辑',
            rules: [
                { id: 'r1', conditionId: 'c1', actionId: 'a1' },   // Check_IsIsolated -> BuzzerMute
                { id: 'r2', conditionId: 'c2', actionId: 'a2' },   // Check_IsEmergency -> BuzzerOn
                { id: 'r3', conditionId: 'c3', actionId: 'a3' },   // Check_EedFire -> BuzzerFastFlash
                { id: 'r4', conditionId: 'c4', actionId: 'a2' },   // Check_AntiPinchLimit -> BuzzerOn
                { id: 'r5', conditionId: 'c5', actionId: 'a4' },   // Check_Closing -> BuzzerSlowFlash
                { id: 'r6', conditionId: 'c6', actionId: 'a1' },   // Check_MsdDelay -> BuzzerMute
                { id: 'r7', conditionId: 'c99', actionId: 'a1' }   // Check_Default -> BuzzerMute
            ]
        }
    ])

    // --- 暴露给视图的计算与辅助函数 ---

    // 提供给 UI 的动作模板列表
    const templates = actionTemplates

    // 获取动作实例对应的 C 代码
    // const buildActionCode = (action: ActionInstance) => {
    //     const tpl = getTemplateById(action.templateId)
    //     return tpl ? tpl.generateCode(action.params) : '// 未知模板类型'
    // }

    return {
        conditions,
        actions,
        scenarios,
        templates,
        // buildActionCode
    }
})