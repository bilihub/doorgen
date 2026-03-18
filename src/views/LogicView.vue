<template>
    <div class="rule-engine-layout">
        <!-- 顶部全局工具栏 (移除标题，降低高度，元素右对齐) -->
        <div class="toolbar">
            <h2 class="title">
                规则引擎配置器
            </h2>
            <div class="actions">
                <el-button type="primary" plain @click="openConditionManager">
                    <el-icon>
                        <Filter />
                    </el-icon> 条件字典 (Conditions)
                </el-button>
                <el-button type="warning" plain @click="openActionManager">
                    <el-icon>
                        <VideoPlay />
                    </el-icon> 动作字典 (Actions)
                </el-button>
            </div>
        </div>

        <el-container class="main-container">
            <!-- 左侧：场景实例列表 -->
            <el-aside width="260px" class="scenario-sidebar">
                <div class="sidebar-header">
                    <span>控制场景 (Scenarios)</span>
                    <el-button type="primary" size="small" circle @click="addScenario">
                        <el-icon>
                            <Plus />
                        </el-icon>
                    </el-button>
                </div>
                <el-menu :default-active="activeScenarioId" @select="handleSelectScenario" class="scenario-menu">
                    <el-menu-item v-for="sc in store.scenarios" :key="sc.id" :index="sc.id">
                        <el-icon>
                            <SetUp />
                        </el-icon>
                        <template #title>
                            <span class="scenario-name" :title="sc.name">{{ sc.name }}</span>
                        </template>
                    </el-menu-item>
                </el-menu>
            </el-aside>

            <!-- 右侧：工作区 -->
            <el-main v-if="activeScenario" class="workspace">
                <!-- 场景基础信息编辑 -->
                <div class="scenario-info-card">
                    <el-form :inline="true" :model="activeScenario" class="scenario-form">
                        <el-form-item label="场景名称">
                            <el-input v-model="activeScenario.name" placeholder="如: BuzzerControl"
                                style="width: 250px" />
                        </el-form-item>
                        <el-form-item label="描述">
                            <el-input v-model="activeScenario.description" placeholder="用途说明" style="width: 300px" />
                        </el-form-item>
                        <el-form-item>
                            <el-popconfirm title="确定要删除当前场景吗？" @confirm="deleteCurrentScenario">
                                <template #reference>
                                    <el-button type="danger" plain>
                                        <el-icon>
                                            <Delete />
                                        </el-icon> 删除场景
                                    </el-button>
                                </template>
                            </el-popconfirm>
                        </el-form-item>
                    </el-form>
                </div>

                <!-- 规则配置表格 -->
                <div class="rule-table-header">
                    <h3>规则执行顺序配置 (自上而下)</h3>
                    <el-button type="primary" @click="addRule">
                        <el-icon>
                            <Plus />
                        </el-icon> 添加规则行
                    </el-button>
                </div>

                <el-table :data="activeScenario.rules" border stripe row-key="id" class="rule-table">
                    <el-table-column label="执行优先级" width="100" align="center">
                        <template #default="scope">
                            <el-tag effect="dark" :type="scope.$index === 0 ? 'danger' : 'info'">
                                Top {{ scope.$index + 1 }}
                            </el-tag>
                        </template>
                    </el-table-column>

                    <el-table-column label="判断条件 (Check_Func)">
                        <template #default="scope">
                            <el-select v-model="scope.row.conditionId" placeholder="请选择触发条件" filterable
                                style="width: 100%">
                                <el-option v-for="cond in store.conditions" :key="cond.id"
                                    :label="`${cond.name} - ${cond.description}`" :value="cond.id" />
                            </el-select>
                        </template>
                    </el-table-column>

                    <el-table-column label="执行动作 (Act_Func)">
                        <template #default="scope">
                            <el-select v-model="scope.row.actionId" placeholder="请选择响应动作" filterable
                                style="width: 100%">
                                <el-option v-for="act in store.actions" :key="act.id"
                                    :label="`${act.name} - ${act.description}`" :value="act.id" />
                            </el-select>
                        </template>
                    </el-table-column>

                    <el-table-column label="操作" width="220" align="center">
                        <template #default="scope">
                            <el-button-group>
                                <el-button size="small" :disabled="scope.$index === 0"
                                    @click="moveRule(scope.$index, -1)">
                                    <el-icon>
                                        <Top />
                                    </el-icon>
                                </el-button>
                                <el-button size="small" :disabled="scope.$index === activeScenario.rules.length - 1"
                                    @click="moveRule(scope.$index, 1)">
                                    <el-icon>
                                        <Bottom />
                                    </el-icon>
                                </el-button>
                                <el-button type="danger" size="small" @click="deleteRule(scope.$index)">
                                    <el-icon>
                                        <Delete />
                                    </el-icon>
                                </el-button>
                            </el-button-group>
                        </template>
                    </el-table-column>
                </el-table>

                <!-- C 代码实时预览 -->
                <div class="code-preview-section">
                    <h4><el-icon>
                            <Document />
                        </el-icon> 场景结构体预览 (RuleSet_t)</h4>
                    <pre><code>{{ generateCArrayPreview() }}</code></pre>
                </div>
            </el-main>

            <!-- 场景为空时的占位 -->
            <el-main v-else class="empty-workspace">
                <el-empty description="请在左侧选择或创建一个控制场景" />
            </el-main>
        </el-container>
        <ConditionManager ref="conditionManagerRef" />
        <ActionManager ref="actionManagerRef" />
    </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRuleStore } from '../store/ruleConfigStore'
