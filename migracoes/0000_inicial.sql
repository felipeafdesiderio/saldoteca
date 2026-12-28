CREATE TABLE "contas" (
	"usuario_id" uuid PRIMARY KEY NOT NULL,
	"criada_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "etiquetas" (
	"usuario_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"nome" text NOT NULL,
	"ordem" integer NOT NULL,
	CONSTRAINT "etiquetas_usuario_id_tipo_nome_pk" PRIMARY KEY("usuario_id","tipo","nome"),
	CONSTRAINT "etiquetas_tipo" CHECK ("etiquetas"."tipo" in ('entrada', 'gasto', 'investimento'))
);
--> statement-breakpoint
CREATE TABLE "fechamentos" (
	"usuario_id" uuid NOT NULL,
	"mes" integer NOT NULL,
	"levado" text NOT NULL,
	CONSTRAINT "fechamentos_usuario_id_mes_pk" PRIMARY KEY("usuario_id","mes"),
	CONSTRAINT "fechamentos_levado" CHECK ("fechamentos"."levado" in ('sobra', 'falta'))
);
--> statement-breakpoint
CREATE TABLE "lancamentos" (
	"usuario_id" uuid NOT NULL,
	"id" text NOT NULL,
	"tipo" text NOT NULL,
	"descricao" text NOT NULL,
	"centavos" bigint NOT NULL,
	"data" date NOT NULL,
	"resgate" boolean DEFAULT false NOT NULL,
	"parcela_compra" text,
	"parcela_numero" smallint,
	"parcela_total" smallint,
	"criado_em" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "lancamentos_usuario_id_id_pk" PRIMARY KEY("usuario_id","id"),
	CONSTRAINT "lancamentos_tipo" CHECK ("lancamentos"."tipo" in ('entrada', 'gasto', 'investimento')),
	CONSTRAINT "lancamentos_centavos" CHECK ("lancamentos"."centavos" > 0),
	CONSTRAINT "lancamentos_resgate" CHECK (not "lancamentos"."resgate" or "lancamentos"."tipo" = 'investimento'),
	CONSTRAINT "lancamentos_parcela" CHECK (num_nulls("lancamentos"."parcela_compra", "lancamentos"."parcela_numero", "lancamentos"."parcela_total") in (0, 3))
);
--> statement-breakpoint
CREATE TABLE "limites" (
	"usuario_id" uuid NOT NULL,
	"nome" text NOT NULL,
	"centavos" bigint NOT NULL,
	CONSTRAINT "limites_usuario_id_nome_pk" PRIMARY KEY("usuario_id","nome"),
	CONSTRAINT "limites_centavos" CHECK ("limites"."centavos" > 0)
);
--> statement-breakpoint
ALTER TABLE "etiquetas" ADD CONSTRAINT "etiquetas_usuario_id_contas_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."contas"("usuario_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fechamentos" ADD CONSTRAINT "fechamentos_usuario_id_contas_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."contas"("usuario_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_usuario_id_contas_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."contas"("usuario_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "limites" ADD CONSTRAINT "limites_usuario_id_contas_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."contas"("usuario_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lancamentos_usuario_data" ON "lancamentos" USING btree ("usuario_id","data");