<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Alert, AlertTitle } from '@/components/ui/alert'

const stage = ref(1)
const heading = useStepFocus(stage)
const mismatch = ref(false)
const titles = ['Choose month', 'Verify November', 'Fill the return on rs.ge', 'Pay and check']
</script>

<template>
  <section aria-labelledby="s-steps" class="flex flex-col gap-base">
    <h2 id="s-steps" class="text-heading-md">Declaration steps</h2>
    <DeclarationProgress :stage="stage" :locked="stage === 2 && mismatch" />
    <div :key="stage" class="filing-step flex flex-col gap-base">
      <h3 ref="heading" tabindex="-1" class="text-heading-sm">{{ titles[stage - 1] }}</h3>
      <template v-if="stage === 2">
        <div class="flex items-center gap-sm">
          <Switch id="ds-mismatch" v-model="mismatch" />
          <Label for="ds-mismatch">Rate mismatch</Label>
        </div>
        <Alert v-if="mismatch" variant="warning">
          <AlertTitle>Correct the sample rate before proceeding.</AlertTitle>
        </Alert>
        <div class="divide-y">
          <div v-for="i in 10" :key="i" class="flex justify-between gap-md py-md">
            <span>Record {{ i }}</span><span>{{ mismatch && i === 1 ? 'Check rate' : 'Verified' }}</span>
          </div>
        </div>
      </template>
      <Alert v-if="stage === 4">
        <StatusIcon kind="success" class="size-5 text-success" />
        <AlertTitle>Sample return marked as filed</AlertTitle>
      </Alert>
      <div class="flex flex-wrap gap-sm">
        <Button v-if="stage > 1" variant="outline" @click="stage--">Back</Button>
        <Button :disabled="stage === 2 && mismatch" @click="stage = stage === 4 ? 1 : stage + 1">
          {{ stage === 4 ? 'Start again' : 'Next step' }}
        </Button>
      </div>
    </div>
  </section>
</template>
