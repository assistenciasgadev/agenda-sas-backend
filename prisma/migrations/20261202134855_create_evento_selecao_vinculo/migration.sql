-- CreateEnum
CREATE TYPE "TipoTenant" AS ENUM ('SECRETARIA', 'UNIDADE');

-- CreateEnum
CREATE TYPE "StatusCadastro" AS ENUM ('ATIVO', 'INATIVO');

-- CreateEnum
CREATE TYPE "StatusConta" AS ENUM ('ATIVA', 'BLOQUEADA');

-- CreateEnum
CREATE TYPE "PapelProfissional" AS ENUM ('GESTOR_SAS', 'ADMIN_UNIDADE', 'ATENDENTE');

-- CreateEnum
CREATE TYPE "StatusVinculo" AS ENUM ('ATIVO', 'SUSPENSO', 'ENCERRADO');

-- CreateEnum
CREATE TYPE "OrigemAgendamento" AS ENUM ('PORTAL_CIDADAO', 'PRESENCIAL_ASSISTIDO');

-- CreateEnum
CREATE TYPE "ModalidadeAtendimento" AS ENUM ('PRESENCIAL', 'ONLINE');

-- CreateEnum
CREATE TYPE "FormaAcessoServico" AS ENUM ('COM_AGENDAMENTO', 'ORDEM_CHEGADA');

