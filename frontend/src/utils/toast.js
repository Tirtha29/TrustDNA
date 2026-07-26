import toast from 'react-hot-toast';

// Centralized toast helpers so every call-site gets the same styling/
// icons/duration instead of repeating options everywhere. Purely a UI
// feedback layer - never touches app state or business logic.

const BASE_STYLE = {
  borderRadius: '8px',
  background: '#282c3f',
  color: '#ffffff',
  fontSize: '13.5px',
  fontWeight: 600,
  padding: '11px 16px',
  boxShadow: '0 10px 30px rgba(40, 44, 63, 0.25)',
};

export const notify = {
  success: (message, opts = {}) =>
    toast.success(message, {
      duration: 2200,
      style: BASE_STYLE,
      iconTheme: { primary: '#14804a', secondary: '#ffffff' },
      ...opts,
    }),

  error: (message, opts = {}) =>
    toast.error(message, {
      duration: 3200,
      style: BASE_STYLE,
      iconTheme: { primary: '#ff3e6c', secondary: '#ffffff' },
      ...opts,
    }),

  info: (message, opts = {}) =>
    toast(message, {
      duration: 2400,
      icon: '\u2139\ufe0f',
      style: BASE_STYLE,
      ...opts,
    }),
};

export default notify;
