<script setup>
defineProps({ deliveries: Array, activeId: String })
defineEmits(['select'])

const statusLabels = { PENDING: 'Menunggu', IN_TRANSIT: 'Dalam rute', DELIVERED: 'Terkirim', FAILED_ATTEMPT: 'Terkendala' }
</script>

<template>
  <article class="content-card delivery-list-card">
    <div class="card-heading"><div><span class="eyebrow">Daftar paket</span><h2>Paket dalam rute</h2></div><span class="check-count">{{ deliveries.length }} paket</span></div>
    <div v-if="!deliveries.length" class="state-card"><strong>Daftar paket kosong</strong><p>Belum ada paket yang ditambahkan ke rute ini.</p></div>
    <div v-else class="delivery-list">
      <button v-for="delivery in deliveries" :key="delivery.id" class="delivery-row" :class="{ selected: delivery.id === activeId }" type="button" @click="$emit('select', delivery.id)">
        <span class="delivery-order">{{ deliveries.indexOf(delivery) + 1 }}</span>
        <span class="delivery-summary"><strong>{{ delivery.id }}</strong><span>{{ delivery.recipient_name }}</span></span>
        <span class="delivery-status" :class="`status-${delivery.status.toLowerCase()}`">{{ statusLabels[delivery.status] }}</span>
      </button>
    </div>
  </article>
</template>
