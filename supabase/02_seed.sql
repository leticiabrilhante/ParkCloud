-- Dados iniciais: tarifas e vagas
INSERT INTO public.tarifas (categoria_veiculo, tolerancia_min, valor_base, horas_base, valor_hora_adicional) VALUES
  ('CARRO', 15, 10.00, 3, 3.00),
  ('MOTO', 15, 5.00, 3, 1.50),
  ('UTILITARIO', 15, 14.00, 3, 4.00);

INSERT INTO public.vagas (codigo, setor, tipo_vaga)
SELECT 'G1-A' || lpad(i::text, 2, '0'), 'Edifício Garagem G1', 'COMUM' FROM generate_series(1, 24) i;
INSERT INTO public.vagas (codigo, setor, tipo_vaga)
SELECT 'T-P' || lpad(i::text, 2, '0'), 'Térreo', 'PCD' FROM generate_series(1, 4) i;
INSERT INTO public.vagas (codigo, setor, tipo_vaga)
SELECT 'T-I' || lpad(i::text, 2, '0'), 'Térreo', 'IDOSO' FROM generate_series(1, 4) i;
INSERT INTO public.vagas (codigo, setor, tipo_vaga)
SELECT 'T-E' || lpad(i::text, 2, '0'), 'Térreo', 'ELETRICO' FROM generate_series(1, 4) i;
INSERT INTO public.vagas (codigo, setor, tipo_vaga)
SELECT 'T-M' || lpad(i::text, 2, '0'), 'Térreo', 'MOTO' FROM generate_series(1, 8) i;
