<template>
  <div class="fsm-graph-layout">
    <div class="toolbar">
      <h2 class="title">图形化状态机设计 (Stateflow)</h2>
      <div class="actions">
        <el-button type="primary" plain @click="openConditionManager">
          <el-icon><Filter /></el-icon> 条件字典 (Conditions)
        </el-button>
        <el-button type="warning" plain @click="openActionManager">
          <el-icon><VideoPlay /></el-icon> 动作字典 (Actions)
        </el-button>
        <el-button type="success" plain @click="showCodePreview = true">
          <el-icon><Document /></el-icon> 预览 C 代码
        </el-button>
      </div>
    </div>

    <el-container class="main-container">
      <el-aside width="260px" class="fsm-sidebar">
        <div class="sidebar-header">
          <span>状态机实例 (Instances)</span>
          <el-button type="primary" size="small" circle @click="handleCreateFsm">
            <el-icon><Plus /></el-icon>
          </el-button>
        </div>
        <el-menu :default-active="activeFsmId" @select="handleSelectFsm" class="fsm-menu">
          <el-menu-item v-for="f in store.fsms" :key="f.id" :index="f.id">
            <el-icon><Cpu /></el-icon>
            <template #title>
              <div class="fsm-menu-item-text">
                <span class="fsm-name">{{ f.name }}</span>
                <span class="fsm-desc" :title="f.description">{{ f.description || '无描述' }}</span>
              </div>
            </template>
          </el-menu-item>
        </el-menu>
      </el-aside>

      <el-main v-if="activeFsm" class="workspace">
        <div class="fsm-info-bar">
          <el-form :inline="true" :model="activeFsm" class="fsm-form">
            <el-form-item label="状态机名称">
              <el-input v-model="activeFsm.name" placeholder="标识符，如 fsm_safe" style="width: 180px" />
            </el-form-item>
            <el-form-item label="描述">
              <el-input v-model="activeFsm.description" placeholder="功能描述" style="width: 250px" />
            </el-form-item>
            <el-form-item>
              <el-popconfirm title="确定删除当前状态机吗？此操作不可逆。" @confirm="handleDeleteFsm">
                <template #reference>
                  <el-button type="danger" plain>
                    <el-icon><Delete /></el-icon> 删除该实例
                  </el-button>
                </template>
              </el-popconfirm>
            </el-form-item>
          </el-form>
          
          <el-button type="primary" @click="addStateNode">
            <el-icon><Plus /></el-icon> 画布中添加状态
          </el-button>
        </div>

        <div class="editor-container">
          <div class="canvas-area">
            <VueFlow
              v-model:nodes="activeFsm.nodes"
              v-model:edges="activeFsm.edges"
              @connect="onConnect"
              @pane-click="onPaneClick"
              @node-click="onNodeClick"
              @edge-click="onEdgeClick"
              :default-viewport="{ zoom: 1 }"
              :min-zoom="0.2"
              :max-zoom="4"
              class="vue-flow-wrapper"
            >
              <Background pattern-color="#ccc" :gap="20" />
              <Controls />

              <template #node-customState="props">
                <div class="custom-state-node" :class="{ 'is-selected': props.selected, 'is-root': props.data.isRoot }">
                  <Handle type="target" :position="Position.Top" class="vue-flow__handle" />
                  
                  <div class="node-header">
                    <el-icon v-if="props.data.isRoot" class="root-icon"><Star /></el-icon>
                    {{ props.data.name || 'UNNAMED_STATE' }}
                  </div>
                  <div class="node-body">
                    <div class="action-item" v-if="props.data.entry && props.data.entry !== 'NULL'">
                      <span class="badge entry">En</span> {{ props.data.entry }}
                    </div>
                    <div class="action-item" v-if="props.data.tick && props.data.tick !== 'NULL'">
                      <span class="badge tick">Du</span> {{ props.data.tick }}
                    </div>
                    <div class="action-item" v-if="props.data.exit && props.data.exit !== 'NULL'">
                      <span class="badge exit">Ex</span> {{ props.data.exit }}
                    </div>
                  </div>
                  
                  <Handle type="source" :position="Position.Bottom" class="vue-flow__handle" />
                </div>
              </template>
            </VueFlow>
          </div>

          <div class="properties-panel">
            <div v-if="selectedElement">
              <div class="panel-header">
                <h3>{{ selectedElementType === 'node' ? '状态属性 (State)' : '转移规则 (Transition)' }}</h3>
              </div>
              
              <el-form v-if="selectedElementType === 'node'" label-position="top" class="prop-form">
                <el-form-item label="状态名称 (State Name)">
                  <el-input v-model="selectedElement.data.name" placeholder="枚举名称" />
                </el-form-item>
                <el-form-item>
                  <el-checkbox v-model="selectedElement.data.isRoot">标记为起始状态 (Root/Init)</el-checkbox>
                </el-form-item>
                
                <el-divider border-style="dashed" />
                
                <el-form-item label="进入动作 (Entry Action)">
                  <el-select v-model="selectedElement.data.entry" filterable allow-create default-first-option style="width: 100%;">
                    <el-option label="NULL (无动作)" value="NULL" />
                    <el-option v-for="act in ruleStore.actions" :key="act.id" :label="`${act.name} - ${act.description}`" :value="act.name" />
                  </el-select>
                </el-form-item>
                
                <el-form-item label="驻留动作 (Tick/During Action)">
                  <el-select v-model="selectedElement.data.tick" filterable allow-create default-first-option style="width: 100%;">
                    <el-option label="NULL (无动作)" value="NULL" />
                    <el-option v-for="act in ruleStore.actions" :key="act.id" :label="`${act.name} - ${act.description}`" :value="act.name" />
                  </el-select>
                </el-form-item>
                
                <el-form-item label="退出动作 (Exit Action)">
                  <el-select v-model="selectedElement.data.exit" filterable allow-create default-first-option style="width: 100%;">
                    <el-option label="NULL (无动作)" value="NULL" />
                    <el-option v-for="act in ruleStore.actions" :key="act.id" :label="`${act.name} - ${act.description}`" :value="act.name" />
                  </el-select>
                </el-form-item>
                
                <el-button type="danger" plain style="width: 100%; margin-top: 10px;" @click="deleteSelectedNode">
                  <el-icon><Delete /></el-icon> 移除该状态
                </el-button>
              </el-form>

              <el-form v-if="selectedElementType === 'edge'" label-position="top" class="prop-form">
                <el-form-item label="触发条件 (Condition)">
                  <el-select v-model="selectedElement.data.condition" @change="updateEdgeLabel" filterable allow-create default-first-option style="width: 100%;">
                    <el-option label="CondAlways (无条件转移)" value="CondAlways" />
                    <el-option v-for="cond in ruleStore.conditions" :key="cond.id" :label="`${cond.name} - ${cond.description}`" :value="cond.name" />
                  </el-select>
                </el-form-item>
                
                <el-form-item label="转移伴随动作 (Action)">
                  <el-select v-model="selectedElement.data.action" filterable allow-create default-first-option style="width: 100%;">
                    <el-option label="NULL (无动作)" value="NULL" />
                    <el-option v-for="act in ruleStore.actions" :key="act.id" :label="`${act.name} - ${act.description}`" :value="act.name" />
                  </el-select>
                </el-form-item>
                
                <el-button type="danger" plain style="width: 100%; margin-top: 10px;" @click="deleteSelectedEdge">
                  <el-icon><Delete /></el-icon> 移除该连线
                </el-button>
              </el-form>
            </div>
            
            <div class="empty-panel" v-else>
              <el-empty description="点击画布中的 节点 或 连线 配置属性" :image-size="80" />
            </div>
          </div>
        </div>
      </el-main>
      
      <el-main v-else class="empty-workspace">
        <el-empty description="请在左侧选择或创建一个状态机实例" />
      </el-main>
    </el-container>

    <!-- <el-drawer v-model="showCodePreview" title="C 代码生成结果" size="40%">
      <pre class="code-preview"><code>{{ store.generateCCode() }}</code></pre>
    </el-drawer> -->

    <ConditionManager ref="conditionManagerRef" />
    <ActionManager ref="actionManagerRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Plus, Delete, Cpu, Star, Document, Filter, VideoPlay } from '@element-plus/icons-vue'
import { VueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { Handle, Position } from '@vue-flow/core'

import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'

// 引入状态机 Store 和 规则 Store
import { useFsmGraphStore } from '../store/fsmGraphStore'
import type { FsmInstance } from '../store/fsmGraphStore'
import { useRuleStore } from '../store/ruleConfigStore'

// 引入字典管理组件
import ConditionManager from '../components/ConditionManager.vue'
import ActionManager from '../components/ActionManager.vue'

const store = useFsmGraphStore()
const ruleStore = useRuleStore() // 获取条件和动作字典

const showCodePreview = ref(false)

// 字典组件 Ref 控制
const conditionManagerRef = ref<InstanceType<typeof ConditionManager> | null>(null)
const actionManagerRef = ref<InstanceType<typeof ActionManager> | null>(null)

const openConditionManager = () => conditionManagerRef.value?.open()
const openActionManager = () => actionManagerRef.value?.open()

// 当前激活的 FSM
const activeFsmId = ref<string>(store.fsms[0]?.id || '')
const activeFsm = computed<FsmInstance | undefined>(() => store.fsms.find(f => f.id === activeFsmId.value))

// 选中的画布元素 (节点或线)
const selectedElement = ref<any>(null)
const selectedElementType = ref<'node' | 'edge' | null>(null)

// --- 左侧列表操作 ---
const handleCreateFsm = () => {
  const newId = store.addFsm()
  activeFsmId.value = newId
  onPaneClick() // 切换FSM时清空选中状态
}

const handleSelectFsm = (index: string) => {
  activeFsmId.value = index
  onPaneClick()
}

const handleDeleteFsm = () => {
  if (activeFsmId.value) {
    store.deleteFsm(activeFsmId.value)
    activeFsmId.value = store.fsms.length > 0 ? store.fsms[0].id : ''
    onPaneClick()
  }
}

// --- 画布交互逻辑 ---
const onConnect = (params: any) => {
  if (!activeFsm.value) return
  activeFsm.value.edges.push({
    id: `edge_${Date.now()}`,
    source: params.source,
    target: params.target,
    label: 'CondAlways', // 线上默认文字
    data: { condition: 'CondAlways', action: 'NULL' },
    animated: true,
    style: { stroke: '#409eff', strokeWidth: 2 }
  })
}

const onNodeClick = (event: any) => {
  selectedElementType.value = 'node'
  selectedElement.value = event.node
}

const onEdgeClick = (event: any) => {
  selectedElementType.value = 'edge'
  selectedElement.value = event.edge
}

const onPaneClick = () => {
  selectedElement.value = null
  selectedElementType.value = null
}

const updateEdgeLabel = (val: string) => {
  if (selectedElement.value && selectedElementType.value === 'edge') {
    selectedElement.value.label = val || 'CondAlways' // 同步选择框内容到连线上
  }
}

// --- 节点与连线增删 ---
const addStateNode = () => {
  if (!activeFsm.value) return
  const offsetX = Math.floor(Math.random() * 50)
  const offsetY = Math.floor(Math.random() * 50)
  activeFsm.value.nodes.push({
    id: `node_${Date.now()}`,
    type: 'customState',
    position: { x: 250 + offsetX, y: 150 + offsetY },
    data: { name: 'NEW_STATE', entry: 'NULL', tick: 'NULL', exit: 'NULL', isRoot: false }
  })
}

const deleteSelectedNode = () => {
  if (!selectedElement.value || !activeFsm.value) return
  const targetId = selectedElement.value.id
  activeFsm.value.nodes = activeFsm.value.nodes.filter(n => n.id !== targetId)
  activeFsm.value.edges = activeFsm.value.edges.filter(e => e.source !== targetId && e.target !== targetId)
  onPaneClick()
}

const deleteSelectedEdge = () => {
  if (!selectedElement.value || !activeFsm.value) return
  activeFsm.value.edges = activeFsm.value.edges.filter(e => e.id !== selectedElement.value.id)
  onPaneClick()
}
</script>

<style scoped>
/* 样式保留之前的所有 CSS 设置即可，与上一版无缝衔接 */
.fsm-graph-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #ffffff;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.title { margin: 0; font-size: 18px; color: #303133; }
.actions { display: flex; gap: 10px; }

.main-container {
  flex: 1;
  overflow: hidden;
  border-top: 1px solid #ebeef5;
}

.fsm-sidebar {
  background-color: #f9fafb;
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
}

.fsm-menu {
  flex: 1;
  overflow-y: auto;
  border-right: none;
  background-color: transparent;
}

.fsm-menu-item-text {
  display: flex; 
  flex-direction: column; 
  line-height: 1.2; 
  justify-content: center;
  width: 170px;
}
.fsm-name { font-weight: bold; font-size: 14px; }
.fsm-desc { 
  font-size: 12px; 
  color: #909399; 
  overflow: hidden; 
  text-overflow: ellipsis; 
  white-space: nowrap; 
}

.workspace {
  padding: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.empty-workspace {
  display: flex;
  justify-content: center;
  align-items: center;
}

.fsm-info-bar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px dashed #dcdfe6;
}

.fsm-form .el-form-item { margin-bottom: 0 !important; margin-right: 20px; }

.editor-container {
  flex: 1;
  display: flex;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  overflow: hidden;
}

.canvas-area {
  flex: 1;
  height: 100%;
  background-color: #fcfcfc;
  position: relative;
}

.vue-flow-wrapper {
  width: 100%;
  height: 100%;
}

.properties-panel {
  width: 340px; /* 稍微加宽一点以适应下拉框 */
  background-color: #f9fafb;
  border-left: 1px solid #dcdfe6;
  padding: 20px;
  overflow-y: auto;
}

.empty-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.panel-header h3 {
  margin: 0 0 20px 0;
  color: #303133;
  font-size: 16px;
  border-bottom: 2px solid #409eff;
  padding-bottom: 8px;
  display: inline-block;
}

.custom-state-node {
  background: white;
  border: 2px solid #79bbff;
  border-radius: 8px;
  min-width: 140px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.05);
  transition: all 0.2s;
  cursor: pointer;
}

