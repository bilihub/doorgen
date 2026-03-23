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

          <div class="template-section-header">
            <h3>执行逻辑 (模板组合)</h3>
            <el-button type="success" plain size="small" @click="addTemplate">
              <el-icon class="mr-1"><Plus /></el-icon> 添加模板内容
            </el-button>
          </div>
          
          <el-divider style="margin: 10px 0;" />

          <div v-if="!currentAction.templates || currentAction.templates.length === 0" class="empty-templates">
            暂无执行逻辑，请添加模板内容
          </div>

          <el-card 
            v-for="(tplInst, tplIndex) in currentAction.templates" 
            :key="tplIndex" 
            class="template-card" 
            shadow="hover"
          >
            <template #header>
              <div class="template-card-header">
                <span class="template-index">执行步骤 {{ tplIndex + 1 }}</span>
                <el-button type="danger" :icon="Delete" circle size="small" @click="removeTemplate(tplIndex)" title="移除此模板" />
              </div>
            </template>

            <el-form-item label="代码模板类型">
              <el-select 
                v-model="tplInst.templateId" 
                @change="(val) => handleTemplateChange(tplInst, val)" 
                style="width: 100%"
              >
                <el-option v-for="tpl in store.templates" :key="tpl.typeId" :label="tpl.name" :value="tpl.typeId" />
              </el-select>
            </el-form-item>

            <template v-if="getTemplateDef(tplInst.templateId)">
              <el-form-item 
                v-for="param in getTemplateDef(tplInst.templateId)!.params" 
                :key="param.key" 
                :label="param.label"
              >
                <el-input v-if="param.type === 'string'" v-model="tplInst.params[param.key]" />
                
                <el-select v-else-if="param.type === 'timerSelect'" v-model="tplInst.params[param.key]" filterable
                  placeholder="请选择定时器变量" style="width: 100%">
                  <el-option v-for="t in timerStore.availableTimers" :key="t.value" :label="t.label" :value="t.value" />
                </el-select>
                
                <el-input-number v-else-if="param.type === 'number'" v-model="tplInst.params[param.key]"
                  style="width: 100%" />
                
                <el-input v-else-if="param.type === 'textarea'" type="textarea" :rows="4"
                  v-model="tplInst.params[param.key]" class="code-font" />

                <div v-else-if="param.type === 'nodeArray'" class="node-array-box">
                  <div v-for="(node, idx) in tplInst.params[param.key]" :key="idx"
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
                      @click="removeArrayItem(tplInst, param.key, Number(idx))" />
                  </div>
                  <el-link size="small" type="primary" style="width: 100%; margin-top: 5px;" @click="addNode(tplInst, param.key)">
                    + 添加节点
                  </el-link>
                </div>
                
                <div v-else-if="param.type === 'flagArray'" class="node-array-box">
                  <div v-for="(flag, idx) in tplInst.params[param.key]" :key="idx"
                    class="node-item flex items-center gap-2">
                    <el-select v-model="flag.target" filterable allow-create default-first-option placeholder="选择或输入标志位"
                      size="small" style="flex: 2">
                      <el-option v-for="item in contextStore.availableFlags" :key="item.value" :label="item.label"
                        :value="item.value" />
                    </el-select>
                    <el-input-number v-model="flag.value" size="small" controls-position="right" placeholder="设定值"
                      style="flex: 1" />
                    <el-button type="danger" :icon="Delete" circle size="small"
                      @click="removeArrayItem(tplInst, param.key, Number(idx))" />
                  </div>
                  <el-link size="small" type="primary" style="width: 100%; margin-top: 5px;"
                    @click="addFlagItem(tplInst, param.key)">
                    + 添加标志位
                  </el-link>
                </div>

              </el-form-item>
            </template>
          </el-card>

          <div class="preview-box">
            <div class="preview-title">C代码预览 (组合结果):</div>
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

