<script lang="ts">
  import { quickConnect, signIn, type Session } from './lib/session'

  let { onsignin }: { onsignin: (session: Session) => void } = $props()

  let kind = $state<Session['kind']>('subsonic')
  let address = $state('')
  let user = $state('')
  let password = $state('')
  let busy = $state(false)
  let error = $state('')
  let code = $state('')
  let cancelQuickConnect: AbortController | undefined

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    busy = true
    error = ''
    try {
      onsignin(await signIn(kind, address, user, password))
    } catch (failure) {
      error = (failure as Error).message
    } finally {
      busy = false
    }
  }

  async function startQuickConnect() {
    error = ''
    if (!address.trim()) {
      error = 'Enter the server address first.'
      return
    }
    cancelQuickConnect = new AbortController()
    busy = true
    try {
      onsignin(await quickConnect(address, (shown) => (code = shown), cancelQuickConnect.signal))
    } catch (failure) {
      if (!cancelQuickConnect.signal.aborted) error = (failure as Error).message
    } finally {
      busy = false
      code = ''
    }
  }

  $effect(() => () => cancelQuickConnect?.abort())
</script>

<div class="front">
<section class="about">
  <img src="/icon.png" alt="" width="72" height="72" />
  <h1>CassetteCat</h1>
  <p class="lead">Play the music on your own server, right in your browser.</p>
  <ul>
    <li>Works with Subsonic, OpenSubsonic and Jellyfin servers.</li>
    <li>Albums, playlists, favorites, synced lyrics and a record of what you play.</li>
    <li>Nothing to sign up for. Your sign-in stays in this browser.</li>
  </ul>
  <p class="links">
    <a href="https://github.com/samyyy2311/CassetteCat" target="_blank" rel="noreferrer">Android app</a>
    <a href="https://github.com/samyyy2311/CassetteCat-Desktop" target="_blank" rel="noreferrer">Desktop app</a>
    <a href="https://github.com/samyyy2311/CassetteCat-Web" target="_blank" rel="noreferrer">Source code</a>
  </p>
</section>

<form onsubmit={submit}>
  <h2>Sign in to your server</h2>

  <fieldset>
    <legend>Server</legend>
    <label class:selected={kind === 'subsonic'}><input type="radio" bind:group={kind} value="subsonic" />Subsonic</label>
    <label class:selected={kind === 'jellyfin'}><input type="radio" bind:group={kind} value="jellyfin" />Jellyfin</label>
  </fieldset>

  <label>Address <input bind:value={address} inputmode="url" autocomplete="url" placeholder="https://music.example.com" required /></label>
  <label>Username <input bind:value={user} autocomplete="username" required /></label>
  <label>Password <input type="password" bind:value={password} autocomplete="current-password" /></label>

  {#if error}<p class="error" role="alert">{error}</p>{/if}

  {#if code}
    <div class="code" role="status">
      <span>{code}</span>
      <p>In another Jellyfin app signed in to your account, open Quick Connect and enter this code.</p>
      <button type="button" class="pill" onclick={() => cancelQuickConnect?.abort()}>Cancel</button>
    </div>
  {:else}
    <button class="pill primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
    {#if kind === 'jellyfin'}
      <button type="button" class="pill" disabled={busy} onclick={startQuickConnect}>Use Quick Connect</button>
    {/if}
  {/if}
  <p class="note">When your server has no lyrics for a song, its title, artist, album and length are sent to LRCLIB to find them.</p>
</form>
</div>

<style>
  .front {
    display: grid;
    grid-template-columns: minmax(0, 440px) minmax(0, 360px);
    gap: 48px 96px;
    align-content: center;
    justify-content: center;
    min-height: 100dvh;
    padding: 32px 24px;
    box-sizing: border-box;
  }

  .about {
    align-self: center;
  }

  h1 {
    margin-top: 16px;
    font-size: clamp(36px, 6vw, 52px);
  }

  .lead {
    margin: 12px 0 0;
    font: 600 22px/1.3 var(--display-font);
  }

  ul {
    margin: 24px 0 0;
    padding-left: 18px;
    color: var(--text-secondary);
    line-height: 2;
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    margin: 24px 0 0;
  }

  .links a {
    color: var(--accent-text);
    text-decoration: underline;
  }

  form {
    display: grid;
    gap: 16px;
    align-content: start;
    align-self: center;
  }

  h2 {
    font-size: 20px;
  }

  .note {
    margin: 0;
    color: var(--text-secondary);
  }

  @media (max-width: 860px) {
    .front {
      grid-template-columns: minmax(0, 400px);
    }
  }

  .note {
    font-size: 12px;
  }

  fieldset {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    margin-bottom: 6px;
    padding: 0;
  }

  fieldset label {
    padding: 10px;
    border: 1px solid var(--surface-elevated);
    border-radius: 999px;
    background: var(--surface-card);
    text-align: center;
    cursor: pointer;
  }

  fieldset label.selected {
    border-color: var(--accent);
  }

  fieldset label:has(:focus-visible) {
    outline: 2px solid var(--accent-text);
    outline-offset: 2px;
  }

  fieldset input {
    position: absolute;
    opacity: 0;
  }

  label {
    display: grid;
    gap: 6px;
  }

  input {
    padding: 10px 16px;
    border: 1px solid var(--surface-elevated);
    border-radius: 999px;
    background: var(--surface-input);
  }

  input::placeholder {
    color: var(--silver-dim);
  }

  .error {
    margin: 0;
    color: var(--danger);
  }

  .code {
    display: grid;
    gap: 12px;
    padding: 16px;
    border: 1px solid var(--accent);
    border-radius: 8px;
    text-align: center;
  }

  .code span {
    font-family: var(--mono-font);
    font-size: 32px;
    letter-spacing: 0.15em;
  }

  .code p {
    margin: 0;
    color: var(--text-secondary);
  }
</style>
