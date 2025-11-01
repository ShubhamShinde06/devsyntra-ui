import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import ToastContainer from "./ToastContainer";
import toastService from "./ToastService";

const ToastContext = createContext({});

export const useNotification = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    toastService.registerNotification(addNotification);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setToasts((prev) => {
        return prev
          .map((toast) => {
            if (toast.preventProgress) return toast; // ✅ fix crash

            const currentProgress = toast.progress;
            const duration = toast.duration;

            const hundredthPert = duration / 100;
            const percentToReduce = 100 / hundredthPert;

            const newProgress = currentProgress - percentToReduce;

            if (newProgress <= 0) return null;

            return { ...toast, progress: newProgress };
          })
          .filter(Boolean);
      });
    }, 110);

    return () => clearInterval(interval); // ✅ prevent memory leaks
  }, []);

  function onRemove(id) {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }

  function handlePauseNotification(id) {
    setToasts((prev) =>
      prev.map((toast) =>
        toast.id === id ? { ...toast, preventProgress: true } : toast
      )
    );
  }

  function handleResumeProgressNotification(id) {
    setToasts((prev) =>
      prev.map((toast) =>
        toast.id === id ? { ...toast, preventProgress: false } : toast
      )
    );
  }

  function updateToasts(id) {
    setToasts((prev) =>
      prev.map((toast) =>
        toast.id === id ? { ...toast, exiting: true } : toast
      )
    );
  }

  const addNotification = useCallback(
    ({ title, desc, type, cta, position }) => {
      const obj = { title, desc, type, cta, position };
      const id = Date.now();

      setToasts((prev) => [
        { ...obj, id, duration: 5000, progress: 100, preventProgress: false },
        ...prev,
      ]);
    },
    []
  );

  return (
    <ToastContext.Provider value={addNotification}>
      {children}
      <ToastContainer
        updateToasts={updateToasts}
        toasts={toasts}
        onRemove={onRemove}
        handlePauseNotification={handlePauseNotification}
        handleResumeProgressNotification={handleResumeProgressNotification}
      />
    </ToastContext.Provider>
  );
}

