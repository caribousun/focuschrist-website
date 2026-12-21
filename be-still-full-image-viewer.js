(function () {
    'use strict';

    // Shared by the full-size viewer and the original Art gallery Save action.
    window.fcArtworkDownloadFilename = function (title, src) {
        const extension = new URL(src, document.baseURI).pathname.match(/\.(avif|gif|jpe?g|png|webp)$/i);
        if (!extension) return 'Artwork';
        let name = String(title || 'Artwork').normalize('NFC')
            .replace(/[<>:"/\\|?*\u0000-\u001f\u007f-\u009f]/g, ' ')
            .replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '');
        if (!name || /^\.+$/.test(name)) name = 'Artwork';
        if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) name = 'Artwork ' + name;
        const points = Array.from(name);
        while (new TextEncoder().encode(points.join('')).length > 180) points.pop();
        name = points.join('').replace(/[. ]+$/g, '') || 'Artwork';
        return name + '.' + extension[1].toLowerCase();
    };

    if (typeof HTMLDialogElement === 'undefined') return;

    const dialog = document.createElement('dialog');
    dialog.className = 'fc-full-image-viewer';
    dialog.setAttribute('aria-label', 'Full-size artwork');
    dialog.innerHTML = '<button class="fc-full-image-corner-x" type="button" aria-label="Close full-size artwork (X)"><span aria-hidden="true">×</span></button><div class="fc-full-image-stage"><img alt=""></div><div class="fc-full-image-tools"><label class="fc-full-image-version" hidden>Image version <select aria-label="Image version"></select></label><a class="fc-full-image-download" download hidden>Download image</a></div><button class="fc-full-image-close" type="button" aria-label="Close full-size image">Close</button>';
    document.body.appendChild(dialog);

    const stage = dialog.querySelector('.fc-full-image-stage');
    const image = dialog.querySelector('img');
    const closeButton = dialog.querySelector('.fc-full-image-close');
    const cornerClose = dialog.querySelector('.fc-full-image-corner-x');
    const versionLabel = dialog.querySelector('.fc-full-image-version');
    const versionSelect = dialog.querySelector('select');
    const download = dialog.querySelector('.fc-full-image-download');
    let returnFocus = null;
    let versions = [];
    let currentTitle = 'Artwork';
    let artworkOffset = 0;

    function clearCornerClearance() {
        artworkOffset = 0;
        dialog.classList.remove('fc-full-image-clearance-scroll');
        dialog.style.removeProperty('--fc-full-image-art-offset');
        dialog.style.removeProperty('--fc-full-image-tools-offset');
    }

    function keepCornerClear() {
        if (!dialog.open || !image.complete || !image.naturalWidth) return;
        const gap = 12;
        const stageBounds = stage.getBoundingClientRect();
        const imageBounds = image.getBoundingClientRect();
        const buttonBounds = cornerClose.getBoundingClientRect();
        const nativeTop = imageBounds.top - stageBounds.top - artworkOffset;
        const edge = window.getComputedStyle(cornerClose).top;
        const cornerBottom = (parseFloat(edge) || 16) + buttonBounds.height;
        artworkOffset = imageBounds.right + gap <= buttonBounds.left
            ? 0
            : Math.max(0, Math.ceil(cornerBottom + gap - nativeTop));
        const toolsOffset = artworkOffset
            ? Math.max(0, Math.ceil(nativeTop + imageBounds.height + artworkOffset + gap - stageBounds.height))
            : 0;
        dialog.style.setProperty('--fc-full-image-art-offset', artworkOffset + 'px');
        dialog.style.setProperty('--fc-full-image-tools-offset', toolsOffset + 'px');
        dialog.classList.toggle('fc-full-image-clearance-scroll', toolsOffset > 0);
        if (toolsOffset && !dialog.scrollTop && document.activeElement === closeButton
            && closeButton.getBoundingClientRect().bottom > dialog.getBoundingClientRect().bottom) {
            cornerClose.focus({ preventScroll: true });
        }
    }

    image.addEventListener('load', keepCornerClear);
    window.addEventListener('resize', keepCornerClear, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
        const clearanceObserver = new ResizeObserver(keepCornerClear);
        clearanceObserver.observe(stage);
        clearanceObserver.observe(image);
    }

    function localImage(value) {
        try {
            const paths = window.fcBskAssetPaths || {};
            if (paths[value]) return value;
            const url = new URL(value, window.location.href);
            if (url.protocol === 'blob:' || url.protocol === 'data:') return null;
            return /^(?:https?|file):$/.test(url.protocol)
                && /\.(?:avif|gif|jpe?g|png|webp)$/i.test(url.pathname) ? url.href : null;
        } catch (_) { return null; }
    }

    function selectImage(src) {
        image.src = src;
        const downloadable = localImage(src);
        download.hidden = !downloadable;
        if (downloadable) {
            download.href = (window.fcBskAssetUrls && window.fcBskAssetUrls[src]) || downloadable;
            download.setAttribute('download', window.fcArtworkDownloadFilename(currentTitle, ((window.fcBskAssetPaths || {})[src]) || downloadable));
        } else download.removeAttribute('href');
    }

    function imageVersions(trigger) {
        versionSelect.replaceChildren();
        versions = [];
        try {
            const supplied = JSON.parse(trigger.dataset.fullImageVersions || '[]');
            if (Array.isArray(supplied) && supplied.length <= 10) {
                supplied.forEach(function (option) {
                    const src = option && typeof option.src === 'string' && localImage(option.src);
                    if (src && typeof option.label === 'string' && option.label.trim()
                            && option.label.length <= 60 && !versions.some(function (item) { return item.src === src; })) {
                        versions.push({ src: src, label: option.label.trim() });
                    }
                });
            }
        } catch (_) { /* A malformed optional list must not prevent viewing. */ }
        const selected = localImage(trigger.href);
        if (!versions.some(function (option) { return option.src === selected; })) versions = [];
        versionLabel.hidden = versions.length < 2;
        versions.forEach(function (option) {
            const node = document.createElement('option');
            node.value = option.src;
            node.textContent = option.label;
            versionSelect.appendChild(node);
        });
        versionSelect.value = selected || '';
    }

    versionSelect.addEventListener('change', function () {
        const option = versions.find(function (item) { return item.src === versionSelect.value; });
        if (option) selectImage(option.src);
    });

    function imageAlt(trigger) {
        const childImage = trigger.querySelector('img');
        const parentDialog = trigger.closest('dialog');
        const detailImage = parentDialog
            ? parentDialog.querySelector('.fc-artwork-detail-media img, .fc-missionary-detail-media img')
            : null;

        return trigger.dataset.fullImageAlt
            || (childImage ? childImage.alt : '')
            || (detailImage ? detailImage.alt : '')
            || 'Full-size artwork';
    }

    function imageTitle(trigger) {
        const explicit = trigger.dataset.fullImageTitle;
        if (explicit && explicit.trim()) return explicit.trim();
        const parentDialog = trigger.closest('dialog');
        const dialogTitle = parentDialog && parentDialog.querySelector('h2, h3');
        if (dialogTitle && dialogTitle.textContent.trim()) return dialogTitle.textContent.trim();
        const figure = trigger.closest('figure');
        const captionTitle = figure && figure.querySelector('figcaption h2, figcaption h3, figcaption h4, figcaption strong, .fc-study-visual-title');
        if (captionTitle && captionTitle.textContent.trim()) return captionTitle.textContent.trim();
        const article = trigger.closest('article');
        const articleTitle = article && article.querySelector('h2, h3, h4');
        if (articleTitle && articleTitle.textContent.trim()) return articleTitle.textContent.trim();
        return imageAlt(trigger);
    }

    function openImage(trigger) {
        if (!image || !closeButton || !trigger.href) return;
        clearCornerClearance();
        returnFocus = trigger;
        imageVersions(trigger);
        currentTitle = imageTitle(trigger);
        selectImage(trigger.href);
        image.alt = imageAlt(trigger);
        document.body.classList.add('fc-full-image-open');
        dialog.showModal();
        dialog.scrollTop = 0;
        keepCornerClear();
        (dialog.classList.contains('fc-full-image-clearance-scroll') ? cornerClose : closeButton)
            .focus({ preventScroll: true });
    }

    document.addEventListener('click', function (event) {
        const eventElement = event.target instanceof Element ? event.target : null;
        const trigger = eventElement ? eventElement.closest('a[data-full-image-viewer]') : null;
        if (!trigger || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openImage(trigger);
    });

    function dismissFullImage() {
        dialog.close();
    }

    closeButton.addEventListener('click', dismissFullImage);
    cornerClose.addEventListener('click', dismissFullImage);

    dialog.addEventListener('click', function (event) {
        if (event.target === dialog || event.target === stage) dialog.close();
    });

    dialog.addEventListener('cancel', function () {
        document.body.classList.remove('fc-full-image-open');
    });

    dialog.addEventListener('close', function () {
        // Ignore a queued close from an earlier opening of this shared viewer.
        if (dialog.open) return;
        document.body.classList.remove('fc-full-image-open');
        clearCornerClearance();
        image.removeAttribute('src');
        image.alt = '';
        versions = [];
        versionSelect.replaceChildren();
        versionLabel.hidden = true;
        download.hidden = true;
        download.removeAttribute('href');
        if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus({ preventScroll: true });
        returnFocus = null;
    });
}());