// 辅助方法：根据 ID 获取模板定义
const getTemplateDef = (templateId: string) => getTemplateById(templateId)

const open = () => {
  if (store.actions.length > 0) {
    activeActionId.value = store.actions[0].id
  }
  visible.value = true
}

const handleSelect = (index: string) => {
  activeActionId.value = index
}

// 1. 新增 Action 时，默认给一个空模板列表，或者赋一个默认模板
const addAction = () => {
  const newId = `a_${Date.now()}`
  store.actions.push({
    id: newId,
    name: 'New_Action',
    description: '',
    templates: [] // 初始化为空的模板列表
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

// 2. 为当前 Action 添加一个新的模板内容块
const addTemplate = () => {
  if (!currentAction.value) return
  if (!currentAction.value.templates) {
    currentAction.value.templates = []
  }
  
  const defaultTpl = store.templates[0]
  const initParams: Record<string, any> = {}
  defaultTpl.params.forEach(p => {
    initParams[p.key] = Array.isArray(p.defaultValue) ? [...p.defaultValue] : p.defaultValue
  })

  currentAction.value.templates.push({
    templateId: defaultTpl.typeId,
    params: initParams
  })
}

// 3. 移除指定索引的模板内容块
const removeTemplate = (index: number) => {
  if (!currentAction.value || !currentAction.value.templates) return
  currentAction.value.templates.splice(index, 1)
}

// 4. 切换某个模板块的具体模板类型时，重置其参数
const handleTemplateChange = (tplInst: any, newTplId: string) => {
  const tpl = getTemplateById(newTplId)
  const newParams: Record<string, any> = {}
  if (tpl) {
    tpl.params.forEach(p => {
      newParams[p.key] = Array.isArray(p.defaultValue) ? [...p.defaultValue] : p.defaultValue
    })
  }
  tplInst.params = newParams
}

// 5. 数组操作方法现在需要接收具体的模板实例 tplInst
const addNode = (tplInst: any, paramKey: string) => {
  if (!tplInst.params[paramKey]) tplInst.params[paramKey] = []
  tplInst.params[paramKey].push({ target: '', phaseA: 1, phaseB: 0 })
}

const addFlagItem = (tplInst: any, paramKey: string) => {
  if (!tplInst.params[paramKey]) tplInst.params[paramKey] = []
  tplInst.params[paramKey].push({ target: '', value: 1 })
}

const removeArrayItem = (tplInst: any, paramKey: string, idx: number) => {
  tplInst.params[paramKey].splice(idx, 1)
}

// 6. 预览代码计算：遍历合并所有模板生成的 C 代码
const previewCode = computed(() => {
  if (!currentAction.value || !currentAction.value.templates || currentAction.value.templates.length === 0) {
    return '// 暂无动作执行代码'
  }
  
  return currentAction.value.templates.map((tplInst, index) => {
    const tplDef = getTemplateById(tplInst.templateId)
    if (!tplDef) return `// 步骤 ${index + 1}: 未知模板类型`
    
    const code = tplDef.generateCode(tplInst.params)
    return `// --- 步骤 ${index + 1}: ${tplDef.name} ---\n${code}`
  }).join('\n\n')
})

defineExpose({ open })
</script>

<style scoped>
.action-container {
  height: 600px;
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

.template-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 20px;
}

.template-section-header h3 {
  margin: 0;
  font-size: 15px;
  color: #606266;
}

.empty-templates {
  text-align: center;
  padding: 20px;
  color: #909399;
  font-size: 13px;
  background: #f5f7fa;
  border-radius: 4px;
  border: 1px dashed #dcdfe6;
  margin-bottom: 20px;
}

.template-card {
  margin-bottom: 15px;
}

.template-card :deep(.el-card__header) {
  padding: 10px 15px;
  background-color: #f8f9fa;
}

.template-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.template-index {
  font-weight: bold;
  font-size: 13px;
  color: #409eff;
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