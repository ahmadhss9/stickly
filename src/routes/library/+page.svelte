<script lang="ts">
  import { listen } from "@tauri-apps/api/event";
  import { onMount } from "svelte";
  import Icon, { type IconName } from "$lib/components/ui/Icon.svelte";
  import * as api from "$lib/api/library";
  import { COLORS, resolveColor } from "$lib/theme/colors";
  import "./library.css";

  type View = "all" | "pinned" | "archived" | "trashed" | "collection";
  type Sort = "recent" | "oldest" | "title";

  const sections: { key: View; label: string; icon: IconName }[] = [
    { key: "all", label: "All notes", icon: "layers" },
    { key: "pinned", label: "Pinned", icon: "pin" },
    { key: "archived", label: "Archive", icon: "archive" },
    { key: "trashed", label: "Trash", icon: "trash" },
  ];
  const quickColors = ["butter", "blush", "sage", "mist", "lavender"] as const;
  const date = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });

  let notes = $state<api.LibraryNote[]>([]);
  let view = $state<View>("all");
  let collection = $state("");
  let query = $state("");
  let sort = $state<Sort>("recent");
  let layout = $state<"grid" | "list">("grid");
  let menu = $state<string | null>(null);
  let loaded = $state(false);
  let busy = $state(false);
  let error = $state("");
  let search = $state<HTMLInputElement>();
  let dialog = $state<HTMLDialogElement>();
  let dialogNote = $state<api.LibraryNote>();
  let dialogMode = $state<"label" | "purge">("label");
  let label = $state("");
  let request = 0;

  const active = $derived(notes.filter((note) => note.status === "active"));
  const collections = $derived([...new Set(active.map((note) => note.collection).filter(Boolean))].sort());
  const counts = $derived({
    all: active.length,
    pinned: active.filter((note) => note.pinned).length,
    archived: notes.filter((note) => note.status === "archived").length,
    trashed: notes.filter((note) => note.status === "trashed").length,
    collection: active.filter((note) => note.collection === collection).length,
  });
  const title = $derived(view === "collection" ? collection : sections.find((section) => section.key === view)?.label);
  const filtered = $derived.by(() => {
    const needle = query.trim().toLocaleLowerCase();
    return notes.filter((note) => {
      const matches = view === "archived" || view === "trashed"
        ? note.status === view
        : note.status === "active" && (view !== "pinned" || note.pinned)
          && (view !== "collection" || note.collection === collection);
      return matches && (!needle || (note.text + " " + note.collection).toLocaleLowerCase().includes(needle));
    }).sort((a, b) => {
      if (sort === "title") return heading(a).localeCompare(heading(b));
      return sort === "oldest" ? a.updated_at - b.updated_at : b.updated_at - a.updated_at;
    });
  });
  const pinned = $derived(view === "all" ? filtered.filter((note) => note.pinned) : []);
  const remaining = $derived(view === "all" ? filtered.filter((note) => !note.pinned) : filtered);

  function heading(note: api.LibraryNote) {
    return note.text.trim().split(/\r?\n/, 1)[0]?.replace(/^\s*(?:#{1,6}\s+|- \[[ xX]\]\s*)/, "") || "Untitled note";
  }

  function excerpt(note: api.LibraryNote) {
    return note.text.trim().split(/\r?\n/).slice(1).filter((line) => line.trim()).slice(0, 5);
  }

  async function refresh() {
    const version = ++request;
    try {
      const entries = await api.listNotes();
      if (version === request) {
        notes = entries;
        loaded = true;
      }
    } catch (failure) {
      if (version === request) error = String(failure);
    }
  }

  onMount(() => {
    let dead = false;
    let unlisten: (() => void) | undefined;
    void listen("library-changed", () => void refresh()).then((off) => {
      if (dead) off();
      else unlisten = off;
      return refresh();
    }).catch((failure) => { error = String(failure); });
    const saved = localStorage.getItem("stickly-library-layout");
    if (saved === "list") layout = saved;
    return () => {
      dead = true;
      unlisten?.();
    };
  });

  function switchView(next: View, name = "") {
    view = next;
    collection = name;
    query = "";
    menu = null;
  }

  async function run(action: () => Promise<void>): Promise<boolean> {
    if (busy) return false;
    busy = true;
    error = "";
    menu = null;
    try {
      await action();
      return true;
    } catch (failure) {
      error = String(failure);
      return false;
    } finally {
      busy = false;
    }
  }

  function create(color?: string) {
    const name = view === "collection" ? collection : undefined;
    if (view !== "all" && view !== "collection") switchView("all");
    void run(() => api.createNote(color, name));
  }

  function setLayout(next: "grid" | "list") {
    layout = next;
    localStorage.setItem("stickly-library-layout", next);
  }

  function showDialog(note: api.LibraryNote, mode: "label" | "purge") {
    dialogNote = note;
    dialogMode = mode;
    label = note.collection;
    menu = null;
    dialog?.showModal();
  }

  async function submitDialog(event: SubmitEvent) {
    event.preventDefault();
    if (!dialogNote) return;
    const id = dialogNote.id;
    const change: api.Change = dialogMode === "label" ? { kind: "label", collection: label } : { kind: "purge" };
    if (await run(() => api.changeNote(id, change))) dialog?.close();
  }

  function shortcuts(event: KeyboardEvent) {
    if (dialog?.open) return;
    if (event.key === "Escape") menu = null;
    if (!event.ctrlKey || event.altKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === "k" || key === "n") event.preventDefault();
    if (key === "k") search?.focus();
    if (key === "n") create();
  }
</script>

<svelte:head><title>Stickly · Note library</title></svelte:head>
<svelte:window onkeydown={shortcuts} />

{#snippet card(note: api.LibraryNote)}
  {@const palette = COLORS[resolveColor(note.color)]}
  <article class="paper" style:--paper={palette.body} style:--band={palette.bar} style:--ink={palette.ink}>
    <div class="paper-bar">
      <span>{#if note.pinned}<Icon name="pin" size={13} />{/if}{note.collection || palette.label}</span>
      <button class="paper-more" title="Actions for {heading(note)}" aria-label="Actions for {heading(note)}" aria-expanded={menu === note.id}
        onclick={() => (menu = menu === note.id ? null : note.id)}><Icon name="ellipsis" size={19} /></button>
    </div>
    {#if menu === note.id}
      <div class="actions">
        {#if note.status === "trashed"}
          <button onclick={() => run(() => api.changeNote(note.id, { kind: "move", status: "active" }))}><Icon name="rotate-ccw" /> Restore</button>
          <button class="danger" onclick={() => showDialog(note, "purge")}><Icon name="trash" /> Delete permanently</button>
        {:else}
          <button onclick={() => run(() => api.openNote(note.id))}><Icon name="popout" /> Open sticky note</button>
          {#if note.status === "active"}
            <button onclick={() => run(() => api.changeNote(note.id, { kind: "pin", pinned: !note.pinned }))}><Icon name="pin" /> {note.pinned ? "Unpin" : "Pin to top"}</button>
          {/if}
          <button onclick={() => showDialog(note, "label")}><Icon name="tag" /> Set collection</button>
          <button onclick={() => run(() => api.changeNote(note.id, { kind: "move", status: note.status === "active" ? "archived" : "active" }))}><Icon name={note.status === "active" ? "archive" : "rotate-ccw"} /> {note.status === "active" ? "Archive" : "Unarchive"}</button>
          <button class="danger" onclick={() => run(() => api.changeNote(note.id, { kind: "move", status: "trashed" }))}><Icon name="trash" /> Move to Trash</button>
        {/if}
      </div>
    {/if}
    <button class="paper-body" disabled={note.status === "trashed" || busy}
      aria-label="Open {heading(note)} in a sticky note window" onclick={() => run(() => api.openNote(note.id))}>
      <strong>{heading(note)}</strong>
      <div class="excerpt">
        {#each excerpt(note) as line}
          {@const item = /^\s*-?\s*\[([ xX])\]\s*(.*)$/.exec(line)}
          {#if item}
            <div class:done={item[1] !== " "}><span class="box">{#if item[1] !== " "}<Icon name="check" size={11} />{/if}</span><span>{item[2]}</span></div>
          {:else}
            <div>{line}</div>
          {/if}
        {/each}
      </div>
      <span class="paper-foot">{note.updated_at ? date.format(note.updated_at * 1000) : ""}<Icon name="popout" size={15} /></span>
    </button>
  </article>
{/snippet}

<div class="desk">
  <div class="library">
    <aside class="sidebar" aria-label="Library navigation">
      <div class="brand"><img class="mark" src="/favicon.png" width="39" height="39" alt="" /><strong>Stickly</strong></div>
      <button class="new" disabled={busy} onclick={() => create()}><Icon name="plus" size={18} /> New note</button>
      <nav>
        {#each sections as section}
          <button class:current={view === section.key} aria-current={view === section.key ? "page" : undefined} onclick={() => switchView(section.key)}>
            <Icon name={section.icon} size={17} /><span>{section.label}</span><small>{counts[section.key]}</small>
          </button>
        {/each}
        {#if collections.length}
          <h2>Collections</h2>
          {#each collections as name (name)}
            <button class:current={view === "collection" && collection === name} onclick={() => switchView("collection", name)}>
              <Icon name="tag" size={16} /><span>{name}</span>
            </button>
          {/each}
        {/if}
      </nav>
      <div class="sidebar-footer">
        <button class="settings" onclick={() => run(api.settings)}><Icon name="settings" size={17} /> Settings</button>
        <div class="credit">
          <span>Made by:</span>
          <button class="author" onclick={() => run(api.openAuthorProfile)} title="Ahmad Hassan on GitHub">
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
              <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.49c-2.23.49-2.7-.95-2.7-.95-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.82 1.23.82.71 1.22 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.58.82-2.14-.08-.2-.35-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.43 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.14 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.22c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
            </svg>
            Ahmad Hassan
          </button>
        </div>
      </div>
    </aside>

    <main>
      <div class="top">
        <label class="search">
          <Icon name="search" size={18} />
          <input bind:this={search} bind:value={query} type="search" placeholder="Search notes…" aria-label="Search notes" />
          <kbd>Ctrl K</kbd>
        </label>
        <div class="toggle" aria-label="Note layout">
          <button class:current={layout === "grid"} aria-pressed={layout === "grid"} aria-label="Grid layout" title="Grid layout" onclick={() => setLayout("grid")}><Icon name="grid" size={17} /></button>
          <button class:current={layout === "list"} aria-pressed={layout === "list"} aria-label="List layout" title="List layout" onclick={() => setLayout("list")}><Icon name="list" size={18} /></button>
        </div>
      </div>
      <div class="board">
        <header>
          <div><h1>{title}</h1><p>{counts[view]} {counts[view] === 1 ? "note" : "notes"}</p></div>
          <label class="sort" aria-label="Sort by"><Icon name="sort" size={17} />
            <select bind:value={sort} aria-label="Sort notes">
              <option value="recent">Recently edited</option>
              <option value="oldest">Oldest edited</option>
              <option value="title">Title A–Z</option>
            </select>
          </label>
        </header>
        {#if error}
          <div class="error" role="alert">{error} <button onclick={() => { error = ""; void refresh(); }}>Reload notes</button></div>
        {/if}
        {#if !loaded}
          {#if !error}<div class="empty">Loading your notes…</div>{/if}
        {:else if !filtered.length}
          {#if view === "all" && !query}
            <section class="welcome">
              <div class="welcome-copy">
                <h2>A little space for your thoughts.</h2>
                <p>Jot down an idea, make a checklist, or keep a reminder in its own window.</p>
                <button class="new" disabled={busy} onclick={() => create()}><Icon name="plus" size={17} /> Create a note</button>
              </div>
              <div class="paper-stack" aria-hidden="true">
                <div class="sheet mint"></div><div class="sheet pink"></div>
                <div class="sheet sample"><Icon name="checklist" size={21} /><i></i><i></i><i></i></div>
              </div>
            </section>
          {:else}
            <div class="empty">
              <Icon name={query ? "search" : sections.find((section) => section.key === view)?.icon || "tag"} size={25} />
              <strong>{query ? "No matching notes" : "This view is empty"}</strong>
              {#if query}<button onclick={() => (query = "")}>Clear search</button>{/if}
            </div>
          {/if}
        {:else}
          {#if pinned.length}
            <h2 class="group"><Icon name="pin" size={15} /> Pinned</h2>
            <div class="cards" class:list={layout === "list"}>
              {#each pinned as note (note.id)}{@render card(note)}{/each}
            </div>
          {/if}
          {#if pinned.length && remaining.length}<h2 class="group">Other notes</h2>{/if}
          <div class="cards" class:list={layout === "list"}>
            {#each remaining as note (note.id)}{@render card(note)}{/each}
          </div>
        {/if}
      </div>
    </main>
  </div>
  <div class="dock" aria-label="Create a note by color">
    {#each quickColors as name}
      <button disabled={busy} style:--swatch={COLORS[name].body} title="New {COLORS[name].label.toLowerCase()} note"
        aria-label="New {COLORS[name].label.toLowerCase()} note" onclick={() => create(name)}></button>
    {/each}
    <span></span>
    <button disabled={busy} class="dock-new" aria-label="New note" title="New note (Ctrl+N)" onclick={() => create()}><Icon name="plus" size={19} /></button>
  </div>
</div>

<dialog bind:this={dialog}>
  <form onsubmit={submitDialog}>
    <h2>{dialogMode === "label" ? "Set collection" : "Delete permanently?"}</h2>
    {#if dialogMode === "label"}
      <label>Collection name <input bind:value={label} maxlength="40" list="known-collections" placeholder="Leave empty to remove the collection" /></label>
      <datalist id="known-collections">
        {#each collections as name}<option value={name}></option>{/each}
      </datalist>
    {:else}
      <p>“{dialogNote ? heading(dialogNote) : ""}” will be permanently deleted.</p>
    {/if}
    {#if error}<p role="alert" class="danger">{error}</p>{/if}
    <div class="dialog-actions">
      <button type="button" onclick={() => dialog?.close()}>Cancel</button>
      <button type="submit" class="new" disabled={busy}>{dialogMode === "label" ? "Save" : "Delete note"}</button>
    </div>
  </form>
</dialog>
