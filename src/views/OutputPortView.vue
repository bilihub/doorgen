<template>
    <div class="output-config-container">
        <div class="toolbar">
            <h2 class="title">输出端口配置 (Output Ports)</h2>
            <div class="actions">
                <el-button type="primary" @click="addNewPort">+ 新增端口</el-button>
                <el-button type="success" plain @click="enableAll">全部启用</el-button>
                <el-button type="warning" plain @click="resetDefaults">恢复默认映射</el-button>
            </div>
        </div>

        <el-table :data="outputPorts" border stripe height="calc(100vh - 180px)" style="width: 100%"
            :header-cell-style="{ background: '#f8fafc', color: '#334155', fontWeight: 'bold' }">
            <el-table-column label="输出标识 (Name)" width="180" fixed>
                <template #default="{ row }">
                    <el-input v-model="row.name" placeholder="例如: O0" />
                </template>
            </el-table-column>

            <el-table-column label="启用" width="80" align="center">
                <template #default="{ row }">
                    <el-switch v-model="row.isUsed" />
                </template>
            </el-table-column>

            <el-table-column label="用途描述" min-width="180">
                <template #default="{ row }">
                    <el-input v-model="row.description" placeholder="输出口描述" :disabled="!row.isUsed" />
                </template>
            </el-table-column>

            <el-table-column label="状态读取 (Signal Source)" min-width="220">
                <template #header>
                    <div class="flex items-center gap-1">
                        读取来源变量
                        <el-tooltip content="可选择 Context 变量或直接手动输入常数(如: 1)" placement="top">
                            <el-icon class="text-gray-400 cursor-help">
                                <QuestionFilled />
                            </el-icon>
                        </el-tooltip>
                    </div>
                </template>
                <template #default="{ row }">
                    <el-cascader v-model="row.signalSource" :options="contextStore.cascaderOptions" :props="{
                        expandTrigger: 'hover',
                        emitPath: false
                    }" placeholder="请选择 结构体 -> 成员" filterable style="flex: 1;width: 100%;" />
                </template>
            </el-table-column>

            <el-table-column label="硬件引脚 (GPIO)" width="180">
                <template #default="{ row }">
                    <el-select v-model="row.gpioPin" filterable placeholder="选择引脚" class="w-full"
                        :disabled="!row.isUsed">
                        <el-option v-for="n in 169" :key="n - 1" :label="`GPIO${n - 1}`" :value="n - 1" />
                    </el-select>
                </template>
            </el-table-column>
            <el-table-column label="组合Bit位" width="120" align="center">
                <template #header>
                    <div class="flex items-center justify-center gap-1">
                        Bit位
                        <el-tooltip content="在 uMCmpsOutputSgnl 变量中的位置 (0-31)" placement="top">
                            <el-icon class="text-gray-400 cursor-help">
                                <QuestionFilled />
                            </el-icon>
                        </el-tooltip>
                    </div>
                </template>
                <template #default="{ row }">
                    <el-input-number v-model="row.bitPosition" :min="0" :max="31" :controls="false" style="width: 100%;"
                        :disabled="!row.isUsed" placeholder="0-31" />
                </template>
            </el-table-column>

            <el-table-column width="160" align="center">
                <template #header>
                    <div class="flex items-center justify-center gap-1">
                        输出类型
                        <el-tooltip content="Normal(常规) / PWM(高频) / Other(其他特殊功能)" placement="top">
                            <el-icon class="text-gray-400 cursor-help">
                                <QuestionFilled />
                            </el-icon>
                        </el-tooltip>
                    </div>
                </template>
                <template #default="{ row }">
                    <el-select v-model="row.outType" :disabled="!row.isUsed" class="w-full">
                        <el-option label="普通 (Normal)" value="normal" />
                        <el-option label="方波 (PWM)" value="pwm" />
                        <el-option label="其他 (Other)" value="other" />
                    </el-select>
                </template>
            </el-table-column>

            <el-table-column width="130" align="center">
                <template #header>
                    <div class="flex items-center justify-center gap-1">
                        低电平有效
                        <el-tooltip content="开启表示硬件上输出0时使能(ENABLE)" placement="top">
                            <el-icon class="text-gray-400 cursor-help">
                                <QuestionFilled />
                            </el-icon>
                        </el-tooltip>
                    </div>
                </template>
                <template #default="{ row }">
                    <el-switch v-model="row.hwActiveLow" :disabled="!row.isUsed"
                        style="--el-switch-on-color: #f56c6c;" />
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
import { useOutputConfigStore } from '../store/outputConfigStore'
import { QuestionFilled } from '@element-plus/icons-vue'
import { useContextConfigStore } from '../store/contextConfigStore'

const store = useOutputConfigStore()
const contextStore = useContextConfigStore()
const { outputPorts } = storeToRefs(store)

const enableAll = () => store.enableAll()
const resetDefaults = () => store.resetDefaults()
const addNewPort = () => store.addNewPort()
const removePort = (index) => store.removePort(index)
</script>

<style scoped>
.output-config-container {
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

.w-full {
    width: 100%;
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

.text-gray-400 {
    color: #9ca3af;
}

.cursor-help {
    cursor: help;
}
</style>