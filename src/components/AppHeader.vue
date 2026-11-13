<script setup>
defineProps({ isOnline: Boolean, routeLabel: String })
defineEmits(['toggle-connection'])
</script>

<template>
  <header class="topbar">
    <img class="mobile-emblem" src="/assets/nexgistic-emblem.png" alt="Nexgistic Logistics">
    <div class="greeting">
      <span class="eyebrow">Smart Last-Mile Delivery</span>
      <strong>Halo, Farhan</strong>
    </div>
    <button class="connection-control" type="button" :aria-label="`Ubah koneksi, saat ini ${routeLabel}`" @click="$emit('toggle-connection')">
      <span class="connection-dot" :class="{ online: isOnline }" aria-hidden="true"></span>
      <span>{{ routeLabel }}</span>
    </button>
  </header>
</template>
