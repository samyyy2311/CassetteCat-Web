<script lang="ts">
  import { LogOut } from '@lucide/svelte'
  import Album from './Album.svelte'
  import Albums from './Albums.svelte'
  import { connect, type Session } from './lib/server'
  import { stop } from './lib/player.svelte'
  import Player from './Player.svelte'
  import SignIn from './SignIn.svelte'

  let session = $state<Session | null>(JSON.parse(localStorage.getItem('session') ?? 'null'))
  let hash = $state(location.hash)

  const server = $derived(session && connect(session))
  const albumId = $derived(hash.match(/^#\/album\/(.+)$/)?.[1])

  function signIn(signedIn: Session) {
    localStorage.setItem('session', JSON.stringify(signedIn))
    session = signedIn
  }

  function signOut() {
    // Signing out here stands even when the server can't be told.
    server?.signOut().catch(() => {})
    stop()
    localStorage.removeItem('session')
    session = null
    history.replaceState(null, '', location.pathname)
    hash = ''
  }
</script>

<svelte:window onhashchange={() => (hash = location.hash)} />

{#if server}
  <div class="app">
    <nav>
      <a class="brand" href="#/">CassetteCat</a>
      <button onclick={signOut}><LogOut size={16} />Sign Out</button>
    </nav>
    <main>
      {#if albumId}
        <Album {server} id={decodeURIComponent(albumId)} />
      {:else}
        <Albums {server} />
      {/if}
    </main>
    <Player />
  </div>
{:else}
  <SignIn onsignin={signIn} />
{/if}

<style>
  .app {
    display: grid;
    grid-template-rows: auto 1fr auto;
    height: 100dvh;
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
