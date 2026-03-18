<template>
  <div class="timer-config-container">
    <div class="toolbar">
      <h2 class="title">定时器配置 (Timer Generator)</h2>
    </div>

    <el-card shadow="never" class="mb-4 bg-gray-50 border-gray-200" :body-style="{ padding: '16px 20px' }">
      <template #header>
        <div class="flex items-center font-bold text-gray-700">
          <el-icon class="mr-2"><Timer /></el-icon> 全局时基转换配置 (TADC Conversion)
        </div>
      </template>
      <el-form :model="store.globalConfig" class="global-form" inline>
        <el-form-item label="1ms -> ADC比例 (DFLT_MS_TO_TADC)">
          <el-input-number v-model="store.globalConfig.msToAdc" :min="1" controls-position="right" style="width: 120px;" />
        </el-form-item>
        <el-form-item label="1s -> ADC比例 (DFLT_S_TO_TADC)">
          <el-input-number v-model="store.globalConfig.sToAdc" :min="1" controls-position="right" style="width: 140px;" />
        </el-form-item>
      </el-form>
    </el-card>

    <div class="groups-container">
      <el-card 
        v-for="group in timeBaseGroups" 
        :key="group.base" 
        shadow="never" 
        class="mb-4 group-card"
        :body-style="{ padding: '0' }"
      >
        <template #header>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4">
              <span class="font-bold text-lg text-blue-600">
                {{ group.title }} <span class="text-gray-400 font-mono text-sm ml-1">({{ group.arrayName }})</span>
              </span>
              <div class="flex items-center bg-gray-100 px-3 py-1 rounded">
                <span class="text-sm text-gray-600 mr-2">定义宏容量:</span>
                <el-input-number 
                  v-model="store.capacities[group.base]" 
                  :min="store.minCapacities[group.base]" 
                  size="small" 
                  controls-position="right" 
                  style="width: 90px;" 
                />
              </div>
            </div>
            <el-button type="primary" plain @click="store.addNewTimer(group.base)">
              + 在此组新增
            </el-button>
          </div>
        </template>

        <el-table 
          :data="store.timers[group.base]" 
          border 
          stripe 
          style="width: 100%"
          :header-cell-style="{ background: '#f8fafc', color: '#334155' }"
        >
          <el-table-column label="自动索引" width="90" align="center">
            <template #default="{ row }">
              <el-tag type="info" effect="plain" class="font-mono w-full text-center">
                [{{ row.index }}]
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column label="宏定义名称" width="280">
            <template #default="{ row }">
              <el-input v-model="row.name" placeholder="例如: TIMER_XXX" />
            </template>
          </el-table-column>

          <el-table-column label="启用" width="70" align="center">
            <template #default="{ row }">
              <el-switch v-model="row.isUsed" />
            </template>
          </el-table-column>

          <el-table-column label="用途描述" min-width="200">
            <template #default="{ row }">
              <el-input v-model="row.description" placeholder="信号描述" :disabled="!row.isUsed" />
            </template>
          </el-table-column>

          <el-table-column label="底层 C 映射预览" width="200">
            <template #default="{ row }">
              <div class="mapping-preview text-gray-500 font-mono text-sm" :class="{ 'opacity-50': !row.isUsed }">
                {{ group.arrayName }}[{{ row.index }}]
              </div>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="80" align="center">
            <template #default="{ $index }">
              <el-button type="danger" link @click="store.removeTimer(group.base, $index)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        
        <div v-if="store.timers[group.base].length === 0" class="p-4 text-center text-gray-400 text-sm">
          暂无数据，请点击右上角新增
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Timer } from '@element-plus/icons-vue'
import { useTimerConfigStore } from '../store/timerConfigStore'
import type { TimeBaseType } from '../store/timerConfigStore'

const store = useTimerConfigStore()

// 定义页面的遍历渲染顺序和显示文案
const timeBaseGroups: { base: TimeBaseType, title: string, arrayName: string }[] = [
  { base: 'us', title: '62.5us 时基', arrayName: 'iTusTimer' },
  { base: '1ms', title: '1ms 时基', arrayName: 'iT1msTimer' },
  { base: '10ms', title: '10ms 时基', arrayName: 'iT10msTimer' },
  { base: '100ms', title: '100ms 时基', arrayName: 'iT100msTimer' },
  { base: '100ms2', title: '100ms(2) 辅助时基', arrayName: 'iT100msTimer2' },
]
</script>

<style scoped>
.timer-config-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.toolbar {
  margin-bottom: 16px;
}
.title { margin: 0; font-size: 18px; color: #303133; }

/* 滚动区包裹所有分组卡片 */
.groups-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 8px; /* 给滚动条留点呼吸空间 */
}

.mb-4 { margin-bottom: 16px; }
.mr-2 { margin-right: 8px; }
.ml-1 { margin-left: 4px; }
.bg-gray-50 { background-color: #f9fafb; }
.bg-gray-100 { background-color: #f3f4f6; }
.text-gray-700 { color: #374151; }
.text-gray-600 { color: #4b5563; }
.text-gray-500 { color: #6b7280; }
.text-gray-400 { color: #9ca3af; }
.text-blue-600 { color: #2563eb; }
.font-bold { font-weight: 700; }
.font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.text-sm { font-size: 0.875rem; }
.text-lg { font-size: 1.125rem; }
.w-full { width: 100%; }

.flex { display: flex; }
.items-center { align-items: center; }
.justify-between { justify-content: space-between; }
.gap-4 { gap: 16px; }
.px-3 { padding-left: 12px; padding-right: 12px; }
.py-1 { padding-top: 4px; padding-bottom: 4px; }
.p-4 { padding: 16px; }
.rounded { border-radius: 4px; }
.opacity-50 { opacity: 0.5; }

.global-form .el-form-item {
  margin-bottom: 0 !important;
  margin-right: 24px;
}

.mapping-preview {
  background-color: #f1f5f9;
  padding: 4px 8px;
  border-radius: 4px;
  display: inline-block;
}

/* 覆盖卡片头部样式让它更紧凑 */
:deep(.group-card .el-card__header) {
  padding: 12px 20px;
  background-color: #ffffff;
}
</style>