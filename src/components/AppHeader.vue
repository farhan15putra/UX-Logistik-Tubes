<script setup>
defineProps({ isOnline: Boolean, routeLabel: String, profile: Object })
defineEmits(['toggle-connection', 'profile'])
</script>
<template>
  <header class="topbar"><img class="mobile-emblem" src="/assets/nexgistic-emblem.png" alt="Nexgistic Logistics"><div class="greeting"><span class="product-label">Smart Last-Mile Delivery</span><strong>Halo, {{ profile.name }}</strong><span v-if="profile.availability === 'rest'" class="page-subtitle">Sedang istirahat</span></div><div class="header-actions"><button class="connection-control" type="button" :aria-label="`Simulasi koneksi, saat ini ${routeLabel}`" @click="$emit('toggle-connection')"><span class="connection-dot" :class="{ online: isOnline }" aria-hidden="true"></span><span>{{ routeLabel }}</span></button><button class="profile-button" type="button" aria-label="Buka profil dan pengaturan" @click="$emit('profile')">{{ profile.name.slice(0, 1).toUpperCase() }}</button></div></header>
</template>