-- CreateEnum
CREATE TYPE "StatusAgendamento" AS ENUM ('AGENDADO', 'ATENDIDO', 'NAO_COMPARECEU', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoEventoAgendamento" AS ENUM ('CRIADO', 'REAGENDADO', 'ATENDIDO', 'NAO_COMPARECEU', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoEntradaAtendimento" AS ENUM ('AGENDADO', 'ORDEM_CHEGADA');

-- CreateEnum
CREATE TYPE "StatusAtendimento" AS ENUM ('AGUARDANDO', 'EM_ATENDIMENTO', 'CONCLUIDO');

-- CreateEnum
CREATE TYPE "TipoPrioridade" AS ENUM ('TEA', 'IDOSO_60_79', 'IDOSO_80_MAIS', 'PCD');

-- CreateEnum
CREATE TYPE "NivelPrioridade" AS ENUM ('COMUM', 'PRIORITARIA', 'MAXIMA');

-- CreateEnum
CREATE TYPE "TipoEventoAtendimento" AS ENUM ('REGISTRADO', 'PRIORIDADE_ATUALIZADA', 'INICIADO', 'CONCLUIDO');

-- CreateEnum
CREATE TYPE "TipoAutorEvento" AS ENUM ('CIDADAO', 'PROFISSIONAL', 'SISTEMA');

-- CreateEnum
CREATE TYPE "TipoNotificacao" AS ENUM ('CONFIRMACAO', 'LEMBRETE', 'REAGENDAMENTO', 'CANCELAMENTO');

-- CreateEnum
CREATE TYPE "StatusNotificacao" AS ENUM ('PENDENTE', 'ENVIADA', 'FALHA');

-- CreateTable
CREATE TABLE "Tenant" (
    "id" UUID NOT NULL,
    "codigo" VARCHAR(40) NOT NULL,
    "nome" VARCHAR(160) NOT NULL,
    "tipo" "TipoTenant" NOT NULL,
    "status" "StatusCadastro" NOT NULL DEFAULT 'ATIVO',
    "parentId" UUID,
    "endereco" VARCHAR(255),
    "telefone" VARCHAR(30),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pessoa" (
    "id" UUID NOT NULL,
    "nomeCompleto" VARCHAR(160) NOT NULL,
    "cpf" VARCHAR(11),
    "dataNascimento" DATE,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pessoa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cidadao" (
    "id" UUID NOT NULL,
    "pessoaId" UUID NOT NULL,
    "emailContato" VARCHAR(255),
    "telefoneContato" VARCHAR(30),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cidadao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContaCidadao" (
    "id" UUID NOT NULL,
    "cidadaoId" UUID NOT NULL,
    "login" VARCHAR(255) NOT NULL,
    "senhaHash" VARCHAR(255) NOT NULL,
    "status" "StatusConta" NOT NULL DEFAULT 'ATIVA',
    "verificadoEm" TIMESTAMP(3) NOT NULL,
    "ultimoAcessoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContaCidadao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profissional" (
    "id" UUID NOT NULL,
    "pessoaId" UUID NOT NULL,
    "matricula" VARCHAR(60),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profissional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContaProfissional" (
    "id" UUID NOT NULL,
    "profissionalId" UUID NOT NULL,
    "emailLogin" VARCHAR(255) NOT NULL,
    "senhaHash" VARCHAR(255) NOT NULL,
    "status" "StatusConta" NOT NULL DEFAULT 'ATIVA',
    "verificadoEm" TIMESTAMP(3) NOT NULL,
    "ultimoAcessoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContaProfissional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VinculoProfissional" (
    "id" UUID NOT NULL,
    "profissionalId" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "papel" "PapelProfissional" NOT NULL,
    "status" "StatusVinculo" NOT NULL DEFAULT 'ATIVO',
    "inicioEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fimEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VinculoProfissional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventoSelecaoVinculo" (
    "id" UUID NOT NULL,
    "contaProfissionalId" UUID NOT NULL,
    "vinculoAnteriorId" UUID,
    "vinculoNovoId" UUID NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventoSelecaoVinculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Servico" (
    "id" UUID NOT NULL,
    "codigo" VARCHAR(50) NOT NULL,
    "nome" VARCHAR(160) NOT NULL,
    "descricao" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Servico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoServico" (
    "id" UUID NOT NULL,
    "servicoId" UUID NOT NULL,
    "nome" VARCHAR(160) NOT NULL,
    "obrigatorio" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DocumentoServico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OfertaServico" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "servicoId" UUID NOT NULL,
    "formaAcesso" "FormaAcessoServico" NOT NULL DEFAULT 'COM_AGENDAMENTO',
    "modalidadesPermitidas" "ModalidadeAtendimento"[] DEFAULT ARRAY['PRESENCIAL']::"ModalidadeAtendimento"[],
    "duracaoMinutos" INTEGER,
    "capacidadePorSlot" INTEGER,
    "antecedenciaMinimaHoras" INTEGER,
    "antecedenciaMaximaDias" INTEGER,
    "limiteCancelamentoHoras" INTEGER,
    "orientacoesLocais" TEXT,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OfertaServico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegraDisponibilidade" (
    "id" UUID NOT NULL,
    "ofertaServicoId" UUID NOT NULL,
    "modalidade" "ModalidadeAtendimento" NOT NULL DEFAULT 'PRESENCIAL',
    "diaSemana" INTEGER NOT NULL,
    "inicioMinuto" INTEGER NOT NULL,
    "fimMinuto" INTEGER NOT NULL,
    "validoDe" DATE NOT NULL,
    "validoAte" DATE,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegraDisponibilidade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BloqueioAgenda" (
    "id" UUID NOT NULL,
    "ofertaServicoId" UUID NOT NULL,
    "inicioEm" TIMESTAMP(3) NOT NULL,
    "fimEm" TIMESTAMP(3) NOT NULL,
    "motivoOperacional" VARCHAR(160),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BloqueioAgenda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Slot" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "ofertaServicoId" UUID NOT NULL,
    "modalidade" "ModalidadeAtendimento" NOT NULL DEFAULT 'PRESENCIAL',
    "inicioEm" TIMESTAMP(3) NOT NULL,
    "fimEm" TIMESTAMP(3) NOT NULL,
    "capacidade" INTEGER NOT NULL,
    "ocupadas" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Slot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FilaDiaria" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "ofertaServicoId" UUID NOT NULL,
    "dataLocal" DATE NOT NULL,
    "ultimoNumero" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FilaDiaria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agendamento" (
    "id" UUID NOT NULL,
    "protocolo" VARCHAR(40) NOT NULL,
    "cidadaoId" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "ofertaServicoId" UUID NOT NULL,
    "slotId" UUID NOT NULL,
    "modalidade" "ModalidadeAtendimento" NOT NULL,
    "origem" "OrigemAgendamento" NOT NULL,
    "status" "StatusAgendamento" NOT NULL DEFAULT 'AGENDADO',
    "prioridadesDeclaradas" "TipoPrioridade"[] DEFAULT ARRAY[]::"TipoPrioridade"[],
    "criadoPorVinculoId" UUID,
    "chaveIdempotencia" VARCHAR(80),
    "orientacoesSnapshot" TEXT,
    "documentosSnapshot" JSONB,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Agendamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Atendimento" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "ofertaServicoId" UUID NOT NULL,
    "cidadaoId" UUID NOT NULL,
    "agendamentoId" UUID,
    "entrada" "TipoEntradaAtendimento" NOT NULL,
    "modalidade" "ModalidadeAtendimento" NOT NULL DEFAULT 'PRESENCIAL',
    "status" "StatusAtendimento" NOT NULL DEFAULT 'AGUARDANDO',
    "prioridadesConfirmadas" "TipoPrioridade"[] DEFAULT ARRAY[]::"TipoPrioridade"[],
    "nivelPrioridade" "NivelPrioridade" NOT NULL DEFAULT 'COMUM',
    "chegadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataFila" DATE NOT NULL,
    "numeroFila" INTEGER NOT NULL,
    "iniciadoEm" TIMESTAMP(3),
    "concluidoEm" TIMESTAMP(3),
    "registradoPorVinculoId" UUID NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Atendimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormularioOferta" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "ofertaServicoId" UUID NOT NULL,
    "versao" INTEGER NOT NULL,
    "titulo" VARCHAR(160) NOT NULL,
    "campos" JSONB NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FormularioOferta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RespostaFormularioAtendimento" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "ofertaServicoId" UUID NOT NULL,
    "atendimentoId" UUID NOT NULL,
    "formularioId" UUID NOT NULL,
    "respostas" JSONB NOT NULL,
    "preenchidoPorVinculoId" UUID NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RespostaFormularioAtendimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventoAtendimento" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "atendimentoId" UUID NOT NULL,
    "tipo" "TipoEventoAtendimento" NOT NULL,
    "statusAnterior" "StatusAtendimento",
    "statusNovo" "StatusAtendimento",
    "autorVinculoId" UUID NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventoAtendimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventoAgendamento" (
    "id" UUID NOT NULL,
    "agendamentoId" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "tipo" "TipoEventoAgendamento" NOT NULL,
    "statusAnterior" "StatusAgendamento",
    "statusNovo" "StatusAgendamento",
    "slotAnteriorId" UUID,
    "slotNovoId" UUID,
    "autorTipo" "TipoAutorEvento" NOT NULL,
    "autorCidadaoId" UUID,
    "autorVinculoId" UUID,
    "motivoOperacional" VARCHAR(160),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventoAgendamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificacaoAgendamento" (
    "id" UUID NOT NULL,
    "agendamentoId" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "tipo" "TipoNotificacao" NOT NULL,
    "status" "StatusNotificacao" NOT NULL DEFAULT 'PENDENTE',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "agendadaPara" TIMESTAMP(3) NOT NULL,
    "enviadaEm" TIMESTAMP(3),
    "codigoErro" VARCHAR(80),
    "chaveEvento" VARCHAR(120) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificacaoAgendamento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_codigo_key" ON "Tenant"("codigo");

-- CreateIndex
CREATE INDEX "Tenant_parentId_status_idx" ON "Tenant"("parentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Pessoa_cpf_key" ON "Pessoa"("cpf");

-- CreateIndex
CREATE INDEX "Pessoa_nomeCompleto_dataNascimento_idx" ON "Pessoa"("nomeCompleto", "dataNascimento");

-- CreateIndex
CREATE UNIQUE INDEX "Cidadao_pessoaId_key" ON "Cidadao"("pessoaId");

-- CreateIndex
CREATE UNIQUE INDEX "ContaCidadao_cidadaoId_key" ON "ContaCidadao"("cidadaoId");

-- CreateIndex
CREATE UNIQUE INDEX "ContaCidadao_login_key" ON "ContaCidadao"("login");

-- CreateIndex
CREATE UNIQUE INDEX "Profissional_pessoaId_key" ON "Profissional"("pessoaId");

-- CreateIndex
CREATE UNIQUE INDEX "Profissional_matricula_key" ON "Profissional"("matricula");

-- CreateIndex
CREATE UNIQUE INDEX "ContaProfissional_profissionalId_key" ON "ContaProfissional"("profissionalId");

-- CreateIndex
CREATE UNIQUE INDEX "ContaProfissional_emailLogin_key" ON "ContaProfissional"("emailLogin");

-- CreateIndex
CREATE INDEX "VinculoProfissional_tenantId_status_idx" ON "VinculoProfissional"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "VinculoProfissional_profissionalId_tenantId_papel_key" ON "VinculoProfissional"("profissionalId", "tenantId", "papel");

-- CreateIndex
CREATE UNIQUE INDEX "VinculoProfissional_id_tenantId_key" ON "VinculoProfissional"("id", "tenantId");

-- CreateIndex
CREATE INDEX "EventoSelecaoVinculo_contaProfissionalId_criadoEm_idx" ON "EventoSelecaoVinculo"("contaProfissionalId", "criadoEm");

-- CreateIndex
CREATE INDEX "EventoSelecaoVinculo_vinculoNovoId_criadoEm_idx" ON "EventoSelecaoVinculo"("vinculoNovoId", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Servico_codigo_key" ON "Servico"("codigo");

-- CreateIndex
CREATE INDEX "DocumentoServico_servicoId_ordem_idx" ON "DocumentoServico"("servicoId", "ordem");

-- CreateIndex
CREATE INDEX "OfertaServico_tenantId_ativa_idx" ON "OfertaServico"("tenantId", "ativa");

-- CreateIndex
CREATE UNIQUE INDEX "OfertaServico_tenantId_servicoId_formaAcesso_key" ON "OfertaServico"("tenantId", "servicoId", "formaAcesso");

-- CreateIndex
CREATE UNIQUE INDEX "OfertaServico_id_tenantId_key" ON "OfertaServico"("id", "tenantId");

-- CreateIndex
CREATE INDEX "RegraDisponibilidade_ofertaServicoId_diaSemana_ativa_idx" ON "RegraDisponibilidade"("ofertaServicoId", "diaSemana", "ativa");

-- CreateIndex
CREATE INDEX "BloqueioAgenda_ofertaServicoId_inicioEm_fimEm_idx" ON "BloqueioAgenda"("ofertaServicoId", "inicioEm", "fimEm");

-- CreateIndex
CREATE INDEX "Slot_tenantId_inicioEm_ativo_idx" ON "Slot"("tenantId", "inicioEm", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "Slot_ofertaServicoId_modalidade_inicioEm_key" ON "Slot"("ofertaServicoId", "modalidade", "inicioEm");

-- CreateIndex
CREATE UNIQUE INDEX "Slot_id_tenantId_ofertaServicoId_modalidade_key" ON "Slot"("id", "tenantId", "ofertaServicoId", "modalidade");

-- CreateIndex
CREATE UNIQUE INDEX "FilaDiaria_tenantId_ofertaServicoId_dataLocal_key" ON "FilaDiaria"("tenantId", "ofertaServicoId", "dataLocal");

-- CreateIndex
CREATE UNIQUE INDEX "Agendamento_protocolo_key" ON "Agendamento"("protocolo");

-- CreateIndex
CREATE UNIQUE INDEX "Agendamento_chaveIdempotencia_key" ON "Agendamento"("chaveIdempotencia");

-- CreateIndex
CREATE INDEX "Agendamento_tenantId_status_criadoEm_idx" ON "Agendamento"("tenantId", "status", "criadoEm");

-- CreateIndex
CREATE INDEX "Agendamento_cidadaoId_criadoEm_idx" ON "Agendamento"("cidadaoId", "criadoEm");

-- CreateIndex
CREATE INDEX "Agendamento_slotId_status_idx" ON "Agendamento"("slotId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Agendamento_id_tenantId_key" ON "Agendamento"("id", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Agendamento_id_tenantId_ofertaServicoId_cidadaoId_modalidad_key" ON "Agendamento"("id", "tenantId", "ofertaServicoId", "cidadaoId", "modalidade");

-- CreateIndex
CREATE UNIQUE INDEX "Atendimento_agendamentoId_key" ON "Atendimento"("agendamentoId");

-- CreateIndex
CREATE INDEX "Atendimento_tenantId_status_nivelPrioridade_chegadaEm_idx" ON "Atendimento"("tenantId", "status", "nivelPrioridade", "chegadaEm");

-- CreateIndex
CREATE INDEX "Atendimento_tenantId_ofertaServicoId_dataFila_nivelPriorida_idx" ON "Atendimento"("tenantId", "ofertaServicoId", "dataFila", "nivelPrioridade", "numeroFila");

-- CreateIndex
CREATE INDEX "Atendimento_cidadaoId_criadoEm_idx" ON "Atendimento"("cidadaoId", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Atendimento_id_tenantId_key" ON "Atendimento"("id", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Atendimento_id_tenantId_ofertaServicoId_key" ON "Atendimento"("id", "tenantId", "ofertaServicoId");

-- CreateIndex
CREATE UNIQUE INDEX "Atendimento_agendamentoId_tenantId_ofertaServicoId_cidadaoI_key" ON "Atendimento"("agendamentoId", "tenantId", "ofertaServicoId", "cidadaoId", "modalidade");

-- CreateIndex
CREATE UNIQUE INDEX "Atendimento_tenantId_ofertaServicoId_dataFila_numeroFila_key" ON "Atendimento"("tenantId", "ofertaServicoId", "dataFila", "numeroFila");

-- CreateIndex
CREATE INDEX "FormularioOferta_tenantId_ofertaServicoId_ativo_idx" ON "FormularioOferta"("tenantId", "ofertaServicoId", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "FormularioOferta_ofertaServicoId_versao_key" ON "FormularioOferta"("ofertaServicoId", "versao");

-- CreateIndex
CREATE UNIQUE INDEX "FormularioOferta_id_tenantId_ofertaServicoId_key" ON "FormularioOferta"("id", "tenantId", "ofertaServicoId");

-- CreateIndex
CREATE UNIQUE INDEX "RespostaFormularioAtendimento_atendimentoId_key" ON "RespostaFormularioAtendimento"("atendimentoId");

-- CreateIndex
CREATE INDEX "RespostaFormularioAtendimento_tenantId_formularioId_idx" ON "RespostaFormularioAtendimento"("tenantId", "formularioId");

-- CreateIndex
CREATE UNIQUE INDEX "RespostaFormularioAtendimento_atendimentoId_tenantId_oferta_key" ON "RespostaFormularioAtendimento"("atendimentoId", "tenantId", "ofertaServicoId");

-- CreateIndex
CREATE INDEX "EventoAtendimento_tenantId_atendimentoId_criadoEm_idx" ON "EventoAtendimento"("tenantId", "atendimentoId", "criadoEm");

-- CreateIndex
CREATE INDEX "EventoAgendamento_tenantId_agendamentoId_criadoEm_idx" ON "EventoAgendamento"("tenantId", "agendamentoId", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "NotificacaoAgendamento_chaveEvento_key" ON "NotificacaoAgendamento"("chaveEvento");

-- CreateIndex
CREATE INDEX "NotificacaoAgendamento_status_agendadaPara_idx" ON "NotificacaoAgendamento"("status", "agendadaPara");

-- CreateIndex
CREATE INDEX "NotificacaoAgendamento_tenantId_agendamentoId_idx" ON "NotificacaoAgendamento"("tenantId", "agendamentoId");

-- AddForeignKey
ALTER TABLE "Tenant" ADD CONSTRAINT "Tenant_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cidadao" ADD CONSTRAINT "Cidadao_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "Pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContaCidadao" ADD CONSTRAINT "ContaCidadao_cidadaoId_fkey" FOREIGN KEY ("cidadaoId") REFERENCES "Cidadao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profissional" ADD CONSTRAINT "Profissional_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "Pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContaProfissional" ADD CONSTRAINT "ContaProfissional_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VinculoProfissional" ADD CONSTRAINT "VinculoProfissional_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VinculoProfissional" ADD CONSTRAINT "VinculoProfissional_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoSelecaoVinculo" ADD CONSTRAINT "EventoSelecaoVinculo_contaProfissionalId_fkey" FOREIGN KEY ("contaProfissionalId") REFERENCES "ContaProfissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoSelecaoVinculo" ADD CONSTRAINT "EventoSelecaoVinculo_vinculoAnteriorId_fkey" FOREIGN KEY ("vinculoAnteriorId") REFERENCES "VinculoProfissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoSelecaoVinculo" ADD CONSTRAINT "EventoSelecaoVinculo_vinculoNovoId_fkey" FOREIGN KEY ("vinculoNovoId") REFERENCES "VinculoProfissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoServico" ADD CONSTRAINT "DocumentoServico_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfertaServico" ADD CONSTRAINT "OfertaServico_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfertaServico" ADD CONSTRAINT "OfertaServico_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegraDisponibilidade" ADD CONSTRAINT "RegraDisponibilidade_ofertaServicoId_fkey" FOREIGN KEY ("ofertaServicoId") REFERENCES "OfertaServico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloqueioAgenda" ADD CONSTRAINT "BloqueioAgenda_ofertaServicoId_fkey" FOREIGN KEY ("ofertaServicoId") REFERENCES "OfertaServico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Slot" ADD CONSTRAINT "Slot_ofertaServicoId_tenantId_fkey" FOREIGN KEY ("ofertaServicoId", "tenantId") REFERENCES "OfertaServico"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FilaDiaria" ADD CONSTRAINT "FilaDiaria_ofertaServicoId_tenantId_fkey" FOREIGN KEY ("ofertaServicoId", "tenantId") REFERENCES "OfertaServico"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_cidadaoId_fkey" FOREIGN KEY ("cidadaoId") REFERENCES "Cidadao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_slotId_tenantId_ofertaServicoId_modalidade_fkey" FOREIGN KEY ("slotId", "tenantId", "ofertaServicoId", "modalidade") REFERENCES "Slot"("id", "tenantId", "ofertaServicoId", "modalidade") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_criadoPorVinculoId_tenantId_fkey" FOREIGN KEY ("criadoPorVinculoId", "tenantId") REFERENCES "VinculoProfissional"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atendimento" ADD CONSTRAINT "Atendimento_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atendimento" ADD CONSTRAINT "Atendimento_ofertaServicoId_tenantId_fkey" FOREIGN KEY ("ofertaServicoId", "tenantId") REFERENCES "OfertaServico"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atendimento" ADD CONSTRAINT "Atendimento_cidadaoId_fkey" FOREIGN KEY ("cidadaoId") REFERENCES "Cidadao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atendimento" ADD CONSTRAINT "Atendimento_agendamentoId_tenantId_ofertaServicoId_cidadao_fkey" FOREIGN KEY ("agendamentoId", "tenantId", "ofertaServicoId", "cidadaoId", "modalidade") REFERENCES "Agendamento"("id", "tenantId", "ofertaServicoId", "cidadaoId", "modalidade") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atendimento" ADD CONSTRAINT "Atendimento_registradoPorVinculoId_tenantId_fkey" FOREIGN KEY ("registradoPorVinculoId", "tenantId") REFERENCES "VinculoProfissional"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormularioOferta" ADD CONSTRAINT "FormularioOferta_ofertaServicoId_tenantId_fkey" FOREIGN KEY ("ofertaServicoId", "tenantId") REFERENCES "OfertaServico"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RespostaFormularioAtendimento" ADD CONSTRAINT "RespostaFormularioAtendimento_atendimentoId_tenantId_ofert_fkey" FOREIGN KEY ("atendimentoId", "tenantId", "ofertaServicoId") REFERENCES "Atendimento"("id", "tenantId", "ofertaServicoId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RespostaFormularioAtendimento" ADD CONSTRAINT "RespostaFormularioAtendimento_formularioId_tenantId_oferta_fkey" FOREIGN KEY ("formularioId", "tenantId", "ofertaServicoId") REFERENCES "FormularioOferta"("id", "tenantId", "ofertaServicoId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RespostaFormularioAtendimento" ADD CONSTRAINT "RespostaFormularioAtendimento_preenchidoPorVinculoId_tenan_fkey" FOREIGN KEY ("preenchidoPorVinculoId", "tenantId") REFERENCES "VinculoProfissional"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoAtendimento" ADD CONSTRAINT "EventoAtendimento_atendimentoId_tenantId_fkey" FOREIGN KEY ("atendimentoId", "tenantId") REFERENCES "Atendimento"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoAtendimento" ADD CONSTRAINT "EventoAtendimento_autorVinculoId_tenantId_fkey" FOREIGN KEY ("autorVinculoId", "tenantId") REFERENCES "VinculoProfissional"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoAgendamento" ADD CONSTRAINT "EventoAgendamento_agendamentoId_tenantId_fkey" FOREIGN KEY ("agendamentoId", "tenantId") REFERENCES "Agendamento"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoAgendamento" ADD CONSTRAINT "EventoAgendamento_autorCidadaoId_fkey" FOREIGN KEY ("autorCidadaoId") REFERENCES "Cidadao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoAgendamento" ADD CONSTRAINT "EventoAgendamento_autorVinculoId_tenantId_fkey" FOREIGN KEY ("autorVinculoId", "tenantId") REFERENCES "VinculoProfissional"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificacaoAgendamento" ADD CONSTRAINT "NotificacaoAgendamento_agendamentoId_tenantId_fkey" FOREIGN KEY ("agendamentoId", "tenantId") REFERENCES "Agendamento"("id", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;
