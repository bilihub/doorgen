<template>
  <div class="input-config-container">
    <div class="toolbar">
      <h2 class="title">输入端口配置 (Input Ports)</h2>
      <div class="actions flex">
        <el-checkbox v-model="useIoComposeStatus" border style="margin-right: 8px;">启用 IO 组合状态</el-checkbox>
        <el-checkbox v-model="useSyncoInport" border style="margin-right: 8px;">启用系统时钟滤波</el-checkbox>
        <el-button type="primary" @click="addNewPort">+ 新增端口</el-button>
        <el-button type="success" plain @click="enableAll">全部启用</el-button>
        <el-button type="warning" plain @click="resetDefaults">恢复默认映射</el-button>
      </div>
    </div>

    <el-card shadow="never" class="mb-4 bg-gray-50 border-gray-200"
      :body-style="{ padding: '16px 20px', overflow: 'hidden' }">
      <template #header>
        <div class="flex items-center font-bold text-gray-700">
          <el-icon class="mr-2">
            <Cpu />
          </el-icon> 数据总线全局配置 (Data Bus)
        </div>
      </template>
      <el-form :model="busConfig" class="bus-form">
        <el-form-item label="IO状态地址宏">
          <el-input v-model="busConfig.addrMacro" placeholder="如: INPUT_PORT_ADDR" style="width: 180px;" />
        </el-form-item>
        <el-form-item label="总线地址">
          <el-input v-model="busConfig.addrValue" placeholder="如: 0x4000" style="width: 120px;" />
        </el-form-item>
        <el-form-item label="总线取值宏">
          <el-input v-model="busConfig.valMacro" placeholder="如: INPUT_PORT_08_15" style="width: 180px;" />
        </el-form-item>
        <el-form-item label="整体按位取反 (~)">
          <el-switch v-model="busConfig.valInvert" style="--el-switch-on-color: #409eff" />
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="mb-4 bg-gray-50 border-gray-200"
      :body-style="{ padding: '16px 20px', overflow: 'hidden' }">
      <template #header>
        <div class="flex items-center font-bold text-gray-700">
          <el-icon class="mr-2">
            <Location />
          </el-icon> 门地址全局配置 (Door Address)
        </div>
      </template>

      <el-form :model="addrConfig" class="bus-form" :inline="true">
        <el-form-item label="门地址寄存器">
          <el-input v-model="addrConfig.address" placeholder="如: 0x4080" style="width: 120px;" />
        </el-form-item>

        <el-form-item label="开启双沿滤波">
          <el-switch v-model="addrConfig.enableFilter" style="--el-switch-on-color: #409eff" />
        </el-form-item>

        <el-form-item label="有效地址范围 (十进制)">
          <div class="flex items-center gap-2">
            <el-input-number v-model="addrConfig.minAddr" :min="1" :max="255" :controls="false" placeholder="最小值"
              style="width: 80px;" />
            <span class="text-gray-500 font-bold">~</span>
            <el-input-number v-model="addrConfig.maxAddr" :min="1" :max="255" :controls="false" placeholder="最大值"
              style="width: 80px;" />
          </div>
        </el-form-item>
      </el-form>
    </el-card>

    <el-table :data="inputPorts" border stripe height="calc(100vh - 400px)" style="width: 100%"
      :header-cell-style="{ background: '#f8fafc', color: '#334155', fontWeight: 'bold' }">
      <el-table-column label="宏定义名称" width="150" fixed>
        <template #default="{ row }">
          <el-input v-model="row.name" placeholder="例如: READ_INPUT_PORT_00" />
        </template>
      </el-table-column>

      <el-table-column label="启用" width="70" align="center">
        <template #default="{ row }">
          <el-switch v-model="row.isUsed" />
        </template>
      </el-table-column>

      <el-table-column label="用途描述" min-width="160">
        <template #default="{ row }">
          <el-input v-model="row.description" placeholder="信号描述" :disabled="!row.isUsed" />
        </template>
      </el-table-column>

      <el-table-column label="硬件映射来源" width="280">
        <template #default="{ row }">
          <div class="flex items-center gap-2" :class="{ 'opacity-50': !row.isUsed }">
            <el-select v-model="row.mapType" style="width: 110px" :disabled="!row.isUsed">
              <el-option label="GPIO" value="gpio" />
              <el-option label="数据总线" value="bus" />
            </el-select>

            <el-select v-if="row.mapType === 'gpio'" v-model="row.gpioPin" filterable placeholder="选择引脚" style="flex: 1"
              :disabled="!row.isUsed">
              <el-option v-for="n in 169" :key="n - 1" :label="`GPIO${n - 1}`" :value="n - 1" />
            </el-select>

            <el-select v-else v-model="row.bitShift" placeholder="选择Bit位" style="flex: 1" :disabled="!row.isUsed">
              <el-option v-for="n in 16" :key="n - 1" :label="`Bit ${n - 1} (>> ${n - 1})`" :value="n - 1" />
            </el-select>
          </div>
        </template>
      </el-table-column>

      <el-table-column width="105" align="center">
        <template #header>
          <div class="flex items-center justify-center gap-1">
            硬件取反
            <el-tooltip content="底层宏读取时取反 (!)" placement="top">
              <el-icon class="text-gray-400 cursor-help">
                <QuestionFilled />
              </el-icon>
            </el-tooltip>
          </div>
        </template>
        <template #default="{ row }">
          <el-switch v-model="row.hwInverted" :disabled="!row.isUsed" style="--el-switch-on-color: #f56c6c;" />
        </template>
      </el-table-column>

      <el-table-column width="105" align="center">
        <template #header>
          <div class="flex items-center justify-center gap-1">
            逻辑取反
            <el-tooltip content="业务处理时取反 (USE_REVERSE_INPUT_xx)" placement="top">
              <el-icon class="text-gray-400 cursor-help">
                <QuestionFilled />
              </el-icon>
            </el-tooltip>
          </div>
        </template>
        <template #default="{ row }">
          <el-switch v-model="row.logicInverted" :disabled="!row.isUsed" style="--el-switch-on-color: #e6a23c;" />
        </template>
      </el-table-column>

      <el-table-column label="启用滤波" width="90" align="center">
        <template #default="{ row }">
          <el-switch v-model="row.enableFilter" :disabled="!row.isUsed" />
        </template>
      </el-table-column>

      <el-table-column label="上升沿滤波时间" min-width="220">
        <template #default="{ row }">
          <el-select v-model="row.filterTimeUp" filterable allow-create default-first-option placeholder="输入常数或选变量"
            style="width: 100%;" :disabled="!row.enableFilter">
            <el-option v-for="item in contextStore.availableFlags" :key="item.value" :label="item.label"
              :value="item.value" />
          </el-select>
        </template>
      </el-table-column>

      <el-table-column label="下降沿滤波时间" min-width="220">
        <template #default="{ row }">
          <el-select v-model="row.filterTimeDn" filterable allow-create default-first-option placeholder="输入常数或选变量"
            style="width: 100%;" :disabled="!row.enableFilter">
            <el-option v-for="item in contextStore.availableFlags" :key="item.value" :label="item.label"
              :value="item.value" />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="映射到上下文 (Mapped Var)" min-width="220">
        <template #header>
          <div class="flex items-center gap-1">
            映射到逻辑变量
            <el-tooltip content="将滤波后的信号自动赋值给选定的上下文变量，例如 drl->uFAsdClosed" placement="top">
              <el-icon class="text-gray-400 cursor-help">
                <QuestionFilled />
              </el-icon>
            </el-tooltip>
          </div>
        </template>
        <template #default="{ row }">
          <el-cascader v-model="row.mappedContextVar" :options="contextStore.cascaderOptions"
            :props="{ expandTrigger: 'hover', emitPath: false }" placeholder="请选择 结构体 -> 成员" filterable clearable
            style="width: 100%;" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="80" align="center" fixed="right">
        <template #default="{ $index }">
          <el-button type="danger" link @click="removePort($index)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { storeToRefs } from 'pinia'
