CREATE TABLE "purchase_order" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"type" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phoneNumber" text NOT NULL,
	"country" char(2) NOT NULL,
	"currency" char(3) NOT NULL,
	"items" jsonb NOT NULL,
	"subtotal" integer NOT NULL,
	"discount" integer DEFAULT 0 NOT NULL,
	"amount" integer NOT NULL,
	"cfOrderId" text,
	"cfPaymentId" text,
	"paymentGroup" text,
	"bankReference" text,
	"paidAt" timestamp,
	"fulfilledAt" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "order_amount_positive" CHECK ("amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "webhook_log" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"type" text NOT NULL,
	"key" text NOT NULL,
	"value" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP TABLE "course_payment";--> statement-breakpoint
ALTER TABLE "student_course" ADD COLUMN "orderId" text;--> statement-breakpoint
CREATE UNIQUE INDEX "purchase_order_cf_payment_idx" ON "purchase_order" ("cfPaymentId");--> statement-breakpoint
CREATE INDEX "purchase_order_phone_idx" ON "purchase_order" ("phoneNumber");--> statement-breakpoint
ALTER TABLE "student_course" ADD CONSTRAINT "student_course_orderId_purchase_order_id_fkey" FOREIGN KEY ("orderId") REFERENCES "purchase_order"("id") ON DELETE SET NULL;