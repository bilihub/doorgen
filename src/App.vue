<script setup lang="ts">
import MainLayout from './layouts/MainLayout.vue';


</script>

<template>
  <MainLayout />
</template>

<style>
/* 重置浏览器默认边距，并让根节点占满全屏 */
html, body, #app {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden; /* 彻底干掉 body 级别的滚动条，滚动由内部组件（如 el-main）自己控制 */
}

/* 如果您之前没有设置统一的字体，也可以在这里顺便加上 */
body {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB',
  'Microsoft YaHei', '微软雅黑', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
}
</style>