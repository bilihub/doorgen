<template>
  <el-dialog 
    title="条件字典管理 (Conditions)" 
    v-model="visible" 
    width="800px" 
    append-to-body
    destroy-on-close
  >
    <div style="margin-bottom: 15px; display: flex; justify-content: space-between;">
      <el-button type="primary" @click="addCondition">
        <el-icon class="mr-1"><Plus /></el-icon> 新增判断条件
      </el-button>
    </div>

    <el-table :data="store.conditions" border stripe max-height="500">
      <el-table-column label="条件名称 (宏名称)" width="200">
        <template #default="{ row }">
          <el-input v-model="row.name" placeholder="如: Check_IsEmergency" />
        </template>
      </el-table-column>
      
      <el-table-column label="C语言判定表达式" min-width="250">
        <template #default="{ row }">
          <el-input v-model="row.expression" placeholder="如: drl->uFEmergency == 1" />
        </template>
      </el-table-column>
      
      <el-table-column label="中文描述" width="180">
        <template #default="{ row }">
          <el-input v-model="row.description" placeholder="用途说明" />
        </template>
      </el-table-column>
      
      <el-table-column label="操作" width="70" align="center" fixed="right">
        <template #default="{ $index }">
          <el-button type="danger" circle size="small" @click="removeCondition($index)">
            <el-icon><Delete /></el-icon>
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRuleStore } from '../store/ruleConfigStore'
import { Plus, Delete } from '@element-plus/icons-vue'

const store = useRuleStore()
const visible = ref(false)

const open = () => {
  visible.value = true
}

const addCondition = () => {
  store.conditions.push({
    id: `c_${Date.now()}`,
    name: '',
    expression: '',
    description: ''
  })
}

const removeCondition = (index: number) => {
  store.conditions.splice(index, 1)
}

defineExpose({ open })
</script>

<style scoped>
.mr-1 { margin-right: 4px; }
</style>