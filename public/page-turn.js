// Page turns between pages (see "Page turns" in style.css). Just before
// leaving, the sheet being left gets its own name, so it turns away from
// exactly where it is on screen (even when scrolled), instead of being
// stretched into the next page's sheet. Browsers without cross-document view
// transitions never fire pageswap with a transition, so nothing happens there.
const sheet = document.querySelector(".folder-sheet");

addEventListener("pageswap", (event) => {
  if (!event.viewTransition || !sheet) return;
  const destination = new URL(event.activation?.entry?.url ?? location.href);
  // Going back to the cover, the folder closes over the sheet instead.
  if (/\/(index\.html)?$/.test(destination.pathname)) return;
  sheet.style.viewTransitionName = "old-sheet";
});

// Coming back with the browser's Back button can restore this page as it was;
// give the sheet its normal name again.
addEventListener("pageshow", () => {
  if (sheet) sheet.style.viewTransitionName = "";
});

