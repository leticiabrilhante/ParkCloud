-- Row-Level Security (RLS)
-- ATENÇÃO: políticas de DEMONSTRAÇÃO. O app não tem login, então o papel "anon"
-- recebe as permissões mínimas que o fluxo precisa (sem DELETE em nenhuma tabela).
-- Em produção: use Supabase Auth e restrinja as políticas ao papel "authenticated".
ALTER TABLE public.veiculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vagas    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarifas  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "leitura veiculos" ON public.veiculos FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "leitura vagas"    ON public.vagas    FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "leitura tarifas"  ON public.tarifas  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "leitura tickets"  ON public.tickets  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "cadastro veiculos" ON public.veiculos FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "emissao tickets"   ON public.tickets  FOR INSERT TO anon, authenticated WITH CHECK (status = 'EM_ABERTO');
CREATE POLICY "atualiza tickets"  ON public.tickets  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "atualiza vagas"    ON public.vagas    FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- Permissões de acesso às tabelas (necessárias além do RLS; evitam erro 401)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.veiculos TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.tickets  TO anon, authenticated;
GRANT SELECT, UPDATE ON public.vagas   TO anon, authenticated;
GRANT SELECT ON public.tarifas TO anon, authenticated;
