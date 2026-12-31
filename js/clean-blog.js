// The links stay visible without JavaScript. Only collapse them once the toggle works.
(() => {
    const nav = document.querySelector('.navbar-custom');
    const toggle = nav.querySelector('.navbar-toggle');
    const mobile = window.matchMedia('(max-width: 767px)');
    const desktop = window.matchMedia('(min-width: 1170px)');

    function expanded() {
        return toggle.getAttribute('aria-expanded') === 'true';
    }

    toggle.addEventListener('click', () => {
        toggle.setAttribute('aria-expanded', String(!expanded()));
    });
    nav.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && expanded()) {
            toggle.setAttribute('aria-expanded', 'false');
            toggle.focus();
        }
    });
    mobile.addEventListener('change', () => toggle.setAttribute('aria-expanded', 'false'));
    toggle.hidden = false;

    // Reveal the navigation when scrolling back up on wide screens.
    let previousY = window.scrollY;
    function updateNav() {
        const y = window.scrollY;
        const fixed = desktop.matches && y > 0 &&
            (y > nav.offsetHeight || nav.classList.contains('is-fixed'));
        nav.classList.toggle('is-fixed', fixed);
        nav.classList.toggle('is-visible', fixed && y < previousY);
        previousY = y;
    }
    desktop.addEventListener('change', updateNav);
    window.addEventListener('scroll', updateNav, { passive: true });
    updateNav();
})();
