"use client";

import { Modal } from "@/components/Modal";
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
} from "react";
import { AlertTriangle, Info, CheckCircle2, Trash2 } from "lucide-react";
import "./confirm-dialog.css";

export type DialogVariant = "danger" | "warning" | "info" | "success";

export interface DialogOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: DialogVariant;
}

interface DialogState extends DialogOptions {
  isOpen: boolean;
  type: "alert" | "confirm";
}

interface DialogContextType {
  confirm: (options: DialogOptions | string) => Promise<boolean>;
  alert: (options: DialogOptions | string) => Promise<void>;
}

const DialogContext = createContext<DialogContextType | undefined>(undefined);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<DialogState>({
    isOpen: false,
    type: "alert",
    message: "",
  });

  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback(
    (options: DialogOptions | string): Promise<boolean> => {
      return new Promise<boolean>((resolve) => {
        resolverRef.current = resolve;
        if (typeof options === "string") {
          const isDelete =
            options.toLowerCase().includes("excluir") ||
            options.toLowerCase().includes("remover") ||
            options.toLowerCase().includes("zerar");
          setDialog({
            isOpen: true,
            type: "confirm",
            title: isDelete ? "Excluir?" : "Confirmar?",
            message: options,
            confirmText: isDelete ? "Excluir" : "Confirmar",
            cancelText: "Cancelar",
            variant: isDelete ? "danger" : "warning",
          });
        } else {
          setDialog({
            isOpen: true,
            type: "confirm",
            title: options.title || "Confirmação",
            message: options.message,
            confirmText: options.confirmText || "Confirmar",
            cancelText: options.cancelText || "Cancelar",
            variant: options.variant || "warning",
          });
        }
      });
    },
    [],
  );

  const alert = useCallback(
    (options: DialogOptions | string): Promise<void> => {
      return new Promise<void>((resolve) => {
        resolverRef.current = () => resolve();
        if (typeof options === "string") {
          const isError =
            options.toLowerCase().includes("erro") ||
            options.toLowerCase().includes("inválid") ||
            options.toLowerCase().includes("já existe") ||
            options.toLowerCase().includes("já está");
          setDialog({
            isOpen: true,
            type: "alert",
            title: isError ? "Aviso" : "Informação",
            message: options,
            confirmText: "Entendido",
            variant: isError ? "warning" : "info",
          });
        } else {
          setDialog({
            isOpen: true,
            type: "alert",
            title: options.title || "Aviso",
            message: options.message,
            confirmText: options.confirmText || "Entendido",
            variant: options.variant || "warning",
          });
        }
      });
    },
    [],
  );

  const handleConfirm = () => {
    setDialog((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(true);
      resolverRef.current = null;
    }
  };

  const handleCancel = () => {
    setDialog((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
  };

  const Icon =
    dialog.variant === "danger" ? Trash2 :
    dialog.variant === "warning" ? AlertTriangle :
    dialog.variant === "success" ? CheckCircle2 : Info;

  return (
    <DialogContext.Provider value={{ confirm, alert }}>
      {children}

      {dialog.isOpen && (
        <Modal isOpen={dialog.isOpen} onClose={handleCancel} label={dialog.title || "Confirmação"} variant="alert">
          {/* One pattern for every confirmation: question as title, the action's verb on the main
              button, and the safe choice first in the DOM so it gets the initial focus. */}
          <div className="confirm-dialog" data-variant={dialog.variant} role="document">
            <span className="confirm-dialog-icon" aria-hidden="true"><Icon size={22} /></span>
            <h2>{dialog.title}</h2>
            <p>{dialog.message}</p>
            <div className="confirm-dialog-actions">
              {dialog.type === "confirm" && (
                <button type="button" className="secondary-button" onClick={handleCancel}>
                  {dialog.cancelText || "Cancelar"}
                </button>
              )}
              <button
                type="button"
                className={dialog.variant === "danger" && dialog.type === "confirm" ? "primary-button danger-button" : "primary-button"}
                onClick={handleConfirm}
              >
                {dialog.confirmText || "Confirmar"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error("useDialog must be used within a DialogProvider");
  }
  return context;
}
