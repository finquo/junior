export const WebhookTypes = ["zoom", "cashfree", "whatsapp"] as const;

export type WebhookType = (typeof WebhookTypes)[number];
