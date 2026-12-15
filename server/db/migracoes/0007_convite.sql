CREATE TABLE "convite" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"criado_por" uuid,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"usado_em" timestamp with time zone,
	"revogado_em" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "convite" ADD CONSTRAINT "convite_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "convite_token_hash_uq" ON "convite" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "convite_usuario_idx" ON "convite" USING btree ("usuario_id");--> statement-breakpoint
-- R1: só a API acessa (mesma proteção das demais tabelas, 0001_protecoes.sql).
ALTER TABLE "convite" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "convite" FROM anon, authenticated;
  END IF;
END $$;
