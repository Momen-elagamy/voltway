/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { IconCheck, IconClose, IconAlertTriangle } from './icons';
import { useUi } from '../lib/ui/UiContext';

const ToastContext = createContext(null);

const VARIANTS = {
  success: { icon: IconCheck, className: 'is-success' },
  error: { icon: IconAlertTriangle, className: 'is-error' },
  info: { icon: IconCheck, className: 'is-info' },
};

function ToastItem({ toast }) {
  const { t, tf } = useUi();
  const reduceMotion = useReducedMotion();
  const { icon: Icon, className } = VARIANTS[toast.variant] || VARIANTS.info;

  return (
    <motion.div
      className={`vw-toast ${className}`}
      role="status"
      initial={reduceMotion ? false : { opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <Icon size={15} />
      <span className="vw-toast-message">{toast.message}</span>
      <button type="button" className="vw-toast-close" aria-label={t('Dismiss notification')} onClick={toast.dismiss}>
        <IconClose size={13} />
      </button>
    </motion.div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message, variant = 'info', timeout = 3500) => {
    idRef.current += 1;
    const id = idRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, variant, dismiss: () => dismiss(id) }]);
    if (timeout) setTimeout(() => dismiss(id), timeout);
    return id;
  }, [dismiss]);

  const value = useMemo(() => ({
    success: (message) => push(message, 'success'),
    error: (message) => push(message, 'error'),
    info: (message) => push(message, 'info'),
  }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="vw-toast-stack" aria-live="polite">
        <AnimatePresence>
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
