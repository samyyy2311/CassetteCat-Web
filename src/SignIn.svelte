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

<form onsubmit={submit}>
  <h1>CassetteCat</h1>
  <p class="intro">Play the music on your own server.</p>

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
      <button type="button" class="secondary" onclick={() => cancelQuickConnect?.abort()}>Cancel</button>
    </div>
  {:else}
    <button class="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
    {#if kind === 'jellyfin'}
      <button type="button" class="secondary" disabled={busy} onclick={startQuickConnect}>Use Quick Connect</button>
    {/if}
  {/if}
  <p class="note">Your server address and sign-in stay in this browser.</p>
</form>

<style>
  form {
    display: grid;
    gap: 16px;
    width: min(360px, 100% - 48px);
    margin: 12vh auto;
  }

  h1 {
    font-size: 28px;
  }

  .intro,
  .note {
    margin: 0;
    color: var(--text-secondary);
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
    border: 1px solid var(--surface-card-hover);
    border-radius: 8px;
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
    padding: 10px 12px;
    border: 1px solid var(--surface-card-hover);
    border-radius: 8px;
    background: var(--surface-input);
  }

  input::placeholder {
    color: var(--silver-dim);
  }

  .error {
    margin: 0;
    color: var(--danger);
  }

  .submit {
    padding: 11px;
    border-radius: 8px;
    background: var(--accent);
    font-weight: 600;
  }

  .submit:hover:not(:disabled) {
    background: var(--accent-hover);
  }

  .submit:disabled,
  .secondary:disabled {
    cursor: default;
    opacity: 0.6;
  }

  .secondary {
    padding: 10px;
    border: 1px solid var(--surface-card-hover);
    border-radius: 8px;
  }

  .secondary:hover:not(:disabled) {
    border-color: var(--text-secondary);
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
