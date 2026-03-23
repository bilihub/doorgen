<template>
    <el-aside width="240px" class="aside-container">
        <div class="logo-area">
            <span class="logo-text">C2000 Configurator</span>
        </div>

        <el-menu :default-active="activeMenu" class="el-menu-vertical" background-color="#1e293b" text-color="#cbd5e1"
            active-text-color="#409eff" router>
            <el-menu-item index="/gpioin">
                <el-icon>
                    <Connection />
                </el-icon>
                <span>输入口配置</span>
            </el-menu-item>

            <el-menu-item index="/gpioout">
                <el-icon>
                    <Connection />
                </el-icon>
                <span>输出口配置</span>
            </el-menu-item>

            <el-menu-item index="/logic">
                <el-icon>
                    <Guide />
                </el-icon>
                <span>状态转移</span>
            </el-menu-item>

            <el-menu-item index="/fsm">
                <el-icon>
                    <Filter />
                </el-icon>
                <span>状态机配置</span>
            </el-menu-item>

            <el-menu-item index="/timer">
                <el-icon>
                    <Guide />
                </el-icon>
                <span>定时器配置</span>
            </el-menu-item>

            <el-menu-item index="/context">
                <el-icon>
                    <Setting />
                </el-icon>
                <span>Context 配置</span>
            </el-menu-item>
        </el-menu>
    </el-aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Connection, Filter, Guide, Setting } from '@element-plus/icons-vue'

const route = useRoute()
// 根据当前路由路径高亮对应的菜单项
const activeMenu = computed(() => route.path)
</script>

<style scoped>
.aside-container {
    background-color: #1e293b;
    /* 沉稳的深蓝色背景 */
    display: flex;
    flex-direction: column;
}

.logo-area {
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #0f172a;
    border-bottom: 1px solid #334155;
}

.logo-text {
    color: #ffffff;
    font-size: 18px;
    font-weight: bold;
    letter-spacing: 1px;
}

.el-menu-vertical {
    flex: 1;
    border-right: none;
    /* 去除 Element 默认的右边框 */
}
</style>