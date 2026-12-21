/* Match the two artwork-viewer Close controls to the same existing dialog action. */
(function () {
    'use strict';
    const selector = 'dialog.fc-artwork-detail-dialog, dialog.fc-missionary-detail-dialog';
    const shellSelector = '.fc-artwork-detail-shell, .fc-missionary-detail-shell';
    function enhance(dialog) {
        const shell = dialog.querySelector(shellSelector);
        if (!shell || shell.hasAttribute('data-fc-dual-close')) return;
        if (getComputedStyle(dialog).getPropertyValue('--fc-dual-close-ready').trim() !== '1') return;
        const top = shell.querySelector(':scope > .fc-artwork-detail-close, :scope > .fc-missionary-detail-close');
        const media = shell.querySelector(':scope > .fc-artwork-detail-media, :scope > .fc-missionary-detail-media');
        const body = shell.querySelector(':scope > .fc-artwork-detail-body, :scope > .fc-missionary-detail-body');
        if (!top || !media || !body) return;
        const scroll = document.createElement('div');
        scroll.className = 'fc-artwork-viewer-scroll';
        const footer = document.createElement('div');
        footer.className = 'fc-artwork-viewer-close-row';
        const close = document.createElement('button');
        close.className = 'fc-artwork-viewer-close-pill';
        close.type = 'button';
        close.textContent = 'Close';
        close.addEventListener('click', function () { top.click(); });
        footer.append(close);
        top.textContent = '';
        top.setAttribute('aria-label', 'Close artwork details');
        shell.setAttribute('data-fc-dual-close', '');
        shell.insertBefore(scroll, media);
        scroll.append(media, body);
        shell.append(footer);
        // A layout hint derived from decoded media only; dialog actions are unchanged.
        const picture = media.querySelector('img');
        if (picture) {
            function syncArtworkShape() {
                dialog.toggleAttribute('data-fc-artwork-panorama',
                    picture.complete && picture.naturalHeight > 0 &&
                    picture.naturalWidth / picture.naturalHeight >= 2.4);
            }
            picture.addEventListener('load', syncArtworkShape);
            picture.addEventListener('error', syncArtworkShape);
            new MutationObserver(syncArtworkShape).observe(picture,
                {attributes: true, attributeFilter: ['src', 'srcset', 'sizes']});
            syncArtworkShape();
        }
        dialog.addEventListener("close", function () { scroll.scrollTop = 0; });
    }
    function scan() {
        document.querySelectorAll(selector).forEach(enhance);
    }
    function init() {
        scan();
        new MutationObserver(function (changes) {
            for (const change of changes) {
                for (const node of change.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    if (node.matches(selector)) enhance(node);
                    node.querySelectorAll(selector).forEach(enhance);
                    const dialog = node.closest(selector);
                    if (dialog) enhance(dialog);
                }
            }
        }).observe(document.body, {childList: true, subtree: true});
        document.addEventListener('toggle', function (event) {
            if (event.target instanceof HTMLDialogElement && event.target.matches(selector)) enhance(event.target);
        }, true);
        window.addEventListener('load', scan, {once: true});
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
    else init();
}());

