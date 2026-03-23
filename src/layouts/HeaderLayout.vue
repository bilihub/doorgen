<template>
    <el-header class="header-container">
        <div class="header-left">
            <span class="project-label">当前工程：</span>
            <el-tag effect="light" type="primary" size="large">DoorControl_V1.json</el-tag>

            <span v-if="isModified" class="modify-dot">配置已修改 *</span>
        </div>

        <div class="header-right">
            <el-button type="default" @click="handleImport">
                <el-icon class="el-icon--left">
                    <FolderOpened />
                </el-icon> 导入 JSON
            </el-button>

            <el-button type="primary" plain @click="handleExportJson">
                <el-icon class="el-icon--left">
                    <Download />
                </el-icon> 导出 JSON
            </el-button>

            <el-button type="success" @click="handleGenerate" :loading="isGenerating">
                <el-icon class="el-icon--left" v-if="!isGenerating">
                    <VideoPlay />
                </el-icon>
                {{ isGenerating ? '生成中...' : '生成 C 代码' }}
            </el-button>
        </div>
    </el-header>
</template>

<script setup>
import { ref } from 'vue'
import { FolderOpened, VideoPlay, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useInputConfigStore } from '../store/inputConfigStore'
import { useRuleStore } from '../store/ruleConfigStore'
import { useContextConfigStore } from '../store/contextConfigStore'
import { useTimerConfigStore } from '../store/timerConfigStore'
import { useOutputConfigStore } from '../store/outputConfigStore'
import { invoke } from '@tauri-apps/api/core';
import { save, open } from '@tauri-apps/plugin-dialog';

// 模拟状态，后续可以从 Pinia store 中读取
const isModified = ref(false)
const isGenerating = ref(false)

const inputStore = useInputConfigStore()
const outputStore = useOutputConfigStore()
const ruleStore = useRuleStore()
const contextStore = useContextConfigStore()
const timerStore = useTimerConfigStore()

const handleImport = () => {
    // 1. 打开文件选择对话框
    open({
        title: '选择 JSON 配置文件',
        multiple: false, // 限制只能选择单文件
        filters: [{
            name: 'JSON 文件',
            extensions: ['json']
        }]
    })
        .then((selectedPath) => {
            // 2. 判断用户是否取消了选择
            if (!selectedPath) {
                ElMessage.info('已取消导入');
                // 返回一个特定的 Promise 拒绝状态，中断后续的 .then 执行
                return Promise.reject(new Error('USER_CANCELLED'));
            }

            // 3. 将选中的文件路径传给 Rust 后端，读取文件内容
            return invoke('import_json', { path: selectedPath });
        })
        .then((jsonString) => {
            // 4. 解析 Rust 返回的 JSON 字符串
            // 注意：如果 JSON 格式不合法，JSON.parse 会抛出错误，并直接跳到最后的 .catch
            const importedData = JSON.parse(jsonString);

            // 5. 将数据回填到各个 Pinia Store 中
            // 使用 $patch 可以高效地合并/更新状态
            if (importedData.inputConfig) inputStore.$patch(importedData.inputConfig);
            if (importedData.ruleConfig) ruleStore.$patch(importedData.ruleConfig);
            if (importedData.contextConfig) contextStore.$patch(importedData.contextConfig);
            if (importedData.timerConfig) timerStore.$patch(importedData.timerConfig);

            ElMessage.success('配置导入成功');
        })
        .catch((error) => {
            // 6. 统一的错误处理
            // 过滤掉用户手动取消产生的“错误”，不弹红框
            if (error.message === 'USER_CANCELLED') {
                return;
            }

            // 捕获 Rust 读取失败、JSON 解析失败等真正的错误
            console.error('导入流程发生错误:', error);
            ElMessage.error('导入失败: ' + (error.message || error || '数据格式异常'));
        });
}

const handleGenerate = async () => {
    isGenerating.value = true
    const data = JSON.stringify({
        path: "DoorControl_V1.json",
        data: { inputConfig: inputStore.$state, ruleConfig: ruleStore.$state, contextConfig: contextStore.$state }
    })
    invoke("generate_code", {
        data
    }).catch(e => {
        ElMessage.error('生成失败: ' + e.message || '未知错误')
    }).finally(() => {
        isGenerating.value = false
    })
}
const handleExportJson = async () => {
    const exportData = {
        inputConfig: inputStore.$state,
        outputConfig: outputStore.$state,
        ruleConfig: ruleStore.$state,
        contextConfig: contextStore.$state,
        timerConfig: timerStore.$state
    }
    try {
        const path = await save({
            title: '保存 JSON 配置文件',
            defaultPath: 'config.json', // 默认的文件名
            filters: [{
                name: 'JSON 文件',
                extensions: ['json'] // 限制只能保存为 .json 格式
            }]
        })
        if (!path) {
            ElMessage.info('已取消')
            return;
        }
        const jsonString = JSON.stringify(exportData, null, 2)
        await invoke('export_json', { jsonString, path })
    } catch (e) {
        ElMessage.error('导出失败: ' + e.message || '未知错误')
        return
    }
    ElMessage.success('导出成功')
}
</script>

<style scoped>
.header-container {
    background-color: #ffffff;
    border-bottom: 1px solid #dcdfe6;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 60px;
    padding: 0 24px;
}

.header-left {
    display: flex;
    align-items: center;
}

.project-label {
    font-size: 14px;
    color: #606266;
    margin-right: 8px;
}

.modify-dot {
    font-size: 12px;
    color: #f56c6c;
    margin-left: 12px;
}

.header-right {
    display: flex;
    gap: 12px;
}
</style>