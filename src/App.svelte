<script lang="ts">
  import { LogOut } from '@lucide/svelte'
  import Album from './Album.svelte'
  import Albums from './Albums.svelte'
  import { connect, type Session } from './lib/server'
  import { stop } from './lib/player.svelte'
  import Player from './Player.svelte'
  import Queue from './Queue.svelte'
  import SignIn from './SignIn.svelte'

  let session = $state<Session | null>(JSON.parse(localStorage.getItem('session') ?? 'null'))
  let hash = $state(location.hash)
  let queueOpen = $state(false)

  const server = $derived(session && connect(session))
  const albumId = $derived(hash.match(/^#\/album\/(.+)$/)?.[1])

  function signIn(signedIn: Session) {
    localStorage.setItem('session', JSON.stringify(signedIn))
    session = signedIn
  }

  // On a phone the queue covers the page, so going somewhere closes it.
  function showPage() {
    if (matchMedia('(max-width: 800px)').matches) queueOpen = false
  }

  function signOut() {
    // Signing out here stands even when the server can't be told.
    server?.signOut().catch(() => {})
    stop()
    queueOpen = false
    localStorage.removeItem('session')
    session = null
    history.replaceState(null, '', location.pathname)
    hash = ''
  }
</script>

<svelte:window
  onhashchange={() => {
    hash = location.hash
    showPage()
  }}
/>

{#if server}
  <div class="app" class:queue-open={queueOpen}>
    <nav>
      <a class="brand" href="#/" onclick={showPage}>CassetteCat</a>
      <button onclick={signOut}><LogOut size={16} />Sign Out</button>
    </nav>
    <main>
      {#if albumId}
        <Album {server} id={decodeURIComponent(albumId)} />
      {:else}
        <Albums {server} />
      {/if}
    </main>
    {#if queueOpen}<Queue />{/if}
    <Player bind:queueOpen />
  </div>
{:else}
  <SignIn onsignin={signIn} />
{/if}

<style>
  .app {
    display: grid;
    grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) auto;
    height: 100dvh;
  }

  nav,
  .app > :global(footer) {
    grid-column: 1 / -1;
  }

  .app > :global(aside) {
    width: 340px;
  }

  @media (max-width: 800px) {
    .queue-open main {
      display: none;
    }

    .app > :global(aside) {
      grid-column: 1 / -1;
      width: auto;
      border-left: 0;
    }
  }

  nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 24px;
    border-bottom: 1px solid var(--surface-card);
  }

  .brand {
    font-family: var(--display-font);
    font-size: 18px;
    font-weight: 600;
  }

  nav button {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    color: var(--text-secondary);
  }

  nav button:hover {
    color: var(--text-primary);
  }

  main {
    overflow-y: auto;
  }
</style>
