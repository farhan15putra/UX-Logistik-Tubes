<script setup>
import { reactive, ref } from 'vue'
const props = defineProps({ store: Object })
defineEmits(['logout', 'notify'])
const values = reactive({ ...props.store.profile })
const message = ref('')
const issue = ref('')
const report = ref('')
function save() { message.value = props.store.saveProfile(values) ? 'Profil dan pengaturan tersimpan.' : props.store.storageError || 'Isi nama, kendaraan, dan nomor dispatcher valid (8–15 digit).' }
function submitReport() {
  if (!issue.value.trim()) return
  if (props.store.addNotification(`Laporan lokal: ${issue.value.trim()}`)) { report.value = 'Laporan disimpan di perangkat. Belum dikirim ke admin. Ekspor data atau hubungi dispatcher.'; issue.value = '' }
}
</script>
<template>
  <section><div class="section-heading"><h1>Profil & pengaturan</h1></div><form class="content-card form-stack" @submit.prevent="save"><h2>Profil kurir</h2><div class="form-columns"><label class="field-group">Nama kurir<input v-model="values.name" required maxlength="100" autocomplete="name"></label><label class="field-group">ID kurir<input v-model="values.courierId" maxlength="80" placeholder="Belum diisi"></label><label class="field-group">Kendaraan<select v-model="values.vehicle"><option>Motor</option><option>Mobil</option><option>Sepeda</option><option>Van</option></select></label><label class="field-group">Nomor kendaraan<input v-model="values.plate" maxlength="20" placeholder="B 1234 ABC"></label><label class="field-group">Ketersediaan<select v-model="values.availability"><option value="active">Aktif</option><option value="rest">Istirahat</option></select></label><label class="field-group">Bahasa aplikasi<select v-model="values.language"><option value="id">Bahasa Indonesia</option></select></label></div><p class="page-subtitle">Prototipe tersedia dalam Bahasa Indonesia.</p><label class="check-label"><input v-model="values.notifications" type="checkbox">Tampilkan pemberitahuan singkat</label><label class="field-group">Nomor admin / dispatcher<input v-model="values.dispatcher" type="tel" placeholder="628123456789"><span class="page-subtitle">Isi nomor tim sendiri. Tidak ada kontak admin bawaan.</span></label><button class="primary-button" type="submit">Simpan profil & pengaturan</button><p v-if="message" role="status">{{ message }}</p><a v-if="store.profile.dispatcher" class="secondary-button" :href="`tel:${store.profile.dispatcher}`">Telepon dispatcher</a></form>
    <article class="content-card form-stack"><h2>Bantuan & laporan masalah</h2><details><summary>Bukti belum tersinkron?</summary><p>Buka pencatatan bukti, pulihkan koneksi, lalu tekan Coba sinkronkan ulang. Jangan hapus data browser sebelum mengekspor bukti.</p></details><details><summary>Bagaimana mengunjungi ulang paket?</summary><p>Buka Antrean, pilih Kunjungi ulang. Paket dipindahkan ke akhir rute aktif.</p></details><form class="form-stack" @submit.prevent="submitReport"><label class="field-group">Ceritakan masalah<textarea v-model="issue" required maxlength="1000"></textarea></label><button class="secondary-button" type="submit">Simpan laporan lokal</button><p v-if="report" role="status">{{ report }}</p></form><button class="secondary-button" type="button" @click="store.exportData()">Ekspor data & bukti perangkat</button><p class="page-subtitle">Data prototipe tersimpan hanya di browser ini. Ekspor memuat foto dan data penerima; simpan secara aman. Keluar tidak menghapus bukti.</p><button class="text-button" type="button" @click="$emit('logout')">Keluar dari akun</button></article>
  </section>
</template>
