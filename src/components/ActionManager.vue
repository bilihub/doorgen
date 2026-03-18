<template>
  <el-dialog title="动作字典管理 (Actions)" v-model="visible" width="900px" append-to-body destroy-on-close>
    <el-container class="action-container">
      <el-aside width="240px" class="action-sidebar">
        <div class="sidebar-tool">
          <el-button type="primary" style="width: 100%" @click="addAction">
            <el-icon class="mr-1">
              <Plus />
            </el-icon> 新增执行动作
          </el-button>
        </div>
        <el-menu :default-active="activeActionId" @select="handleSelect" class="action-menu">
          <el-menu-item v-for="act in store.actions" :key="act.id" :index="act.id">
            <span class="text-truncate">{{ act.name || '未命名动作' }}</span>
          </el-menu-item>
        </el-menu>
      </el-aside>

      <el-main class="action-main" v-if="currentAction">
        <el-form label-width="110px" class="action-form">
          <div class="form-header">
            <h3>基础信息</h3>
            <el-button type="danger" plain size="small" @click="removeCurrentAction">
              <el-icon>
                <Delete />
              </el-icon> 删除该动作
            </el-button>
          </div>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="动作名称">
                <el-input v-model="currentAction.name" placeholder="如: BuzzerFastFlash" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="中文描述">
                <el-input v-model="currentAction.description" placeholder="用途说明" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="代码模板类型">
            <el-select v-model="currentAction.templateId" @change="handleTemplateChange" style="width: 100%">
              <el-option v-for="tpl in store.templates" :key="tpl.typeId" :label="tpl.name" :value="tpl.typeId" />
            </el-select>
          </el-form-item>

          <el-divider content-position="left">模板参数配置</el-divider>

          <template v-if="currentTemplate">
            <el-form-item v-for="param in currentTemplate.params" :key="param.key" :label="param.label">

              <el-input v-if="param.type === 'string'" v-model="currentAction.params[param.key]" />
              <el-select v-else-if="param.type === 'timerSelect'" v-model="currentAction.params[param.key]" filterable
                placeholder="请选择定时器变量" style="width: 100%">
                <el-option v-for="t in timerStore.availableTimers" :key="t.value" :label="t.label" :value="t.value" />
              </el-select>
              <el-input-number v-else-if="param.type === 'number'" v-model="currentAction.params[param.key]"
                style="width: 100%" />
              <el-input v-else-if="param.type === 'textarea'" type="textarea" :rows="4"
                v-model="currentAction.params[param.key]" class="code-font" />

              <div v-else-if="param.type === 'nodeArray'" class="node-array-box">
                <div v-for="(node, idx) in currentAction.params[param.key]" :key="idx"
                  class="node-item flex items-center gap-2">
                  <el-select v-model="node.target" filterable allow-create default-first-option placeholder="选择或输入目标变量"
                    size="small" style="flex: 2">
                    <el-option v-for="flag in contextStore.availableFlags" :key="flag.value" :label="flag.label"
                      :value="flag.value" />
                  </el-select>
                  <el-input-number v-model="node.phaseA" size="small" controls-position="right" placeholder="A值"
                    style="flex: 1" />
                  <el-input-number v-model="node.phaseB" size="small" controls-position="right" placeholder="B值"
                    style="flex: 1" />
                  <el-button type="danger" :icon="Delete" circle size="small"
                    @click="removeArrayItem(param.key, Number(idx))" />
                </div>
                <el-link size="small" type="primary" style="width: 100%; margin-top: 5px;" @click="addNode(param.key)">
                  + 添加节点
                </el-link>
              </div>
              <div v-else-if="param.type === 'flagArray'" class="node-array-box">
                <div v-for="(flag, idx) in currentAction.params[param.key]" :key="idx"
                  class="node-item flex items-center gap-2">
                  <el-select v-model="flag.target" filterable allow-create default-first-option placeholder="选择或输入标志位"
                    size="small" style="flex: 2">
                    <el-option v-for="item in contextStore.availableFlags" :key="item.value" :label="item.label"
                      :value="item.value" />
                  </el-select>
                  <el-input-number v-model="flag.value" size="small" controls-position="right" placeholder="设定值"
                    style="flex: 1" />
                  <el-button type="danger" :icon="Delete" circle size="small"
                    @click="removeArrayItem(param.key, Number(idx))" />
                </div>
                <el-link size="small" type="primary" style="width: 100%; margin-top: 5px;"
                  @click="addFlagItem(param.key)">
                  + 添加标志位
                </el-link>
              </div>

            </el-form-item>
          </template>

          <div class="preview-box">
            <div class="preview-title">C代码预览:</div>
            <pre><code>{{ previewCode }}</code></pre>
          </div>
        </el-form>
      </el-main>
    </el-container>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRuleStore } from '../store/ruleConfigStore'
