<script lang="ts">
  import { Download } from '@lucide/svelte'
  import { connectListenBrainz, disconnectListenBrainz, exportRecord, listenBrainz, record, sendUnsent, summary } from './lib/plays'

  const plays = record()
  const totals = summary(plays)
  const recent = plays.slice(-50).reverse()
  const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

  let account = $state(listenBrainz())
  let token = $state('')
  let busy = $state(false)
  let error = $state('')

  async function connect(event: SubmitEvent) {
    event.preventDefault()
    busy = true
    error = ''
    try {
      await connectListenBrainz(token.trim())
      account = listenBrainz()
      token = ''
      sendUnsent()
    } catch (failure) {
      error = (failure as Error).message
    } finally {
      busy = false
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([exportRecord(plays)], { type: 'application/x-ndjson' }))
    Object.assign(document.createElement('a'), { href: url, download: 'cassettecat-listens.jsonl' }).click()
    URL.revokeObjectURL(url)
  }
</script>

<header>
  <h1>Listening Record</h1>
  <p>Kept in this browser only.</p>
</header>

{#if plays.length}
  <section class="totals">
    <p><strong>{totals.plays}</strong>full plays</p>
    <p><strong>{totals.minutes}</strong>minutes listened</p>
  </section>

  <div class="top">
    {#each [['Top artists', totals.artists], ['Top songs', totals.songs]] as const as [heading, rows] (heading)}
      {#if rows.length}
        <section>
          <h2>{heading}</h2>
          <ol>
            {#each rows as [name, count] (name)}
              <li><span>{name}</span><span class="count">{count}</span></li>
            {/each}
          </ol>
        </section>
      {/if}
    {/each}
  </div>

  <section>
    <h2>Recent</h2>
    <ol>
      {#each recent as play (play.at)}
        <li>
          <span>{play.title}<small>{play.artist}</small></span>
          <span class="count">{when.format(play.at)}</span>
        </li>
      {/each}
    </ol>
    <button class="action" onclick={download}><Download size={16} />Export</button>
  </section>
{:else}
  <p class="status">Songs you play show up here.</p>
{/if}

<section>
  <h2>ListenBrainz</h2>
  {#if account}
    <p>Sending your plays as {account.user}.</p>
    <button
      class="action"
      onclick={() => {
        disconnectListenBrainz()
        account = null
      }}>Disconnect</button
    >
  {:else}
    <p>Paste your user token from <a href="https://listenbrainz.org/settings/" target="_blank" rel="noreferrer">your ListenBrainz settings</a> to send your plays there.</p>
    <form onsubmit={connect}>
      <input type="password" aria-label="ListenBrainz user token" placeholder="User token" autocomplete="off" bind:value={token} required />
      <button class="action" disabled={busy}>{busy ? 'Connecting…' : 'Connect'}</button>
    </form>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  {/if}
</section>

<style>
  header,
  section,
  .top {
    max-width: 760px;
    padding: 24px 24px 0;
  }

  section:last-of-type {
    padding-bottom: 24px;
  }

  h1 {
    font-size: 28px;
  }

  h2 {
    margin-bottom: 8px;
    font-size: 18px;
  }

  p {
    margin: 4px 0 0;
    color: var(--text-secondary);
  }

  .totals {
    display: flex;
    gap: 48px;
  }

  strong {
    display: block;
    color: var(--text-primary);
    font: 600 32px var(--mono-font);
  }

  .top {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 0 32px;
  }

  .top section {
    padding: 0;
  }

  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 8px 0;
    border-bottom: 1px solid var(--surface-card);
  }

  small {
    display: block;
    color: var(--text-secondary);
    font-size: 12px;
  }

  .count {
    flex: none;
    color: var(--silver-dim);
    font-family: var(--mono-font);
    font-size: 12px;
  }

  a {
    color: var(--accent-text);
    text-decoration: underline;
  }

  form {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }

  input {
    flex: 1;
    min-width: 200px;
    padding: 8px 12px;
    border: 1px solid var(--surface-card-hover);
    border-radius: 8px;
    background: var(--surface-input);
  }

  .action {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    margin-top: 12px;
    padding: 8px 16px;
    border: 1px solid var(--surface-card-hover);
    border-radius: 8px;
    font-weight: 600;
  }

  form .action {
    margin-top: 0;
  }

  .action:hover:not(:disabled) {
    border-color: var(--text-secondary);
  }

  .error {
    color: var(--danger);
  }
</style>
