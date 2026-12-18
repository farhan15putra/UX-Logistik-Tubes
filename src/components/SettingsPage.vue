<script setup>
import { reactive, ref } from 'vue'
const props = defineProps({ store: Object })
defineEmits(['profile'])
const values = reactive({ language: props.store.profile.language, notifications: props.store.profile.notifications })
const message = ref('')
const issue = ref('')
const report = ref('')
const importing = ref(false)
const importMessage = ref('')
const importError = ref(false)
async function restore(event) {
  const file = event.target.files?.[0]
  if (!file) return
  importMessage.value = ''; importError.value = false
  try {
    if (file.size > 40 * 1024 * 1024) throw new Error('Backup maksimal 40 MB.')
    if (!window.confirm('Impor akan mengganti seluruh data perangkat dengan isi backup, termasuk paket, foto, dan riwayat. Ekspor data saat ini terlebih dahulu. Lanjutkan impor?')) return
    importing.value = true
    const result = await props.store.importData(await file.text())
    if (!result.ok) throw new Error(result.error)
    Object.assign(values, { language: props.store.profile.language, notifications: props.store.profile.notifications })
    importMessage.value = 'Backup berhasil dipulihkan. Paket, foto, riwayat, dan jadwal sudah tersedia.'
  } catch (error) { importError.value = true; importMessage.value = error.message || 'Impor gagal. Data sebelumnya tetap tersimpan.' }
  finally { importing.value = false; event.target.value = '' }
}
function save() { message.value = props.store.saveProfile({ ...props.store.profile, ...values }) ? 'Pengaturan tersimpan.' : props.store.storageError || 'Pengaturan belum tersimpan. Coba lagi.' }
function submitReport() {
  if (!issue.value.trim()) return
  if (props.store.addNotification(`Laporan lokal: ${issue.value.trim()}`)) { report.value = 'Laporan disimpan di perangkat. Belum dikirim ke admin. Ekspor data atau hubungi dispatcher.'; issue.value = '' }
}
</script>
<template>
  <section class="account-page"><div class="section-heading"><h1>Pengaturan</h1><button class="text-button" type="button" @click="$emit('profile')">Buka profil</button></div><form class="content-card form-stack" @submit.prevent="save"><h2>Preferensi aplikasi</h2><label class="field-group">Bahasa aplikasi<select v-model="values.language"><option value="id">Bahasa Indonesia</option></select></label><p class="page-subtitle">Prototipe tersedia dalam Bahasa Indonesia.</p><label class="check-label"><input v-model="values.notifications" type="checkbox">Tampilkan pemberitahuan singkat</label><button class="primary-button" type="submit">Simpan pengaturan</button><p v-if="message" role="status">{{ message }}</p></form>
    <article class="content-card form-stack"><h2>Backup & pemulihan data</h2><p>{{ store.storageUsage }}</p><p>Foto tersimpan di IndexedDB, data paket di penyimpanan lokal. Browser bisa menghapus penyimpanan; ekspor backup berkala.</p><button class="secondary-button" type="button" :disabled="store.mediaBusy || importing" @click="store.exportData()">{{ store.recoveryNeeded ? 'Ekspor data mentah untuk pemulihan' : 'Ekspor data & bukti perangkat' }}</button><div class="field-group"><label for="backup-file">File backup Nexgistic</label><input id="backup-file" type="file" accept="application/json,.json" aria-describedby="backup-help" :disabled="store.mediaBusy || store.syncing || importing" @change="restore"><p id="backup-help">Pilih hasil ekspor JSON, maksimal 40 MB. Impor mengganti seluruh data, bukan menggabungkan. Ekspor data saat ini lebih dulu.</p></div><p v-if="importing" role="status">Memvalidasi dan memulihkan backup...</p><p v-if="importMessage" :role="importError ? 'alert' : 'status'" :class="importError ? 'field-error' : 'success-text'">{{ importMessage }}</p><p class="page-subtitle">Backup memuat foto dan data penerima. Simpan secara aman; jangan bagikan ke publik. Keluar tidak menghapus bukti.</p></article>
    <article class="content-card form-stack"><h2>Bantuan & laporan masalah</h2><details><summary>Bukti belum tersinkron?</summary><p>Buka pencatatan bukti, pulihkan koneksi, lalu tekan Coba sinkronkan ulang. Jangan hapus data browser sebelum mengekspor bukti.</p></details><details><summary>Bagaimana mengunjungi ulang paket?</summary><p>Buka Antrean, pilih Kunjungi ulang. Paket dipindahkan ke akhir rute aktif. Jadwal jatuh tempo ditampilkan saat aplikasi terbuka.</p></details><form class="form-stack" @submit.prevent="submitReport"><label class="field-group">Ceritakan masalah<textarea v-model="issue" required maxlength="1000"></textarea></label><button class="secondary-button" type="submit">Simpan laporan lokal</button><p v-if="report" role="status">{{ report }}</p></form></article>
  </section>
</template>
