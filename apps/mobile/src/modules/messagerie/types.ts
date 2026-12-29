export type MessagingRole =
  | "SUDO_ADMIN"
  | "ADMIN"
  | "USER"
  | "PROF"
  | "ELEVE"
  | "PARENT";

export interface MessagingUser {
  id: string;
  nom: string;
  prenom: string;
  role: MessagingRole;
  photoUrl: string | null;
}

export interface MessagingMessage {
  id: string;
  senderId: string;
  contenu: string;
  createdAt: string;
  sender: MessagingUser;
}

export interface ConversationSummary {
  id: string;
  sujet: string;
  createdById: string;
  unreadCount: number;
  updatedAt: string;
  participants: Array<{
    userId: string;
    user: MessagingUser;
  }>;
  messages: MessagingMessage[];
}

export interface ConversationDetail {
  id: string;
  sujet: string;
  participants: Array<{
    userId: string;
    user: MessagingUser;
  }>;
  messages: MessagingMessage[];
}
