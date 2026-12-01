export type Parentesco =
  | "Madre" | "Padre" | "Abuela" | "Abuelo"
  | "Tía" | "Tío" | "Hermana" | "Hermano" | "Otro";

export const PARENTESCOS: Parentesco[] = [
  "Madre", "Padre", "Abuela", "Abuelo",
  "Tía", "Tío", "Hermana", "Hermano", "Otro",
];

export interface Tutor {
  id: string;
  name: string;
  /** @usuario de Telegram, p. ej. @maria_gonzalez. Opcional en registro. */
  telegram: string | null;
  /** chat_id numérico de Telegram, se llena con /start (ver /api/telegram/webhook). */
  telegram_chat_id: string | null;
  /** Código corto para vincular: el tutor manda /start <link_code> al bot. */
  link_code: string | null;
  created_at: string;
}

export interface Student {
  id: string;
  /** La matrícula ES el código QR. Sin guiones ni espacios, p. ej. 2026001. */
  matricula: string;
  name: string;
  group_name: string;
  photo_url: string | null;
  tutor_id: string | null;
  /**
   * Parentesco POR ALUMNO, no del tutor: el mismo tutor puede ser
   * Madre de un alumno y Tía de otro. Obligatorio si hay tutor.
   */
  tutor_relationship: Parentesco | null;
  active: boolean;
  created_at: string;
  tutor?: Tutor | null;
}

export type MovementType = "entrada" | "salida";

export interface Movement {
  id: string;
  student_id: string;
  turnstile: number;
  type: MovementType;
  created_at: string;
  student?: Student | null;
}

export type NotificationStatus =
  | "telegram_enviado"
  | "telegram_simulado" // sin token configurado: se guarda el mensaje, no se envía
  | "sin_telegram"      // el tutor no tiene Telegram registrado
  | "sin_entregar";     // Telegram rechazó el envío (ver error)

export interface AppNotification {
  id: string;
  student_id: string;
  tutor_id: string | null;
  channel: "telegram";
  status: NotificationStatus;
  message: string;
  telegram_chat_id: string | null;
  error: string | null;
  created_at: string;
  student?: Student | null;
  tutor?: Tutor | null;
}
