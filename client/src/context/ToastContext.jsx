import { createContext, useCallback, useContext, useState } from 'react';
import { X } from 'lucide-react';
import '../components/ui/ui.css';

const ToastContext = createContext(null);
let toastCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, message, tone = 'neutral', duration = 4200 }) => {
      const id = ++toastCounter;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, tone }]);
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss],
  );

  const toast = {
    success: (message, title = 'Confirmed') => pushToast({ title, message, tone: 'sage' }),
    error: (message, title = 'Action failed') => pushToast({ title, message, tone: 'vermilion' }),
    info: (message, title = 'Notice') => pushToast({ title, message, tone: 'cobalt' }),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((item) => (
          <div key={item.id} className={`toast-card toast-${item.tone}`}>
            <div className="toast-body">
              <span className="toast-title">{item.title}</span>
              <span className="toast-message">{item.message}</span>
            </div>
            <button
              type="button"
              className="toast-close"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
            >
              <X size={14} strokeWidth={1.75} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}
