<script setup>
import { computed, ref } from 'vue'
import { startSession } from '../services/session'

const emit = defineEmits(['authenticated'])
const identity = ref('')
const password = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref('')
const touched = ref({ identity: false, password: false })

const identityError = computed(() => touched.value.identity && !identity.value.trim() ? 'Masukkan ID kurir atau email.' : '')
const passwordError = computed(() => touched.value.password && password.value.length < 6 ? 'Password minimal 6 karakter.' : '')
const canSubmit = computed(() => Boolean(identity.value.trim()) && password.value.length >= 6 && !isSubmitting.value)

function submit() {
  touched.value = { identity: true, password: true }
  errorMessage.value = ''
  if (!canSubmit.value) return
  isSubmitting.value = true
  setTimeout(() => {
    if (!startSession()) {
      errorMessage.value = 'Sesi tidak bisa disimpan di perangkat. Coba lagi.'
      isSubmitting.value = false
      return
    }
    isSubmitting.value = false
    emit('authenticated')
  }, 320)
}
</script>

<template>
  <main class="login-page">
    <section class="login-brand-panel" aria-label="Informasi aplikasi">
      <div class="login-brand"><img src="/assets/nexgistic-logo.png" alt="Nexgistic Logistics"><span>Smart Last-Mile Delivery</span></div>
      <div class="login-intro"><p class="login-kicker">Ruang kerja kurir</p><h1>Mulai rute dengan alamat yang jelas.</h1><p>Simpan bukti antar di perangkat saat jaringan tidak tersedia, lalu lanjutkan ketika koneksi pulih.</p></div>
      <div class="login-route-mark" aria-hidden="true"><span class="login-route-line"></span><span class="login-route-pin">1</span><span class="login-route-pin second">2</span><span class="login-route-pin third">3</span></div>
      <p class="login-footnote">Data login ini hanya untuk prototype lokal.</p>
    </section>

    <section class="login-form-panel" aria-labelledby="login-title">
      <div class="login-form-wrap">
        <div class="login-mobile-brand"><img src="/assets/nexgistic-logo.png" alt="Nexgistic Logistics"></div>
        <p class="eyebrow">Akses kurir</p>
        <h2 id="login-title">Masuk ke rute kamu</h2>
        <p class="login-form-intro">Gunakan ID kurir atau email untuk membuka dashboard pengantaran.</p>
        <form class="login-form" novalidate @submit.prevent="submit">
          <div class="login-field"><label for="identity">ID kurir atau email</label><input id="identity" v-model="identity" type="text" autocomplete="username" placeholder="contoh: kurir-08421" :aria-invalid="Boolean(identityError)" aria-describedby="identity-error" @blur="touched.identity = true"><span v-if="identityError" id="identity-error" class="field-error" role="alert">{{ identityError }}</span></div>
          <div class="login-field"><div class="field-label-row"><label for="password">Password</label><button class="password-toggle" type="button" :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'" @click="showPassword = !showPassword">{{ showPassword ? 'Sembunyikan' : 'Tampilkan' }}</button></div><input id="password" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="Masukkan password" :aria-invalid="Boolean(passwordError)" aria-describedby="password-error" @blur="touched.password = true"><span v-if="passwordError" id="password-error" class="field-error" role="alert">{{ passwordError }}</span></div>
          <div v-if="errorMessage" class="login-error" role="alert"><span aria-hidden="true">!</span>{{ errorMessage }}</div>
          <button class="primary-button full-button login-submit" type="submit" :disabled="isSubmitting">{{ isSubmitting ? 'Membuka rute...' : 'Masuk ke dashboard' }}</button>
        </form>
        <p class="login-help">Prototype lokal. Belum terhubung ke server autentikasi.</p>
      </div>
    </section>
  </main>
</template>
