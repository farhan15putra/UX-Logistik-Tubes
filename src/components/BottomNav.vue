<script setup>
defineProps({ tabs: Array, activeView: String })
defineEmits(['navigate'])
</script>

<template>
  <nav class="bottom-nav" aria-label="Navigasi utama">
    <button v-for="tab in tabs" :key="tab.id" type="button" :class="{ active: activeView === tab.id || (tab.id === 'route' && ['address', 'contact', 'record'].includes(activeView)) }" @click="$emit('navigate', tab.id)">
      <span class="nav-icon" :class="`nav-icon-${tab.icon}`" aria-hidden="true"></span><span>{{ tab.label }}</span>
    </button>
  </nav>
</template>
