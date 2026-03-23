// src/store/fsmGraphStore.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Node, Edge } from '@vue-flow/core'

export interface FsmInstance {
    id: string
    name: string
    description: string
    nodes: Node[]
    edges: Edge[]
}

export const useFsmGraphStore = defineStore('fsmGraph', () => {
    // 保存系统中所有的状态机实例
    const fsms = ref<FsmInstance[]>([
        {
            id: 'fsm_default',
            name: 'Main_FSM',
            description: '主控状态机示例',
            nodes: [
                {
                    id: 'node_root',
                    type: 'customState',
                    position: { x: 250, y: 100 },
                    data: { name: 'STATE_ROOT', entry: '', tick: '', exit: '', isRoot: true }
                }
            ],
            edges: []
        }
    ])

    // 新增一个状态机
    const addFsm = () => {
        const newId = `fsm_${Date.now()}`
        fsms.value.push({
            id: newId,
            name: `New_FSM_${fsms.value.length + 1}`,
            description: '新建状态机',
            nodes: [],
            edges: []
        })
        return newId
    }

    // 删除一个状态机
    const deleteFsm = (id: string) => {
        const idx = fsms.value.findIndex(f => f.id === id)
        if (idx !== -1) {
            fsms.value.splice(idx, 1)
        }
    }

    return {
        fsms,
        addFsm,
        deleteFsm
    }
})