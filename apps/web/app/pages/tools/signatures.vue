<script setup lang="ts">
import { kindDelegabili } from '~/stores/banco'

/**
 * Signing for others (NIP-46): shown, not usable yet.
 *
 * The signing desk works in the stores (`stores/banco.ts`, `stores/deleghe.ts`)
 * and was usable before NostrPad; some details of delegated signing are still
 * to be defined, so for now the page shows what it will look like. Asking
 * another key to sign lives with the podcast, in Podcast → Show.
 */
const { t } = useI18n()
useHead({ title: () => `${t('nav.signatures')} · ${t('brand')}` })
const preset = [54, 10154]
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <h1 class="text-3xl font-bold tracking-tight">{{ t('nav.signatures') }}</h1>
      <p class="mt-1 text-[var(--testo-tenue)]">{{ t('signatures.lead') }}</p>
    </div>

    <BaseAlert tono="avviso">
      <strong>{{ t('common.comingSoon') }}</strong>
      · {{ t('signatures.soon') }}
    </BaseAlert>

    <fieldset disabled class="soonset">
      <div class="grid gap-6 lg:grid-cols-2">
        <BaseCard :title="t('signatures.desk')" :subtitle="t('signatures.deskHint')">
          <div class="flex flex-col gap-4">
            <BaseField
              v-slot="{ id }"
              :label="t('signatures.relay')"
              :hint="t('signatures.relayHint')"
            >
              <BaseInput :id="id" model-value="wss://relay.nsec.app" />
            </BaseField>
            <fieldset class="flex flex-col gap-2">
              <legend class="mb-1 text-sm font-semibold">{{ t('signatures.accept') }}</legend>
              <label v-for="k in kindDelegabili" :key="k.kind" class="flex items-center gap-2">
                <input type="checkbox" class="size-5" :checked="preset.includes(k.kind)" />
                {{ etichettaKind(k.kind, t) }}
                <span class="text-xs text-[var(--testo-tenue)]">kind {{ k.kind }}</span>
              </label>
            </fieldset>
            <BaseButton variant="primario" class="w-fit">{{ t('signatures.open') }}</BaseButton>
          </div>
        </BaseCard>

        <BaseCard :title="t('signatures.requests')">
          <div class="flex flex-col gap-4">
            <BaseField
              v-slot="{ id }"
              :label="t('signatures.address')"
              :hint="t('signatures.addressHint')"
            >
              <BaseInput :id="id" model-value="bunker://…" />
            </BaseField>
            <p class="text-sm text-[var(--testo-tenue)]">{{ t('signatures.none') }}</p>
          </div>
        </BaseCard>
      </div>
    </fieldset>

    <p class="text-sm text-[var(--testo-tenue)]">
      {{ t('signatures.askOthers') }}
      <NuxtLink to="/podcast/show" class="text-[var(--link)] underline">Podcast</NuxtLink>
    </p>
  </div>
</template>

<style scoped>
.soonset {
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
  opacity: 0.55;
  pointer-events: none;
}
</style>
