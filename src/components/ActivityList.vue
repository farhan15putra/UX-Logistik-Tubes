<script setup>
defineProps({ title: String, eyebrow: String, items: Array, emptyTitle: String, emptyText: String })
</script>

<template>
  <section :aria-labelledby="title"><div class="section-heading"><div><span class="eyebrow">{{ eyebrow }}</span><h1 :id="title">{{ title }}</h1></div></div><div v-if="!items.length" class="state-card"><span class="empty-icon" aria-hidden="true">○</span><strong>{{ emptyTitle }}</strong><p>{{ emptyText }}</p></div><article v-for="(item, index) in items" :key="item.date || item + index" class="content-card history-item"><div class="card-heading"><strong>{{ typeof item === 'string' ? item : item.id }}</strong><span v-if="item.status" class="queue-status">{{ item.status }}</span></div><span v-if="item.date" class="eyebrow">{{ item.date }}</span></article></section>
</template>
