import { Check, Send, TriangleAlert, type LucideIcon } from "lucide-react";
import type { FormReportState } from "@/lib/form-report";

/** Every state uses the same chip. Only the icon, its color and the word change. */
export const FORM_STATE_LOOK: Record<FormReportState, { icon: LucideIcon; text: string; action: string; title: string }> = {
  Pendente: { icon: Send, text: "Enviar", action: "Enviar ao Forms", title: "Ainda não enviado ao Forms" },
  Enviado: { icon: Check, text: "Enviado", action: "Ver envio ao Forms", title: "Enviado ao Forms" },
  "Revisar envio": { icon: TriangleAlert, text: "Revisar", action: "Revisar no Forms", title: "A atividade mudou depois do envio. Revise no Forms" },
};
