"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { arrangePost } from "@/app/admin/draft-actions";
import { savePost, type PostFormState } from "@/app/admin/post-actions";
import type { AdminPost, ProductChoice } from "@/lib/admin-posts";
import ImageUrlField from "@/components/ImageUrlField";
import { fixPost } from "@/lib/post-fixer";
import { PREVIEW_CHANNEL, type LiveEdit } from "@/components/admin/LivePostArticle";
import PhotoInsertButton from "@/components/PhotoInsertButton";
import { CATEGORY_LABELS } from "@/lib/categories";
import { CopyCheckButton, DraftAgent } from "@/components/DraftAgent";
import { HANDS_ON_MARK, POST_TEMPLATE, PUBLISH_CHECKS, SOURCES_TEMPLATE, aiPhrases, checkSources, parseSources, uncitedParagraphs } from "@/lib/sources";

const start: PostFormState = { errors: {}, message: "" };
const inputClass = "min-h-12 w-full rounded-xl border-[1.5px] border-floor bg-background px-4 focus:border-eucalyptus focus:bg-white";

type Choice = { id: number; name: string; status: string };

// Turns a saved date into the format the date box needs, in YOUR time zone
function toLocalInput(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// plan = started from "This month": the title and category are filled in, and saving links the two
type PlanStart = { id: number; title: string; category: string; notes?: string };

export default function PostForm({ post, items, plan, products = [] }: { post?: AdminPost; items: Choice[]; plan?: PlanStart; products?: ProductChoice[] }) {
  const [state, formAction, pending] = useActionState(savePost, start);
  const v = state.values ?? {
    title: post?.title ?? plan?.title ?? "",
    slug: post?.slug ?? "",
    category: post?.category ?? plan?.category ?? "style",
    sources: post?.sources ?? "",
    summary: post?.summary ?? "",
    body: post?.body ?? "",
    status: post?.status ?? "draft",
    publish_at: post?.publish_at ? new Date(post.publish_at).toISOString() : "",
    image_url: post?.image_url ?? "",
    product_id: post?.product_id ? String(post.product_id) : "",
  };
  const picked = state.itemIds ?? post?.item_ids ?? [];

  return (
    <Body key={state.attempt ?? 0} v={v} e={state.errors} picked={picked} items={items} products={products}
      message={state.message} formAction={formAction} pending={pending} postId={post?.id}
      checks={state.checks ?? []} planId={state.planId ?? plan?.id ?? null} planNotes={plan?.notes ?? ""} />
  );
}

type BodyProps = {
  v: Record<string, string>;
  e: Record<string, string>;
  picked: number[];
  items: Choice[];
  products: ProductChoice[];
  message: string;
  formAction: (formData: FormData) => void;
  pending: boolean;
  postId?: number;
  checks: string[];
  planId: number | null;
  planNotes: string;
};

function Body({ v, e, picked, items, products, message, formAction, pending, postId, checks, planId, planNotes }: BodyProps) {
  const [localDate, setLocalDate] = useState(toLocalInput(v.publish_at || null));
  const [order, setOrder] = useState<number[]>(picked); // ticked items, in the order you ticked them
  // The post text and sources boxes stay "uncontrolled" (the photo button types into them),
  // so the live source check reads them whenever anything in the form changes.
  const [text, setText] = useState({ body: v.body ?? "", sources: v.sources ?? "" });
  // "Fix my text": what it changed, and what was there before (for Undo)
  const [fixed, setFixed] = useState<{ changes: string[]; before: { body: string; sources: string } } | null>(null);
  const [arranging, startArranging] = useTransition();
  // The Preview tab (if open) redraws the post live from these boxes: see components/admin/LivePostArticle.tsx
  const channel = useRef<BroadcastChannel | null>(null);
  // the cover picture as it is now: a photo you just uploaded and cropped (not saved yet), or the pasted link
  const coverNow = () => {
    const field = (n: string) => (document.querySelector(`input[name="${n}"]`) as HTMLInputElement | null)?.value ?? "";
    const value = field("image_url_upload") || field("image_url");
    return /^(https:\/\/|\/api\/images\/|data:image\/)/.test(value) ? value : "";
  };
  const sendToPreview = () => {
    if (!postId || !channel.current) return;
    const box = (id: string) => (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? "";
    const edit: LiveEdit = { type: "edit", id: postId, title: box("title"), summary: box("summary"), body: box("body"), sources: box("sources"), category: box("category"), image_url: coverNow(), product_id: box("product_id") };
    channel.current.postMessage(edit);
  };
  useEffect(() => {
    if (!postId || typeof BroadcastChannel === "undefined") return;
    const c = new BroadcastChannel(PREVIEW_CHANNEL);
    channel.current = c;
    c.onmessage = (e: MessageEvent<{ type: string; id: number }>) => { if (e.data?.type === "hello" && e.data.id === postId) sendToPreview(); };
    // uploading and cropping a cover doesn't count as typing, so check the cover once a second too
    let lastCover = coverNow();
    const timer = setInterval(() => {
      const now = coverNow();
      if (now !== lastCover) { lastCover = now; sendToPreview(); }
    }, 1000);
    return () => { clearInterval(timer); c.close(); channel.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);
  const readBoxes = () => {
    const box = (id: string) => (document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? "";
    setText({ body: box("body"), sources: box("sources") });
    sendToPreview();
  };

  // Tidy pasted notes and links into the post format (lib/post-fixer.ts). Your words aren't changed.
  function fixText() {
    const body = document.getElementById("body") as HTMLTextAreaElement;
    const sources = document.getElementById("sources") as HTMLTextAreaElement;
    if (!body.value.trim()) { setFixed({ changes: ["Paste your notes and links into the Post text box first."], before: { body: "", sources: sources.value } }); return; }
    const before = { body: body.value, sources: sources.value };
    const result = fixPost(body.value, sources.value);
    body.value = result.body;
    sources.value = result.sources;
    readBoxes();
    const changes = result.changes;
    setFixed({ changes, before });
    // Step 2: headings, numbered steps and where the source numbers go, like the site's posts
    startArranging(async () => {
      const r = await arrangePost(result.body);
      if (body.value !== result.body) return; // you typed in the meantime: leave your text alone
      if (r.body) {
        body.value = r.body;
        readBoxes();
        setFixed({ changes: ["Arranged it like the site's posts: an opening, ## headings, numbered steps (1. 2. 3.) and source numbers after each sentence.", ...changes], before });
      } else {
        setFixed({ changes: [...(changes.length ? changes : ["Nothing needed fixing."]), r.error ?? "Couldn't arrange the layout."], before });
      }
    });
  }
  function undoFix() {
    if (!fixed) return;
    (document.getElementById("body") as HTMLTextAreaElement).value = fixed.before.body;
    (document.getElementById("sources") as HTMLTextAreaElement).value = fixed.before.sources;
    readBoxes();
    setFixed(null);
  }

  function toggle(id: number) {
    setOrder((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));
  }

  // Fill empty boxes with the outline; asks first if you already wrote something
  function fillTemplate() {
    const body = document.getElementById("body") as HTMLTextAreaElement;
    const sources = document.getElementById("sources") as HTMLTextAreaElement;
    if ((body.value.trim() || sources.value.trim()) && !window.confirm("Replace what's in the post text and sources with the template?")) return;
    body.value = POST_TEMPLATE;
    sources.value = SOURCES_TEMPLATE;
    readBoxes();
    body.focus();
    body.setSelectionRange(0, 0);
  }

  return (
    <form action={formAction} onInput={readBoxes} className="grid gap-5 rounded-3xl bg-white p-5 md:p-7">
      {postId && <input type="hidden" name="id" value={postId} />}
      {planId && <input type="hidden" name="plan_id" value={planId} />}

      <Field label="Title" name="title" error={e.title}>
        <input id="title" name="title" defaultValue={v.title} className={inputClass} />
      </Field>

      <Field label="Link name (leave empty to make one from the title)" name="slug" error={e.slug}>
        <input id="slug" name="slug" defaultValue={v.slug} placeholder="black-boots-for-winter" className={inputClass} />
      </Field>

      <Field label="Category" name="category" error={e.category}>
        <select id="category" name="category" defaultValue={v.category} className={inputClass}>
          {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </Field>

      <Field label="Summary (shows on the cards, 1–2 sentences)" name="summary" error={e.summary}>
        <textarea id="summary" name="summary" defaultValue={v.summary} rows={2} className={`${inputClass} py-3`} />
      </Field>

      <ImageUrlField
        name="image_url"
        label="Cover picture (optional)"
        hint="Paste the picture's web address (right-click a picture → Copy image address). Shows on the post's card (blog list, home page) and in the picture card beside the title. Change it any time. Leave empty to use the category drawing."
        allowUpload
        defaultValue={v.image_url ?? ""}
        error={e.image_url}
      />

      <DraftAgent defaultNotes={planNotes} onFilled={readBoxes} />

      <Field label="Post text" name="body" error={e.body}>
        <div className="grid gap-1 rounded-xl bg-wall p-3 text-xs leading-relaxed" id="body-help">
          <p><b>Fix my text:</b> paste your notes with their links (and a &ldquo;Sources:&rdquo; list if you have one), then click it. It arranges it like the site&rsquo;s posts: an opening, ## headings, numbered steps (1. 2. 3.) and source numbers like [1] after each sentence, with the links moved into the Sources box. YouTube and picture links become a video or photo. Leftover marks like *stars*, a stray / or !!! are removed (it tells you what each was for). Your sentences stay word for word. You can undo it.</p>
          <p><b>A blank line</b> starts a new paragraph.</p>
          <p><b>1. Short step title</b> on its own line (no full stop) gets the yellow number circle. Put its text under it, after a blank line.</p>
          <p><b>**words**</b> makes them bold, like a money amount: **$5,050**.</p>
          <p><b>- item</b> at the start of a line makes a bullet point with a yellow dot. Put each bullet on its own line.</p>
          <p><b>## My subheading</b> on its own line makes a subheading.</p>
          <p><b>[words to click](https://link)</b> makes a link. Use <b>/blog/post-name</b> for your own posts.</p>
          <p><b>![what the picture shows](https://picture-link)</b> on its own line adds a picture. Or click <b>Add photo</b> below to upload one from your computer: it goes where your cursor is.</p>
          <p><b>A YouTube link</b> (like https://youtu.be/…) on its own line adds the video. Readers click play, and each play counts as a view on your channel. For a caption: <b>![what the video shows](YouTube link)</b>.</p>
          <p><b>Related: [How to organise your room](/blog/post-name)</b> on its own line adds a highlighted &ldquo;Related&rdquo; box.</p>
          <p><b>[1]</b> right after a sentence points to source 1 in the Sources box below. It shows as a small clickable number.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={fillTemplate}
            className="min-h-11 rounded-full border-[1.5px] border-ink px-5 text-sm font-semibold hover:bg-ink hover:text-white transition-colors">
            📝 Use the post template
          </button>
          <button type="button" onClick={fixText} disabled={arranging}
            className="min-h-11 rounded-full bg-eucalyptus px-5 text-sm font-semibold text-white hover:bg-ink disabled:opacity-60 transition-colors">
            {arranging ? "Arranging…" : "Fix my text"}
          </button>
          <PhotoInsertButton textareaId="body" />
        </div>
        <textarea id="body" name="body" defaultValue={v.body} rows={14} aria-describedby="body-help" className={`${inputClass} py-3 font-mono text-sm`} />
        {fixed && (
          <div aria-live="polite" className="grid gap-2 rounded-2xl bg-wall p-4 text-sm">
            <p className="font-semibold">{arranging ? "Links fixed. Now arranging the headings and numbered steps (about 20 seconds)…" : "Fixed. Check the Post text and Sources boxes, then Save:"}</p>
            <ul className="grid list-disc gap-1 pl-5">
              {fixed.changes.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={undoFix} disabled={arranging} className="font-semibold underline underline-offset-4 hover:text-brick-text">Undo the fix</button>
              <button type="button" onClick={() => setFixed(null)} className="underline underline-offset-4">Close</button>
            </div>
          </div>
        )}
      </Field>

      <Field label="Sources (one per line, in the order of their numbers)" name="sources" error={e.sources}>
        <div className="grid gap-1 rounded-xl bg-wall p-3 text-xs leading-relaxed" id="sources-help">
          <p>Write each source as <b>Name | https://link</b>. Line 1 is [1], line 2 is [2], and so on.</p>
          <p>Use: the <b>brand&rsquo;s own site</b> (materials, sizes, heel height), the <b>retailer listing</b> (price range, colors, ratings), a <b>well-known fashion magazine</b> (style tips and trends), or <b>your own testing</b>.</p>
          <p>Your own testing has no link: <b>Quality Hunt hands-on: wore them for 2 weeks</b></p>
        </div>
        <textarea id="sources" name="sources" defaultValue={v.sources} rows={5} aria-describedby="sources-help"
          placeholder={"Sam Edelman – Sylvia boot product page | https://www.samedelman.com/…\nQuality Hunt hands-on: wore them for 2 weeks"}
          className={`${inputClass} py-3 font-mono text-sm`} />
      </Field>

      <SourceCheck body={text.body} sources={text.sources} />
      <CopyCheckButton />

      <fieldset className="grid gap-2 rounded-2xl bg-background p-4">
        <legend className="float-left mb-1 text-sm font-semibold">Finds in this post (tick them in the order you want)</legend>
        {items.length === 0 && <p className="text-sm">No items yet. Add some under Items first.</p>}
        {items.map((item) => {
          const place = order.indexOf(item.id);
          return (
            <label key={item.id} className="flex items-center gap-2">
              <input type="checkbox" checked={place !== -1} onChange={() => toggle(item.id)} />
              {item.name}
              {place !== -1 && <span className="text-sm text-eucalyptus">#{place + 1}</span>}
              {item.status === "draft" && <span className="text-sm text-brick-text">(draft: hidden from visitors)</span>}
            </label>
          );
        })}
        {/* What actually gets sent, in your order */}
        {order.map((id) => (
          <input key={id} type="hidden" name="item_ids" value={id} />
        ))}
      </fieldset>

      <ProductPick products={products} value={v.product_id ?? ""} error={e.product_id} />

      <fieldset className="grid gap-2 rounded-2xl bg-background p-4">
        <legend className="float-left mb-1 text-sm font-semibold">Status</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="status" value="draft" defaultChecked={v.status !== "published"} /> Draft (only you can see it)
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="status" value="published" defaultChecked={v.status === "published"} /> Published
        </label>
      </fieldset>

      {/* Needed to publish (checked on the server too). A draft can be saved without it. */}
      <fieldset className="grid gap-2 rounded-2xl bg-mustard-soft/50 p-4">
        <legend className="float-left mb-1 text-sm font-semibold">Before you publish: fact checklist (all boxes needed to publish)</legend>
        {PUBLISH_CHECKS.map((line, i) => (
          <label key={i} className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="check" value={i} defaultChecked={checks.includes(String(i))} className="mt-1" />
            {line}
          </label>
        ))}
        {e.checks && <p className="text-sm text-brick-text">{e.checks}</p>}
      </fieldset>

      <Field label="Show it from (leave empty for right away)" name="publish_at_local" error={e.publish_at}>
        <input id="publish_at_local" type="datetime-local" value={localDate} onChange={(ev) => setLocalDate(ev.target.value)} className={inputClass} />
      </Field>
      <input type="hidden" name="publish_at" value={localDate ? new Date(localDate).toISOString() : ""} />

      {message && <p role="alert" className="font-semibold text-brick-text">{message}</p>}

      <button type="submit" disabled={pending}
        className="min-h-12 justify-self-start rounded-full bg-eucalyptus px-8 font-semibold text-white hover:bg-ink disabled:opacity-60 transition-colors">
        {pending ? "Saving…" : "Save post"}
      </button>
    </form>
  );
}

// A live report under the Sources box: what's missing before this post can be published
// Which product or affiliate link this post shows in its yellow box, its side card and the navbar button
function ProductPick({ products, value, error }: { products: ProductChoice[]; value: string; error?: string }) {
  const site = products.find((p) => p.spotlight && p.status === "published");
  const shop = (p: ProductChoice) => (p.shop === "other" ? p.store_name || "other shop" : p.shop === "amazon" ? "Amazon" : p.shop === "etsy" ? "Etsy" : "Gumroad");
  return (
    <div className="grid gap-2 rounded-2xl bg-mustard-soft/50 p-4">
      <label htmlFor="product_id" className="text-sm font-semibold">Yellow box for this post (also the small card beside &ldquo;Save it for later&rdquo;)</label>
      <select id="product_id" name="product_id" defaultValue={value} className={inputClass}>
        <option value="">Same as the rest of the site{site ? ` (now: ${site.name})` : " (now: the free gift list)"}</option>
        {products.map((p) => (
          <option key={p.id} value={p.id}>{p.name} · {shop(p)}{p.status !== "published" ? " (draft: won't show until published)" : ""}</option>
        ))}
      </select>
      <p className="text-xs">
        Pick a product that fits this post, like an Amazon find for a home post or your money planner for a money post.
        Add new ones under <a href="/admin/products" target="_blank" className="underline">Products &amp; links<span className="sr-only"> (opens in a new tab)</span></a>.
      </p>
      {error && <p className="text-sm text-brick-text">{error}</p>}
    </div>
  );
}

function SourceCheck({ body, sources }: { body: string; sources: string }) {
  if (!body.trim() && !sources.trim()) return null;
  const problems = checkSources(body, sources);
  const bare = uncitedParagraphs(body);
  const count = parseSources(sources).sources.length;
  if (body.includes(HANDS_ON_MARK)) problems.push(`Replace the "${HANDS_ON_MARK}" line with what you really noticed, or delete it.`);
  const robotic = aiPhrases(body);
  const ok = problems.length === 0;

  return (
    <div aria-live="polite" className={`grid gap-2 rounded-2xl p-4 text-sm ${ok ? "bg-wall" : "bg-brick/10"}`}>
      <p className="font-semibold">
        {ok ? `✓ Sources look good: ${count} source${count === 1 ? "" : "s"}, all used in the text.` : "Source check: fix these before publishing"}
      </p>
      {!ok && (
        <ul className="grid list-disc gap-1 pl-5">
          {problems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
      {robotic.length > 0 && (
        <p>Sounds a bit machine-made: <b>{robotic.join(", ")}</b>. Say it the way you&rsquo;d say it to a friend.</p>
      )}
      {bare.length > 0 && (
        <details>
          <summary className="cursor-pointer font-medium">
            {bare.length} paragraph{bare.length === 1 ? " has" : "s have"} no source number. Check that {bare.length === 1 ? "it doesn't" : "they don't"} state a fact or tip.
          </summary>
          <ul className="mt-2 grid list-disc gap-1 pl-5 text-ink/80">
            {bare.map((p) => <li key={p}>&ldquo;{p.length > 110 ? `${p.slice(0, 110)}…` : p}&rdquo;</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <label htmlFor={name} className="text-sm font-semibold">{label}</label>
      {children}
      {error && <p className="text-sm text-brick-text">{error}</p>}
    </div>
  );
}
