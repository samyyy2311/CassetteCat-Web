<script lang="ts">
  import { LogOut } from '@lucide/svelte'
  import Artist from './Artist.svelte'
  import { stop } from './lib/player.svelte'
  import { connect, type Session } from './lib/session'
  import Library from './Library.svelte'
  import Player from './Player.svelte'
  import Queue from './Queue.svelte'
  import SignIn from './SignIn.svelte'
  import Tracks from './Tracks.svelte'

  let session = $state<Session | null>(JSON.parse(localStorage.getItem('session') ?? 'null'))
  let hash = $state(location.hash)
  let queueOpen = $state(false)

  const server = $derived(session && connect(session))
  const route = $derived.by(() => {
    const [, view = '', id = ''] = hash.match(/^#\/(\w*)\/?(.*)$/) ?? []
    return { view, id: decodeURIComponent(id) }
  })
  const section = $derived(({ artists: 'artists', artist: 'artists', playlists: 'playlists', playlist: 'playlists' } as const)[route.view] ?? 'albums')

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
      <div class="tabs">
        <a href="#/" aria-current={section === 'albums' ? 'page' : undefined} onclick={showPage}>Albums</a>
        <a href="#/artists" aria-current={section === 'artists' ? 'page' : undefined} onclick={showPage}>Artists</a>
        <a href="#/playlists" aria-current={section === 'playlists' ? 'page' : undefined} onclick={showPage}>Playlists</a>
      </div>
      <button aria-label="Sign Out" title="Sign Out" onclick={signOut}><LogOut size={16} /><span>Sign Out</span></button>
    </nav>
    <main>
      {#if route.view === 'album' || route.view === 'playlist'}
        <Tracks {server} kind={route.view} id={route.id} />
      {:else if route.view === 'artist'}
        <Artist {server} id={route.id} />
      {:else}
        <Library {server} {section} />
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
    nav {
      gap: 16px;
      padding: 12px 16px;
    }

    .brand,
    nav button span {
      display: none;
    }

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
    gap: 24px;
    align-items: center;
    padding: 12px 24px;
    border-bottom: 1px solid var(--surface-card);
  }

  .tabs {
    display: flex;
    flex: 1;
    gap: 20px;
  }

  .tabs a {
    color: var(--text-secondary);
  }

  .tabs a:hover,
  .tabs a[aria-current] {
    color: var(--text-primary);
  }

  .tabs a[aria-current] {
    text-decoration: underline 2px var(--accent);
    text-underline-offset: 8px;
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
