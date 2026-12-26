class ModalHelper {
    static getFocusable(container) {
        var selector = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
        return Array.prototype.slice.call(container.querySelectorAll(selector))
            .filter(function(el) { return el.offsetParent !== null || el === document.activeElement; });
    }

    static open(overlay, options) {
        if (!overlay) return null;

        var settings = Object.assign({
            onClose: null,
            closeOnOverlayClick: true,
            closeOnEscape: true,
            removeOnClose: true,
            initialFocusSelector: null
        }, options || {});

        var previousFocus = document.activeElement;
        var closed = false;

        overlay.classList.remove('hidden');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        if (!overlay.hasAttribute('tabindex')) {
            overlay.setAttribute('tabindex', '-1');
        }

        var onKeyDown = function(e) {
            if (e.key === 'Escape' && settings.closeOnEscape) {
                e.preventDefault();
                e.stopPropagation();
                close('escape');
                return;
            }
            if (e.key === 'Tab') {
                var focusables = ModalHelper.getFocusable(overlay);
                if (focusables.length === 0) {
                    e.preventDefault();
                    e.stopPropagation();
                    overlay.focus();
                    return;
                }
                var first = focusables[0];
                var last = focusables[focusables.length - 1];
                if (e.shiftKey && (document.activeElement === first || document.activeElement === overlay)) {
                    e.preventDefault();
                    e.stopPropagation();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    e.stopPropagation();
                    first.focus();
                } else if (!overlay.contains(document.activeElement)) {
                    e.preventDefault();
                    e.stopPropagation();
                    first.focus();
                }
            }
        };

        var onOverlayClick = function(e) {
            if (settings.closeOnOverlayClick && e.target === overlay) {
                close('overlay');
            }
        };

        var close = function(reason) {
            if (closed) return;
            closed = true;
            document.removeEventListener('keydown', onKeyDown, true);
            overlay.removeEventListener('click', onOverlayClick);
            if (settings.removeOnClose) {
                if (overlay.parentNode) {
                    overlay.parentNode.removeChild(overlay);
                }
            } else {
                overlay.classList.add('hidden');
            }
            if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
                previousFocus.focus();
            }
            if (typeof settings.onClose === 'function') {
                settings.onClose(reason || 'programmatic');
            }
        };

        document.addEventListener('keydown', onKeyDown, true);
        if (settings.closeOnOverlayClick) {
            overlay.addEventListener('click', onOverlayClick);
        }

        var initial = settings.initialFocusSelector ? overlay.querySelector(settings.initialFocusSelector) : null;
        var focusTarget = initial || ModalHelper.getFocusable(overlay)[0] || overlay;
        setTimeout(function() {
            if (!closed && focusTarget && typeof focusTarget.focus === 'function') {
                focusTarget.focus();
            }
        }, 0);

        return {
            element: overlay,
            close: close,
            isOpen: function() { return !closed; }
        };
    }
}

window.ModalHelper = ModalHelper;