import { useInputConfigStore } from '../store/inputConfigStore' // 调整为您实际的路径
import { QuestionFilled, Cpu } from '@element-plus/icons-vue'
import { useContextConfigStore } from '../store/contextConfigStore'

const contextStore = useContextConfigStore()
// 1. 实例化 Store
const store = useInputConfigStore()

// 2. 将 state 提取出来并保持响应式，直接供 template 中的 v-model 使用
const { busConfig, addrConfig, inputPorts, useIoComposeStatus, useSyncoInport } = storeToRefs(store)

// 3. 映射对应的操作方法
const enableAll = () => store.enableAll()
const resetDefaults = () => store.resetDefaults()
const addNewPort = () => store.addNewPort()
const removePort = (index) => store.removePort(index)
</script>

<style scoped>
.input-config-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.title {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.mb-4 {
  margin-bottom: 16px;
}

.mr-2 {
  margin-right: 8px;
}

.bg-gray-50 {
  background-color: #f9fafb;
}

.text-gray-700 {
  color: #374151;
}

.text-gray-400 {
  color: #9ca3af;
}

.font-bold {
  font-weight: 700;
}

.cursor-help {
  cursor: help;
}

/* 使用 Flexbox 自动折行，彻底告别横向滚动条 */
.bus-form {
  display: flex;
  flex-wrap: wrap;
  /* 空间不足时自动换行 */
  align-items: center;
  gap: 16px 24px;
  /* 垂直间距 16px，水平间距 24px */
}

/* 强制重置 Element Plus 表单项的默认边距，防止撑破高度 */
.bus-form .el-form-item {
  margin-bottom: 0 !important;
  margin-right: 0 !important;
}

:deep(.el-input-number.is-controls-right .el-input__wrapper) {
  padding-left: 8px;
  padding-right: 32px;
}

.flex {
  display: flex;
}

.items-center {
  align-items: center;
}

.justify-center {
  justify-content: center;
}

.gap-1 {
  gap: 4px;
}

.gap-2 {
  gap: 8px;
}

.opacity-50 {
  opacity: 0.5;
}
</style>