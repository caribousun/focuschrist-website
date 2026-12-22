(function () {
    'use strict';
    const nav = document.querySelector('nav[data-focuschrist-header="standard"]');
    const button = nav && nav.querySelector('.hamburger[aria-controls="hamburgerMenu"]');
    const menu = nav && nav.querySelector('#hamburgerMenu');
    if (!button || !menu) return;

    function setOpen(open) {
        menu.classList.toggle('show', open);
        button.setAttribute('aria-expanded', String(open));
    }

    function toggle() {
        setOpen(!menu.classList.contains('show'));
    }

    button.addEventListener('click', toggle);
    button.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) toggle();
    });

    document.addEventListener('click', function (event) {
        if (!menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape' || !menu.classList.contains('show')) return;
        setOpen(false);
        button.focus({ preventScroll: true });
    });
    window.addEventListener('pageshow', function (event) {
        if (event.persisted) setOpen(false);
    });
    setOpen(false);
}());