import { Plus, Delete } from '@element-plus/icons-vue'
import { getTemplateById } from '../utils/actionTemplates'
import { useContextConfigStore } from '../store/contextConfigStore'
import { useTimerConfigStore } from '../store/timerConfigStore'

const contextStore = useContextConfigStore()
const timerStore = useTimerConfigStore()
const store = useRuleStore()
const visible = ref(false)
const activeActionId = ref<string>('')

const currentAction = computed(() => store.actions.find(a => a.id === activeActionId.value))
const currentTemplate = computed(() => currentAction.value ? getTemplateById(currentAction.value.templateId) : null)

const open = () => {
  if (store.actions.length > 0) {
    activeActionId.value = store.actions[0].id
  }
  visible.value = true
}

const handleSelect = (index: string) => {
  activeActionId.value = index
}

const addAction = () => {
  const newId = `a_${Date.now()}`
  const defaultTpl = store.templates[0]

  // 初始化默认参数
  const initParams: Record<string, any> = {}
  defaultTpl.params.forEach(p => {
    initParams[p.key] = Array.isArray(p.defaultValue) ? [...p.defaultValue] : p.defaultValue
  })

  store.actions.push({
    id: newId,
    name: 'New_Action',
    description: '',
    templateId: defaultTpl.typeId,
    params: initParams
  })
  activeActionId.value = newId
}

const removeCurrentAction = () => {
  const idx = store.actions.findIndex(a => a.id === activeActionId.value)
  if (idx !== -1) {
    store.actions.splice(idx, 1)
    activeActionId.value = store.actions.length > 0 ? store.actions[0].id : ''
  }
}

// 切换模板时重置参数
const handleTemplateChange = (newTplId: string) => {
  if (!currentAction.value) return
  const tpl = getTemplateById(newTplId)
  const newParams: Record<string, any> = {}
  if (tpl) {
    tpl.params.forEach(p => {
      newParams[p.key] = Array.isArray(p.defaultValue) ? [...p.defaultValue] : p.defaultValue
    })
  }
  currentAction.value.params = newParams
}

const addNode = (paramKey: string) => {
  if (currentAction.value) {
    if (!currentAction.value.params[paramKey]) currentAction.value.params[paramKey] = []
    currentAction.value.params[paramKey].push({ target: '', phaseA: 1, phaseB: 0 })
  }
}

// 新增：标志位数组操作 (SetFlags)
const addFlagItem = (paramKey: string) => {
  if (currentAction.value) {
    if (!currentAction.value.params[paramKey]) currentAction.value.params[paramKey] = []
    // 标志位只需要 target 和 value
    currentAction.value.params[paramKey].push({ target: '', value: 1 })
  }
}

// 通用：删除数组项 (将原来的 removeNode 改名为 removeArrayItem，供两种数组共用)
const removeArrayItem = (paramKey: string, idx: number) => {
  if (currentAction.value) {
    currentAction.value.params[paramKey].splice(idx, 1)
  }
}

// 预览代码计算
const previewCode = computed(() => {
  if (!currentAction.value || !currentTemplate.value) return ''
  return currentTemplate.value.generateCode(currentAction.value.params)
})

defineExpose({ open })
</script>

<style scoped>
.action-container {
  height: 500px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
}

.action-sidebar {
  border-right: 1px solid #dcdfe6;
  background: #f9fafb;
  display: flex;
  flex-direction: column;
}

.sidebar-tool {
  padding: 10px;
  border-bottom: 1px solid #dcdfe6;
}

.action-menu {
  flex: 1;
  overflow-y: auto;
  border-right: none;
  background: transparent;
}

.action-main {
  padding: 20px;
  overflow-y: auto;
  background: #ffffff;
}

.form-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.form-header h3 {
  margin: 0;
  color: #303133;
}

.node-array-box {
  background: #f8f9fa;
  padding: 10px;
  border-radius: 4px;
  border: 1px solid #ebeef5;
  width: 100%;
}

.node-item {
  margin-bottom: 8px;
}

.preview-box {
  margin-top: 20px;
  background-color: #282c34;
  color: #abb2bf;
  padding: 12px;
  border-radius: 4px;
}

.preview-title {
  font-size: 12px;
  color: #61afef;
  margin-bottom: 8px;
}

.code-font {
  font-family: Consolas, monospace;
}

.text-truncate {
  display: inline-block;
  width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flex {
  display: flex;
}

.items-center {
  align-items: center;
}

.gap-2 {
  gap: 8px;
}

.mr-1 {
  margin-right: 4px;
}
</style>