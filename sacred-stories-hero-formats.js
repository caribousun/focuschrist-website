(function () {
    'use strict';

    const hero = document.querySelector('a.fc-sacred-page-hero[data-sacred-hero-art="sacred-pgp-01"]');
    if (!hero) return;

    const original = hero.href;
    const panorama = hero.querySelector('picture img');
    if (!panorama || !panorama.getAttribute('src')) return;
    const wide = panorama.src;
    const existingOptions = window.fcHeroImageOptions;

    window.fcHeroImageOptions = function (trigger) {
        if (trigger === hero) {
            return [
                { label: 'Original painting (3:2)', src: original },
                { label: 'Widescreen hero', src: wide }
            ];
        }
        return typeof existingOptions === 'function' ? existingOptions(trigger) : [];
    };
}());
