<template>
    <div class="context-config-layout">
        <div class="toolbar">
            <h2 class="title">
                上下文定义配置 (Context Structs)
            </h2>
        </div>

        <el-container class="main-container">
            <el-aside width="260px" class="struct-sidebar">
                <div class="sidebar-header">
                    <span>结构体对象</span>
                    <el-button type="primary" size="small" circle @click="store.addStruct">
                        <el-icon>
                            <Plus />
                        </el-icon>
                    </el-button>
                </div>
                <el-menu :default-active="activeStructId" @select="handleSelectStruct" class="struct-menu">
                    <el-menu-item v-for="st in store.structs" :key="st.id" :index="st.id">
                        <el-icon>
                            <Box />
                        </el-icon>
                        <template #title>
                            <div
                                style="display: flex; flex-direction: column; line-height: 1.2; justify-content: center;">
                                <span style="font-weight: bold; font-size: 14px;">{{ st.varName }}</span>
                                <span style="font-size: 12px; color: #909399;">{{ st.typeName }}</span>
                            </div>
                        </template>
                    </el-menu-item>
                </el-menu>
            </el-aside>

            <el-main v-if="activeStruct" class="workspace">
                <el-card shadow="never" class="struct-info-card mb-4 bg-gray-50 border-gray-200"
                    :body-style="{ padding: '16px 20px', overflow: 'hidden' }">
                    <template #header>
                        <div class="card-header flex items-center font-bold text-gray-700">
                            <span style="flex: 1;">基础信息设置</span>
                            <el-popconfirm title="确定要删除这个结构体吗？" @confirm="deleteCurrentStruct">
                                <template #reference>
                                    <el-button type="danger" plain size="small">
                                        <el-icon>
                                            <Delete />
                                        </el-icon> 删除结构体
                                    </el-button>
                                </template>
                            </el-popconfirm>
                        </div>
                    </template>

                    <el-form :model="activeStruct" class="struct-form">
                        <el-form-item label="对象名称 (var)">
                            <el-input v-model="activeStruct.varName" placeholder="如: drl" style="width: 120px" />
                        </el-form-item>
                        <el-form-item label="结构体类型 (Type)">
                            <el-input v-model="activeStruct.typeName" placeholder="如: DOORLGEN" style="width: 180px" />
                        </el-form-item>
                        <el-form-item label="描述">
                            <el-input v-model="activeStruct.description" placeholder="用途说明" style="width: 250px" />
                        </el-form-item>
                    </el-form>
                </el-card>

                <div class="member-table-header">
                    <h3>成员变量映射 (Members)</h3>
                    <el-button type="primary" @click="addMember">
                        <el-icon>
                            <Plus />
                        </el-icon> 添加变量
                    </el-button>
                </div>

                <el-table :data="activeStruct.members" border stripe height="calc(100vh - 280px)" class="member-table">
                    <el-table-column label="变量名 (Name)" width="220" fixed>
                        <template #default="{ row }">
                            <el-input v-model="row.name" placeholder="例如: uFIsolated" />
                        </template>
                    </el-table-column>

                    <el-table-column label="数据类型 (Type)" width="180">
                        <template #default="{ row }">
                            <el-select v-model="row.type" filterable allow-create default-first-option
                                style="width: 100%;">
                                <el-option label="unsigned int" value="unsigned int" />
                                <el-option label="int" value="int" />
                                <el-option label="long" value="long" />
                                <el-option label="unsigned long" value="unsigned long" />
                                <el-option label="unsigned char" value="unsigned char" />
                                <el-option label="unsigned char*" value="unsigned char" />
                            </el-select>
                        </template>
                    </el-table-column>

                    <el-table-column label="默认值 (Default)" width="140" align="center">
                        <template #default="{ row }">
                            <el-input v-model="row.defaultValue" placeholder="如: 0 或 -1" />
                        </template>
                    </el-table-column>

                    <el-table-column label="用途/注释 (Description)" min-width="250">
                        <template #default="{ row }">
                            <el-input v-model="row.description" placeholder="中文注释说明" />
                        </template>
                    </el-table-column>

                    <el-table-column label="完整引用预览" width="220" align="center">
                        <template #default="{ row }">
                            <el-tag type="info" effect="plain" style="font-family: monospace;">
                                {{ activeStruct.varName }}->{{ row.name || '?' }}
                            </el-tag>
                        </template>
                    </el-table-column>

                    <el-table-column label="操作" width="80" align="center" fixed="right">
                        <template #default="{ $index }">
                            <el-button type="danger" link @click="removeMember($index)">删除</el-button>
                        </template>
                    </el-table-column>
                </el-table>
            </el-main>
        </el-container>
    </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useContextConfigStore } from '../store/contextConfigStore'
import { Plus, Delete, Box } from '@element-plus/icons-vue'


const store = useContextConfigStore()
const activeStructId = ref<string>(store.structs[0]?.id || '')

const activeStruct = computed(() => {
    return store.structs.find(s => s.id === activeStructId.value)
})

const handleSelectStruct = (index: string) => {
    activeStructId.value = index
}

const deleteCurrentStruct = () => {
    if (activeStructId.value) {
        store.deleteStruct(activeStructId.value)
        activeStructId.value = store.structs.length > 0 ? store.structs[0].id : ''
    }
}

const addMember = () => {
    if (activeStruct.value) {
        activeStruct.value.members.push({
            id: `m_${Date.now()}`,
            name: '',
            type: 'unsigned int',
            defaultValue: '0', // 【新增初始化】
            description: ''
        })
    }
}

const removeMember = (index: number) => {
    activeStruct.value?.members.splice(index, 1)
}

</script>

<style scoped>
.context-config-layout {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    background-color: #ffffff;
}

/* Toolbar 样式同步 InputPortView 风格 */
.toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-bottom: 1px solid #ebeef5;
}

.title {
    margin: 0;
    font-size: 18px;
    color: #303133;
    display: flex;
    align-items: center;
}

.actions {
    display: flex;
    gap: 10px;
}

.mr-2 {
    margin-right: 8px;
}

/* 容器布局 */
.main-container {
    flex: 1;
    overflow: hidden;
}

.struct-sidebar {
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

.struct-menu {
    flex: 1;
    overflow-y: auto;
    border-right: none;
    background-color: transparent;
}

.workspace {
    padding: 20px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    /* 防止溢出，交给 el-table 自己控制滚动条 */
}

.struct-info-card {
    margin-bottom: 16px;
    background-color: #f9fafb;
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.mb-4 { margin-bottom: 16px; }
.bg-gray-50 { background-color: #f9fafb; }
.border-gray-200 { border-color: #e5e7eb; }
.text-gray-700 { color: #374151; }
.font-bold { font-weight: 700; }
.flex { display: flex; }
.items-center { align-items: center; }

/* 防止卡片在弹性布局中被下方的表格挤压高度 */
.struct-info-card {
  flex-shrink: 0; 
}

/* --- 移植自 InputPortView 的 bus-form 样式 --- */
.struct-form {
  display: flex;
  flex-wrap: wrap; /* 空间不足时自动换行 */
  align-items: center;
  gap: 16px 24px;  /* 垂直间距 16px，水平间距 24px */
}

/* 强制重置 Element Plus 表单项的默认边距，防止撑破高度 */
.struct-form :deep(.el-form-item) {
  margin-bottom: 0 !important;
  margin-right: 0 !important;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.member-table-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
}

.member-table-header h3 {
    margin: 0;
    font-size: 16px;
    color: #303133;
}
</style>