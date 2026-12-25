<script lang="ts">
  import { Download } from '@lucide/svelte'
  import { unsaved } from './lib/storage'
  import { connectListenBrainz, disconnectListenBrainz, exportRecord, listenBrainz, months, record, sendUnsent, summary } from './lib/plays'

  let plays = $state.raw(record())
  let full = $state(unsaved('record'))
  const totals = $derived(summary(plays))
  const rewind = $derived(months(plays))
  const monthName = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
  const recent = $derived(plays.slice(-50).reverse())

  // A song finishing while this page is open adds to what it shows.
  $effect(() => {
    const update = () => ((plays = record()), (full = unsaved('record')))
    window.addEventListener('record', update)
    return () => window.removeEventListener('record', update)
  })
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
  <p>{plays.length} {plays.length === 1 ? 'play' : 'plays'} • Kept in this browser only</p>
  {#if full}<p class="error" role="alert">This browser isn't saving new plays. Export them before you close this page.</p>{/if}
</header>

{#if plays.length}
  <section class="totals">
    <div>
      <p class="counter" aria-label="{totals.minutes} minutes">
        {#each String(totals.minutes) as digit, index (index)}<span aria-hidden="true">{digit}</span>{/each}
        <small aria-hidden="true">MIN</small>
      </p>
      <p>of listening</p>
    </div>
    <div class="stat"><strong>{totals.plays}</strong>full plays</div>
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

  {#if rewind.length}
    <section>
      <h2>Rewind</h2>
      <ul class="rewind">
        {#each rewind as month (month.month)}
          <li>
            <p class="eyebrow">{monthName.format(month.month)}</p>
            <strong>{month.minutes} min</strong>
            <p>{month.plays} full {month.plays === 1 ? 'play' : 'plays'}</p>
            {#if month.artists[0]?.[0]}<p>Top artist: {month.artists[0][0]}</p>{/if}
            <p>Top song: {month.songs[0][0]}</p>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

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
    <button class="pill" onclick={download}><Download size={16} />Export</button>
  </section>
{:else}
  <p class="status">Songs you play show up here.</p>
{/if}

<section>
  <h2>ListenBrainz</h2>
  {#if account}
    <p>Sending your plays as {account.user}.</p>
    <button
      class="pill"
      onclick={() => {
        disconnectListenBrainz()
        account = null
      }}>Disconnect</button
    >
  {:else}
    <p>Paste your user token from <a href="https://listenbrainz.org/settings/" target="_blank" rel="noreferrer">your ListenBrainz settings</a> to send your plays there.</p>
    <form onsubmit={connect}>
      <input type="password" aria-label="ListenBrainz user token" placeholder="User token" autocomplete="off" bind:value={token} required />
      <button class="pill primary" disabled={busy}>{busy ? 'Connecting…' : 'Connect'}</button>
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
    flex-wrap: wrap;
    gap: 32px 64px;
    align-items: end;
  }

  .counter {
    display: flex;
    align-items: end;
  }

  .counter span {
    padding: 6px 10px;
    border: 1px solid var(--surface-elevated);
    background: var(--surface-card);
    color: var(--text-primary);
    font: 600 32px var(--mono-font);
  }

  .counter span:first-of-type {
    border-radius: 8px 0 0 8px;
  }

  .counter span:last-of-type {
    border-radius: 0 8px 8px 0;
  }

  .counter small {
    margin-left: 8px;
    font: 600 14px var(--mono-font);
  }

  .stat {
    padding-left: 24px;
    border-left: 2px solid var(--surface-card-hover);
    color: var(--text-secondary);
  }

  .stat strong {
    display: block;
    color: var(--text-primary);
    font: 600 28px var(--display-font);
  }

  .top {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 0 32px;
  }

  .top section {
    padding: 0;
  }

  .rewind {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rewind li {
    display: block;
    padding: 16px;
    border: 1px solid var(--surface-elevated);
    border-radius: 12px;
    background: var(--surface-card);
  }

  .rewind strong {
    display: block;
    margin-top: 8px;
    font: 600 28px var(--display-font);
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
    padding: 8px 16px;
    border: 1px solid var(--surface-elevated);
    border-radius: 999px;
    background: var(--surface-input);
  }

  section > .pill {
    margin-top: 12px;
  }

  .error {
    color: var(--danger);
  }
</style>