.custom-state-node.is-selected {
  border-color: #409eff;
  box-shadow: 0 0 0 4px rgba(64, 158, 255, 0.2);
}

.custom-state-node.is-root {
  border-color: #e6a23c;
}

.node-header {
  background-color: #ecf5ff;
  padding: 8px 12px;
  border-bottom: 1px solid #d9ecff;
  border-radius: 6px 6px 0 0;
  font-weight: bold;
  font-size: 13px;
  color: #409eff;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.custom-state-node.is-root .node-header {
  background-color: #fdf6ec;
  border-bottom-color: #faecd8;
  color: #e6a23c;
}

.node-body {
  padding: 8px;
  font-size: 12px;
  color: #606266;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-height: 20px;
}

.action-item {
  display: flex; 
  align-items: center; 
  gap: 6px; 
  background-color: #f4f4f5;
  padding: 2px 6px;
  border-radius: 4px;
}

.badge {
  font-size: 10px; 
  padding: 1px 4px; 
  border-radius: 4px; 
  color: white; 
  font-weight: bold;
}
.badge.entry { background-color: #67c23a; }
.badge.tick { background-color: #909399; }
.badge.exit { background-color: #f56c6c; }

.vue-flow__handle {
  width: 10px;
  height: 10px;
  background-color: #fff;
  border: 2px solid #409eff;
}

.code-preview {
  margin: 0;
  background-color: #282c34;
  color: #abb2bf;
  padding: 15px;
  border-radius: 6px;
  font-family: 'Consolas', monospace;
  font-size: 14px;
  height: 100%;
  overflow: auto;
}
</style>