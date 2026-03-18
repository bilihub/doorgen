<template>
  <div class="layout-wrapper">
    <el-container class="h-screen">
      <AsideLayout />
      
      <el-container direction="vertical">
        <HeaderLayout />
        
        <el-main class="main-content">
          <div class="content-box">
            <router-view />
          </div>
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup>
import AsideLayout from './AsideLayout.vue'
import HeaderLayout from './HeaderLayout.vue'
</script>

<style scoped>
.h-screen {
  height: 100vh;
  width: 100vw;
  overflow: hidden;
}

.main-content {
  background-color: #f5f7fa; /* Element Plus 默认的标准浅灰背景 */
  padding: 20px;
}

.content-box {
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  height: 100%;
  padding: 24px;
  box-sizing: border-box;
  overflow-y: auto;
}
</style>