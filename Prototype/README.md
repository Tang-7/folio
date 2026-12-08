# Folio prototype

Open `index.html` in a desktop browser with JavaScript and local storage enabled. Quill is bundled. Manuscripts, edits, and shortcut preferences are saved in the browser used to open Folio. Folio opens the presentation demo on first launch. To reopen it, choose **File → Open manuscript → The Tidemaker — Presentation Demo**. It starts with 13 chapters, 13 threads, and 42 annotations.

## Code structure

| File | Responsibility |
| --- | --- |
| `index.html` | Defines the editor, chapter sidebar, overview tabs, menus, and dialogs. Loads Quill, Analysis, and demo data before the main application script. |
| `app.js` | Initializes Quill and the manuscript library. Manages chapters, text anchors, annotation forms and cards, undo/redo, keyboard shortcuts, the quick guide, and navigation. Computes ordered thread states and renders Timeline and Table. |
| `analysis.js` | Builds summary counts and chapter charts from the shared thread data. Handles chart grouping, zoom, chapter selection, and the chapter detail window. |
| `demo-manuscript.js` | Constructs the presentation manuscript from chapter prose and annotated phrases, including overlapping passages and a thread with two setup–payoff cycles. |
| `style.css` | Styles the writing workspace, resizable sidebars, highlights, timeline markers, charts, dialogs, and tooltips. |
| `guide/` | Local screenshots used by the Quick Guide. |
| `vendor/` | Contains Quill 2.0.3, its core stylesheet, and the bundled license. |

The manuscript stores chapter text as Quill Deltas. Annotated text carries IDs that link to separate records for thread, category, role, and optional details. Folio orders live anchors by chapter and text position. A Setup opens a cycle and a Payoff closes it. A plan on an open cycle makes it Planned. Mention-only threads track appearances without a resolution status. Cards, Timeline, Table, and Analysis read this shared state.

## Try the writing workflow

1. In Chapter 5 of the presentation demo, select **hid the watch**, choose **Annotate**, pick **Broken watch**, and save the default **Mention**. To plant a clue instead, choose **Setup** and optionally enter a planned payoff chapter or range.
2. Hold **Alt** and hover over a highlight to preview its card. **Alt + click** or **right-click → View annotation** opens it for editing. Expand **Related passages** to follow the thread, or choose **Show in Overview** to reveal it in the sidebar.
3. In **Timeline**, click a marker to visit its passage. In **Table**, expand a passage count to choose an occurrence. **Return to Ch. …** takes you back to the editing position before the first jump.
4. In **Analysis**, click a chart column or chapter number to inspect the chapter without moving the editor. Compare counts by category or role, active unresolved threads at chapter end, and setup/payoff activity. Choose **Open chapter** to navigate.

The illustrated Quick Guide opens on first use and is always available from **Help → Quick Guide**. Leave **Don't show automatically again** checked when closing it to remember your preference across visits. Uncheck it to see the guide in a new browser session. Refreshing the same tab does not reopen it.

The default annotation shortcut is **Alt+A**. Toggle highlights with **Alt+Shift+A**. Both shortcuts can be customized under **Tools**.
