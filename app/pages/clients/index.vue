<script setup lang="ts">
import { vRowChange } from '@/lib/rowChange'
import { Archive, ArchiveRestore, Pencil, Plus, Trash2, Users } from '@lucide/vue'
import { refDebounced } from '@vueuse/core'
import { computed, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { showDeleteToast, showSuccessToast } from '@/lib/statusToast'
import type { Client } from '#shared/schemas/client'
import type { Paginated } from '#shared/schemas/pagination'
import { DEFAULT_PAGE_SIZE } from '#shared/schemas/pagination'
import EmptyState from '@/components/EmptyState.vue'
import DataPagination from '@/components/DataPagination.vue'
import SearchInput from '@/components/SearchInput.vue'
import ClientDialog from '@/components/client/ClientDialog.vue'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

useHead({ title: 'Clients' })

const showArchived = ref(false)
const search = ref('')
const page = ref(1)
const perPage = ref(DEFAULT_PAGE_SIZE)

// A keystroke is not a query: the request waits until the typing stops.
const debouncedSearch = refDebounced(search, 250)

// Searching on the server, because only one page is in hand to search.
const {
  data: result,
  status,
  refresh,
} = await useFetch<Paginated<Client>>('/api/clients', {
  query: {
    includeArchived: showArchived,
    search: computed(() => debouncedSearch.value.trim() || undefined),
    page,
    perPage,
  },
  default: () => ({ items: [], total: 0, page: 1, perPage: DEFAULT_PAGE_SIZE }),
})

const clients = computed(() => result.value.items)
const isFiltered = computed(() => Boolean(debouncedSearch.value.trim()))

watch([debouncedSearch, showArchived, perPage], () => {
  page.value = 1
})

const dialogOpen = ref(false)
const editing = ref<Client | null>(null)
const deleting = ref<Client | null>(null)
const deleteClientName = computed<string>((previous) => deleting.value?.legalName ?? previous ?? '')

function openDialog(client: Client | null) {
  editing.value = client
  dialogOpen.value = true
}

const updatingClients = reactive(new Set<string>())
async function toggleArchived(client: Client) {
  updatingClients.add(client.id)
  try {
    await $fetch(`/api/clients/${client.id}/archive`, {
      method: 'POST',
      body: { archived: !client.archivedAt },
    })
    await refresh()
    showSuccessToast(client.archivedAt ? 'Client restored.' : 'Client archived.')
  } catch {
    toast.error('The client could not be updated.')
  } finally {
    updatingClients.delete(client.id)
  }
}

const confirmingDelete = ref(false)
async function confirmDelete() {
  if (!deleting.value) return
  confirmingDelete.value = true
  try {
    await $fetch(`/api/clients/${deleting.value.id}`, { method: 'DELETE' })
    await refresh()
    showDeleteToast('Client deleted.')
  } catch (error) {
    // A client on an invoice cannot be deleted; the server says how many and
    // points at archiving instead.
    const payload = error as { data?: { data?: { error?: { message?: string } } } }
    toast.error(payload.data?.data?.error?.message ?? 'The client could not be deleted.')
  } finally {
    confirmingDelete.value = false
    deleting.value = null
  }
}

function addressOf(client: Client) {
  return [client.addressLine1, client.city, client.country].filter(Boolean).join(', ')
}
</script>

<template>
  <div class="flex w-full flex-col gap-lg">
    <PageHeader title="Clients">
      <template #actions>
        <Button size="lg" data-testid="add-client" @click="openDialog(null)">
          <Plus data-icon="inline-start" />
          Add client
        </Button>
      </template>
    </PageHeader>

    <div class="filter-bar">
      <SearchInput v-model="search" placeholder="Name, tax ID or email" />
      <div class="flex items-center gap-sm">
        <Switch
          id="show-archived"
          :model-value="showArchived"
          data-testid="toggle-archived"
          @update:model-value="(value) => (showArchived = value)"
        />
        <Label for="show-archived" class="text-body-sm font-normal">Show archived</Label>
      </div>
    </div>

    <FilterResults :batch-key="JSON.stringify([debouncedSearch, showArchived, page, perPage])"
      :pending="status === 'pending'"
      :action-pending="updatingClients.size > 0 || confirmingDelete"
      :has-results="clients.length > 0"
      label="clients"
    >
      <template #loading>
        <ListSkeleton kind="clients" data-testid="clients-loading" />
      </template>

      <EmptyState
        v-if="clients.length === 0 && isFiltered"
        :icon="Users"
        title="No matching clients"
        :description="`Nothing here matches “${search}”.`"
        test-id="clients-no-matches"
      >
        <Button variant="outline" @click="search = ''">Clear search</Button>
      </EmptyState>

      <EmptyState
        v-else-if="clients.length === 0"
        :icon="Users"
        title="No clients yet"
        description="An invoice is addressed to a client, so add the first one here."
        test-id="clients-empty"
      >
        <Button variant="outline" @click="openDialog(null)">
          <Plus class="size-4" />
          Add client
        </Button>
      </EmptyState>

      <template v-else>
        <!-- Desktop: the full table. Phone: the same rows as cards, below. -->
        <div class="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
          <Table class="text-base">
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead class="w-[180px]">Tax ID</TableHead>
                <TableHead class="w-[240px]">Email</TableHead>
                <TableHead class="w-[120px] text-center">Invoices</TableHead>
                <TableHead class="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <MotionRows>
                <TableRow
                  v-for="client in clients"
                  v-row-change="JSON.stringify(client)"
                  :key="client.id"
                  class="cursor-pointer transition-colors hover:bg-muted/50"
                  data-testid="client-row"
                  :data-archived="Boolean(client.archivedAt)"
                  @click="navigateTo(`/clients/${client.id}`)"
                >
                  <TableCell>
                    <div class="flex items-center gap-sm">
                      <span class="font-medium">{{ client.legalName }}</span>
                      <span
                        v-if="client.archivedAt"
                        class="rounded-md bg-muted/60 px-2 py-0.5 font-sans text-xs font-medium text-muted-foreground"
                        data-testid="archived-badge"
                      >
                        Archived
                      </span>
                    </div>
                    <span v-if="addressOf(client)" class="text-body-sm text-muted-foreground">
                      {{ addressOf(client) }}
                    </span>
                  </TableCell>
                  <TableCell class="text-muted-foreground">{{ client.taxId || '—' }}</TableCell>
                  <TableCell class="text-muted-foreground">{{ client.email || '—' }}</TableCell>
                  <TableCell class="text-center tabular-nums">{{ client.invoiceCount }}</TableCell>
                  <TableCell class="text-right" @click.stop>
                    <DropdownMenu>
                      <ActionMenuTrigger
                        :label="`Actions for ${client.legalName}`"
                        :pending="updatingClients.has(client.id)"
                        :pending-label="`Updating ${client.legalName}…`"
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem @click="openDialog(client)">
                          <Pencil class="size-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="toggleArchived(client)">
                          <component
                            :is="client.archivedAt ? ArchiveRestore : Archive"
                            class="size-4"
                          />
                          {{ client.archivedAt ? 'Restore' : 'Archive' }}
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" @click="deleting = client">
                          <Trash2 class="size-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              </MotionRows>
            </TableBody>
          </Table>
        </div>

        <div class="flex flex-col gap-base md:hidden" data-testid="client-cards">
          <MotionRows>
            <Card
              v-for="client in clients"
              v-row-change="JSON.stringify(client)"
              :key="client.id"
              class="cursor-pointer border border-border shadow-none transition-colors hover:border-foreground/30"
              @click="navigateTo(`/clients/${client.id}`)"
            >
              <CardHeader>
                <div class="flex items-start justify-between gap-sm">
                  <div class="flex flex-col gap-xs">
                    <span class="font-medium">{{ client.legalName }}</span>
                    <span v-if="addressOf(client)" class="text-body-sm text-muted-foreground">
                      {{ addressOf(client) }}
                    </span>
                  </div>
                  <DropdownMenu>
                    <ActionMenuTrigger
                      :label="`Actions for ${client.legalName}`"
                      :pending="updatingClients.has(client.id)"
                      :pending-label="`Updating ${client.legalName}…`"
                    />
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem @click="openDialog(client)">
                        <Pencil class="size-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem @click="toggleArchived(client)">
                        <component :is="client.archivedAt ? ArchiveRestore : Archive" class="size-4" />
                        {{ client.archivedAt ? 'Restore' : 'Archive' }}
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" @click="deleting = client">
                        <Trash2 class="size-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent class="flex flex-col gap-1 text-body-sm text-muted-foreground">
                <div class="flex justify-between">
                  <span>Tax ID</span>
                  <span class="text-foreground">{{ client.taxId || '—' }}</span>
                </div>
                <div class="flex justify-between">
                  <span>Email</span>
                  <span class="text-foreground">{{ client.email || '—' }}</span>
                </div>
                <div class="flex justify-between">
                  <span>Invoices</span>
                  <span class="tabular-nums text-foreground">{{ client.invoiceCount }}</span>
                </div>
              </CardContent>
            </Card>
          </MotionRows>
        </div>
      </template>
    </FilterResults>

    <DataPagination
      v-if="clients.length > 0"
      :result="result"
      label="clients"
      @update:page="(value) => (page = value)"
      @update:per-page="(value) => (perPage = value)"
    />

    <ClientDialog v-model:open="dialogOpen" :client="editing" @saved="refresh()" />

    <Dialog :open="Boolean(deleting)" @update:open="(value) => !value && (deleting = null)">
      <DialogContent class="sm:max-w-[425px]" data-testid="delete-client-dialog">
        <DialogHeader>
          <DangerTitle :pending="confirmingDelete">Delete client</DangerTitle>
          <DialogDescription>
            Delete {{ deleteClientName }}? A client that has been invoiced cannot be deleted —
            archive it instead to keep it out of the picker.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter class="gap-sm sm:gap-0">
          <ActionButton
            action="cancel"
            label="Cancel"
            variant="outline"
            :disabled="confirmingDelete"
            @click="deleting = null"
          />
          <ActionButton
            variant="destructive"
            action="delete"
            label="Delete"
            :loading="confirmingDelete"
            pending-label="Deleting…"
            data-testid="confirm-delete-client"
            @click="confirmDelete"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