import { ElMessage } from 'element-plus'
// 确保你在项目中全局或局部注册了相关的图标，如:
import { Plus, Delete, Top, Bottom, Document, SetUp, Filter, VideoPlay } from '@element-plus/icons-vue'
import ConditionManager from '../components/ConditionManager.vue'
import ActionManager from '../components/ActionManager.vue'
const store = useRuleStore()
const conditionManagerRef = ref<InstanceType<typeof ConditionManager> | null>(null)
const actionManagerRef = ref<InstanceType<typeof ActionManager> | null>(null)
// --- 场景选择与管理 ---
const activeScenarioId = ref<string>(store.scenarios[0]?.id || '')

const activeScenario = computed(() => {
    return store.scenarios.find(s => s.id === activeScenarioId.value)
})

const handleSelectScenario = (index: string) => {
    activeScenarioId.value = index
}

const addScenario = () => {
    const newId = `s_${Date.now()}`
    store.scenarios.push({
        id: newId,
        name: 'New_Rule_Set',
        description: '新建控制场景',
        rules: []
    })
    activeScenarioId.value = newId
    ElMessage.success('已新建场景')
}

const deleteCurrentScenario = () => {
    if (!activeScenarioId.value) return
    const index = store.scenarios.findIndex(s => s.id === activeScenarioId.value)
    if (index !== -1) {
        store.scenarios.splice(index, 1)
        activeScenarioId.value = store.scenarios.length > 0 ? store.scenarios[0].id : ''
        ElMessage.success('场景已删除')
    }
}

// --- 规则行操作 ---
const addRule = () => {
    if (activeScenario.value) {
        activeScenario.value.rules.push({
            id: `r_${Date.now()}`,
            conditionId: '',
            actionId: ''
        })
    }
}

const deleteRule = (index: number) => {
    activeScenario.value?.rules.splice(index, 1)
}

const moveRule = (index: number, direction: number) => {
    if (activeScenario.value) {
        const rules = activeScenario.value.rules
        const targetIndex = index + direction
        if (targetIndex >= 0 && targetIndex < rules.length) {
            const temp = rules[index]
            rules[index] = rules[targetIndex]
            rules[targetIndex] = temp
        }
    }
}

