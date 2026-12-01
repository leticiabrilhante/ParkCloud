-- Park Cloud — Modelo lógico (PostgreSQL / Supabase)
CREATE TABLE public.veiculos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  placa VARCHAR(8) NOT NULL UNIQUE,
  categoria VARCHAR(20) NOT NULL CHECK (categoria IN ('CARRO','MOTO','UTILITARIO')),
  modelo VARCHAR(60),
  cor VARCHAR(30),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.vagas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(10) NOT NULL UNIQUE,
  setor VARCHAR(40) NOT NULL,
  tipo_vaga VARCHAR(20) NOT NULL CHECK (tipo_vaga IN ('COMUM','MOTO','PCD','IDOSO','ELETRICO')),
  status VARCHAR(20) NOT NULL DEFAULT 'LIVRE' CHECK (status IN ('LIVRE','OCUPADA','MANUTENCAO'))
);

CREATE TABLE public.tarifas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  categoria_veiculo VARCHAR(20) NOT NULL UNIQUE CHECK (categoria_veiculo IN ('CARRO','MOTO','UTILITARIO')),
  tolerancia_min INTEGER NOT NULL CHECK (tolerancia_min >= 0),
  valor_base NUMERIC(10,2) NOT NULL CHECK (valor_base >= 0),
  horas_base INTEGER NOT NULL CHECK (horas_base > 0),
  valor_hora_adicional NUMERIC(10,2) NOT NULL CHECK (valor_hora_adicional >= 0),
  ativa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE public.tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  veiculo_id UUID NOT NULL REFERENCES public.veiculos(id) ON DELETE RESTRICT,
  vaga_id UUID NOT NULL REFERENCES public.vagas(id) ON DELETE RESTRICT,
  tarifa_id UUID NOT NULL REFERENCES public.tarifas(id) ON DELETE RESTRICT,
  codigo_ticket VARCHAR(20) NOT NULL UNIQUE,
  cancela_entrada VARCHAR(30) NOT NULL,
  cancela_saida VARCHAR(30),
  data_hora_entrada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data_hora_pagamento TIMESTAMPTZ,
  data_hora_saida TIMESTAMPTZ,
  valor_calculado NUMERIC(10,2) CHECK (valor_calculado >= 0),
  forma_pagamento VARCHAR(20) CHECK (forma_pagamento IN ('PIX','CREDITO','DEBITO','TAG_AUTOMATICA')),
  canal_pagamento VARCHAR(20) CHECK (canal_pagamento IN ('TOTEM','APP','TAG_AUTOMATICA')),
  status VARCHAR(20) NOT NULL DEFAULT 'EM_ABERTO' CHECK (status IN ('EM_ABERTO','PAGO','FINALIZADO','ISENTO')),
  CHECK (data_hora_pagamento IS NULL OR data_hora_pagamento >= data_hora_entrada),
  CHECK (data_hora_saida IS NULL OR data_hora_saida >= data_hora_entrada)
);

-- Uma vaga / um veículo não podem ter dois tickets ativos ao mesmo tempo
CREATE UNIQUE INDEX uq_ticket_ativo_vaga ON public.tickets (vaga_id) WHERE status IN ('EM_ABERTO','PAGO');
CREATE UNIQUE INDEX uq_ticket_ativo_veiculo ON public.tickets (veiculo_id) WHERE status IN ('EM_ABERTO','PAGO');
