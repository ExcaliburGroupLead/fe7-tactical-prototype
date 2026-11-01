
// Inspect the actual local image files; unavailable drafts stay explicitly pending.
const sheetImages = [...document.querySelectorAll('.sheet-link img')];
const inspected = new Set();
function refreshAvailability() {
  const available = sheetImages.filter(img => img.dataset.available === 'true').length;
  const done = inspected.size === sheetImages.length;
  document.querySelectorAll('[data-sheet-count]').forEach(el => el.textContent = `${available} / ${sheetImages.length} sheets available`);
  document.querySelectorAll('.character').forEach(section => {
    const imgs = [...section.querySelectorAll('.sheet-link img')];
    const n = imgs.filter(img => img.dataset.available === 'true').length;
    const status = section.querySelector('[data-pack-status]');
    if (status) status.textContent = `${n}/${imgs.length} available · Approval pending`;
  });
  const progress = document.querySelector('[data-collection-progress]');
  if (progress) progress.textContent = !done ? 'Checking local sheet availability…' : available === sheetImages.length ? 'All listed sheets are available for review. Your design approval is pending.' : `${available} of ${sheetImages.length} listed sheets are available. Unfinished sheets are marked below; refresh after new sheets arrive. Your design approval is pending.`;
}
function inspectImage(img, valid) {
  if (inspected.has(img)) return;
  inspected.add(img);
  img.dataset.available = String(valid);
  const link = img.closest('a');
  if (valid) {
    link.querySelector('.open-image').textContent = `Open full image · ${img.naturalWidth} × ${img.naturalHeight} ↗`;
    img.width = img.naturalWidth; img.height = img.naturalHeight;
    img.parentElement.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
  } else {
    link.removeAttribute('href'); link.removeAttribute('target');
    link.setAttribute('aria-disabled', 'true');
    link.setAttribute('aria-label', img.alt + ': not available yet');
    img.hidden = true;
    const note = document.createElement('span'); note.className = 'pending-image';
    note.textContent = 'Sheet not available yet'; img.parentElement.append(note);
    link.querySelector('.open-image').textContent = 'Generation pending';
  }
  refreshAvailability();
}
sheetImages.forEach(img => {
  img.addEventListener('load', () => inspectImage(img, true), {once:true});
  img.addEventListener('error', () => inspectImage(img, false), {once:true});
  img.loading = 'eager';
  if (img.complete) inspectImage(img, img.naturalWidth > 0);
});
refreshAvailability();