// --- 代码预览生成 ---
const generateCArrayPreview = () => {
    if (!activeScenario.value) return '// 无场景数据'

    const rules = activeScenario.value.rules
    const ruleSetName = activeScenario.value.name || 'Unknown'

    if (rules.length === 0) return `// 场景 ${ruleSetName} 暂无规则配置`

    let code = `static Rule_t ${ruleSetName}_Rules[] = {\n`

    rules.forEach(rule => {
        const cond = store.conditions.find(c => c.id === rule.conditionId)
        const act = store.actions.find(a => a.id === rule.actionId)

        const cName = cond ? cond.name : 'NULL'
        const aName = act ? act.name : 'NULL'
        const comment = (cond && act) ? ` // ${cond.description} -> ${act.description}` : ''

        code += `    {${cName}, ${aName}},${comment}\n`
    })

    code += `};\n\n`
    code += `static RuleSet_t ${ruleSetName}RuleSet = {\n`
    code += `    .rules = ${ruleSetName}_Rules,\n`
    code += `    .size = sizeof(${ruleSetName}_Rules) / sizeof(Rule_t)\n`
    code += `};`

    return code
}

// --- 顶部工具栏桩函数 ---
const openConditionManager = () => {
    // ElMessage.info('触发打开条件字典配置弹窗 (TODO)')
    conditionManagerRef.value?.open()
}

const openActionManager = () => {
    // ElMessage.info('触发打开动作字典配置弹窗 (需挂载 ActionEditor 组件)')
    actionManagerRef.value?.open()
}

</script>

<style scoped>
.rule-engine-layout {
    display: flex;
    flex-direction: column;
    height: 100%;
    /* 整个页面的背景色建议和 InputPortView 外部环境统一，这里使用纯白或极浅灰 */
    background-color: #ffffff;
}

/* 模仿 InputPortView.vue 的工具栏样式 */
.toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    /* padding: 16px 20px; */
    /* 增加内边距，使其不贴边 */
    margin-bottom: 16px;
    /* 注：因为下方紧接着是 el-container，可以根据喜好决定要不要加 margin-bottom */
}

.title {
    margin: 0;
    font-size: 18px;
    color: #303133;
}

.actions {
    display: flex;
    gap: 10px;
}

.mr-2 {
    margin-right: 8px;
}

/* --- 下面原有的容器、侧边栏、表格样式保持不变 --- */
.main-container {
    flex: 1;
    overflow: hidden;
    border-top: 1px solid #ebeef5;
    /* 为下方容器加一个极细的顶部分隔线，代替原本工具栏的粗底边 */
}

.scenario-sidebar {
    background-color: #ffffff;
    border-right: 1px solid #e4e7ed;
    display: flex;
    flex-direction: column;
}

.sidebar-header {
    padding: 15px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #ebeef5;
    font-weight: bold;
    color: #606266;
    background-color: #fafafa;
}

.scenario-menu {
    flex: 1;
    overflow-y: auto;
    border-right: none;
}

.scenario-name {
    display: inline-block;
    width: 170px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.workspace {
    padding: 20px;
    overflow-y: auto;
}

.empty-workspace {
    display: flex;
    justify-content: center;
    align-items: center;
}

.scenario-info-card {
    background: #ffffff;
    padding: 15px 20px;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
    margin-bottom: 20px;
}

.scenario-form .el-form-item {
    margin-bottom: 0;
}

.rule-table-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
}

.rule-table-header h3 {
    margin: 0;
    color: #303133;
    font-size: 16px;
}

.rule-table {
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.code-preview-section {
    margin-top: 30px;
    background: #ffffff;
    border-radius: 8px;
    padding: 15px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.code-preview-section h4 {
    margin-top: 0;
    margin-bottom: 10px;
    color: #606266;
    display: flex;
    align-items: center;
    gap: 8px;
}

.code-preview-section pre {
    margin: 0;
    background-color: #282c34;
    color: #abb2bf;
    padding: 15px;
    border-radius: 6px;
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 14px;
    line-height: 1.5;
    overflow-x: auto;
}
</style>