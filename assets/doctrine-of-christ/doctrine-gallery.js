/* Select the art visible in the responsive opening, then pass to the shared viewer. */
document.querySelector('.dc-hero-link')?.addEventListener('click', e => {
  const img = e.currentTarget.querySelector('img');
  if (img?.currentSrc) e.currentTarget.href = img.currentSrc;
});
