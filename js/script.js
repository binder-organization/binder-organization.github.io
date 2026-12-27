function initApp() {
    var hamburger = document.querySelector('.hamburger');
    var navLinks = document.querySelector('.nav-links');

    var backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);

    // The drawer open/close is fully handled by CSS transitions: they interpolate from the
     // current pixel position, so no "animation in progress" mutex flag is needed — that flag
     // swallows clicks during the animation, causing a stale-then-jump effect that looks like jitter.
    function openMenu() {
        hamburger.classList.add('active');
        navLinks.classList.add('open');
        backdrop.classList.add('active');
        document.body.classList.add('menu-open');
    }

    function closeMenu() {
        hamburger.classList.remove('active');
        navLinks.classList.remove('open');
        backdrop.classList.remove('active');
        document.body.classList.remove('menu-open');
    }

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', function () {
            if (navLinks.classList.contains('open')) {
                closeMenu();
            } else {
                openMenu();
            }
        });

        backdrop.addEventListener('click', function (e) {
            e.stopPropagation();
            closeMenu();
        });

        var links = document.querySelectorAll('.nav-link');
        for (var linkIndex = 0; linkIndex < links.length; linkIndex = linkIndex + 1) {
            links[linkIndex].addEventListener('click', closeMenu);
        }

        var mobileBreakpoint = 960;
        var wasMobile = window.innerWidth <= mobileBreakpoint;
        var resizeScheduled = false;

        function resolveResponsiveNavigation() {
            resizeScheduled = false;
            var isMobile = window.innerWidth <= mobileBreakpoint;
            if (isMobile === wasMobile) {
                return;
            }
            wasMobile = isMobile;
            // If the drawer is open when crossing a breakpoint it would cover the body,
             // so force it closed; disable transitions to avoid a half-open intermediate frame.
            navLinks.style.transition = 'none';
            closeMenu();
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    navLinks.style.transition = '';
                });
            });
        }

        window.addEventListener('resize', function () {
            if (resizeScheduled) {
                return;
            }
            resizeScheduled = true;
            requestAnimationFrame(resolveResponsiveNavigation);
        }, { passive: true });
    }

    var navbar = document.querySelector('.navbar');
    var shrinkTopLimit = 50;
    var directionFlipThreshold = 12;
    var expandedNavbarHeight = navbar.offsetHeight;

    // 导航栏收缩会降低自身高度，浏览器随即通过滚动锚定把 scrollTop 等量调小。
    // 这段修正会被误判为向上滚动，并在收缩动画期间反复触发收缩/展开。
    // 把导航栏高度的变化量加回去，得到的才是用户实际滚动到的位置。
    function readScrollPosition() {
        var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        return scrollTop + expandedNavbarHeight - navbar.offsetHeight;
    }

    var directionBaselinePosition = readScrollPosition();

    function applyShrinkState(nextShrunk) {
        navbar.classList.toggle('shrink', nextShrunk);
        directionBaselinePosition = readScrollPosition();
    }

    function resolveNavbarShrink() {
        var currentPosition = readScrollPosition();

        if (currentPosition <= shrinkTopLimit) {
            applyShrinkState(false);
            return;
        }

        var displacement = currentPosition - directionBaselinePosition;
        // Displacement accumulates from the last decision point; a single 1-2 px difference
         // is not enough to flip state, so inertial scroll micro-bounces no longer toggle it.
        if (displacement >= directionFlipThreshold) {
            applyShrinkState(true);
        } else if (displacement <= -directionFlipThreshold) {
            applyShrinkState(false);
        }
    }

    // 直接处理 scroll，不经过 requestAnimationFrame：窗口失焦时 rAF 会暂停，
    // 重新聚焦后补跑会把失焦期间的滚动一次性补上，导致导航栏在点击时抽搐。
    window.addEventListener('scroll', resolveNavbarShrink, { passive: true });

    var themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', function () {
            var current = document.documentElement.getAttribute('data-theme');
            var next = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            setPref('theme', next);
        });
    }

    function updateThemeImages() {
        var theme = document.documentElement.getAttribute('data-theme');
        var imgs = document.querySelectorAll('[data-theme-img]');
        for (var i = 0; i < imgs.length; i++) {
            var lightSrc = imgs[i].getAttribute('data-light');
            var darkSrc = imgs[i].getAttribute('data-dark');
            if (lightSrc && darkSrc) {
                imgs[i].src = theme === 'dark' ? darkSrc : lightSrc;
            }
        }
    }

    updateThemeImages();

    var observer = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
            if (mutations[i].attributeName === 'data-theme') {
                updateThemeImages();
            }
        }
    });
    observer.observe(document.documentElement, { attributes: true });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
