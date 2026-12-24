<script lang="ts">
  import { X } from '@lucide/svelte'
  import type { Server, Track } from './lib/server'

  let { server, track, onclose }: { server: Server; track: Track; onclose: () => void } = $props()

  let name = $state('')
  let busy = $state(false)
  let error = $state('')

  async function save(change: () => Promise<void>) {
    busy = true
    error = ''
    try {
      await change()
      onclose()
    } catch (failure) {
      error = (failure as Error).message
      busy = false
    }
  }

  function create(event: SubmitEvent) {
    event.preventDefault()
    save(() => server.createPlaylist(name.trim(), track.id))
  }
</script>

<dialog aria-label="Add to playlist" {onclose} {@attach (dialog) => dialog.showModal()}>
  <header>
    <h2>Add to playlist</h2>
    <button class="round" aria-label="Close" title="Close" onclick={onclose}><X size={18} /></button>
  </header>
  <p>{track.title}</p>

  {#await server.playlists()}
    <p>Loading your playlists…</p>
  {:then playlists}
    <ul>
      {#each playlists as playlist (playlist.id)}
        <li><button disabled={busy} onclick={() => save(() => server.addToPlaylist(playlist.id, track.id))}>{playlist.name}</button></li>
      {/each}
    </ul>
  {:catch failure}
    <p class="error" role="alert">{failure.message}</p>
  {/await}

  <form onsubmit={create}>
    <input aria-label="New playlist name" placeholder="New playlist name" bind:value={name} required pattern=".*\S.*" />
    <button class="pill primary" disabled={busy}>Create</button>
  </form>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
</dialog>

<style>
  dialog {
    box-sizing: border-box;
    width: min(420px, calc(100% - 32px));
    padding: 20px;
    border: 1px solid var(--surface-elevated);
    border-radius: 16px;
    background: var(--surface-card);
    color: var(--text-primary);
  }

  dialog::backdrop {
    background: rgb(0 0 0 / 0.6);
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }

  h2 {
    font-size: 20px;
  }

  p {
    margin: 4px 0 0;
    color: var(--text-secondary);
  }

  ul {
    max-height: 40vh;
    margin: 12px 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  li button {
    width: 100%;
    padding: 10px 8px;
    border-radius: 8px;
    text-align: left;
  }

  li button:hover:not(:disabled) {
    background: var(--surface-card-hover);
  }

  form {
    display: flex;
    gap: 8px;
  }

  input {
    flex: 1;
    min-width: 0;
    padding: 8px 16px;
    border: 1px solid var(--surface-elevated);
    border-radius: 999px;
    background: var(--surface-input);
  }

  .error {
    color: var(--danger);
  }
</style>
