<script setup>
import { reactive, ref } from 'vue'
const props = defineProps({ store: Object })
defineEmits(['logout', 'settings'])
const values = reactive(Object.fromEntries(['name', 'courierId', 'vehicle', 'plate', 'availability', 'dispatcher'].map((key) => [key, props.store.profile[key]])))
const message = ref('')
function save() { message.value = props.store.saveProfile(values) ? 'Profil tersimpan.' : props.store.storageError || 'Isi nama, kendaraan, dan nomor dispatcher valid (8–15 digit).' }
</script>
<template>
  <section class="account-page"><div class="section-heading"><h1>Profil</h1><button class="secondary-button" type="button" @click="$emit('settings')">Buka pengaturan</button></div>
    <form class="content-card form-stack" @submit.prevent="save"><h2>Profil kurir</h2><div class="form-columns"><label class="field-group">Nama kurir<input v-model="values.name" required maxlength="100" autocomplete="name"></label><label class="field-group">ID kurir<input v-model="values.courierId" maxlength="80" placeholder="Belum diisi"></label><label class="field-group">Kendaraan<select v-model="values.vehicle"><option>Motor</option><option>Mobil</option><option>Sepeda</option><option>Van</option></select></label><label class="field-group">Nomor kendaraan<input v-model="values.plate" maxlength="20" placeholder="B 1234 ABC"></label><label class="field-group">Ketersediaan<select v-model="values.availability"><option value="active">Aktif</option><option value="rest">Istirahat</option></select></label></div><label class="field-group">Nomor admin / dispatcher<input v-model="values.dispatcher" type="tel" placeholder="628123456789"><span class="page-subtitle">Isi nomor tim sendiri. Tidak ada kontak admin bawaan.</span></label><button class="primary-button" type="submit">Simpan profil</button><p v-if="message" role="status">{{ message }}</p><a v-if="store.profile.dispatcher" class="secondary-button" :href="`tel:${store.profile.dispatcher}`">Telepon dispatcher</a></form>
    <button class="text-button" type="button" @click="$emit('logout')">Keluar dari akun</button>
  </section>
</template>
