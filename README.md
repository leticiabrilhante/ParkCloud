# Park Cloud — Estacionamento Autônomo

Aplicação web do projeto **Park Cloud** (FICR — Redes de Computadores e Cloud Computing), integrada ao **Supabase (PostgreSQL, plano Free)** via SDK oficial `@supabase/supabase-js`. Implementa o modelo da Parte 1 (VEICULO, VAGA, TARIFA, TICKET) e o fluxo autônomo: **entrada → pagamento → saída**.

## O que o sistema faz

| Aba | Função |
|---|---|
| Painel | Lotação em tempo real, mapa de vagas e tickets ativos (com botão de comprovante para os já pagos) |
| Entrada | Lê a placa, cadastra o veículo (se novo), aloca vaga livre, vincula a tarifa e emite o ticket |
| Pagamento | Busca por código/placa, calcula o valor pela tarifa, registra forma/canal e permite **baixar o comprovante em PDF** |
| Saída | Valida pagamento e tolerância, finaliza o ticket, libera a vaga e oferece o comprovante em PDF |
| Tarifas | Consulta das regras de cobrança por categoria |

**Cálculo:** dentro da `tolerancia_min` = grátis; acima disso, `valor_base` (cobre `horas_base`) + `valor_hora_adicional` por hora ou fração excedente.

## Pré-requisitos

- [Node.js](https://nodejs.org) 18 ou superior
- [VS Code](https://code.visualstudio.com)
- Conta gratuita no [Supabase](https://supabase.com) (sem cartão)

## Passo a passo

### 1. Criar o banco no Supabase
1. Em supabase.com, crie um **New project** (plano Free).
2. Abra **SQL Editor** e execute, **nesta ordem**, o conteúdo de:
   1. `supabase/01_schema.sql` — tabelas, restrições e índices parciais
   2. `supabase/02_seed.sql` — tarifas e 44 vagas de exemplo
   3. `supabase/03_rls.sql` — Row-Level Security

### 2. Configurar as credenciais
1. No Supabase: **Project Settings → API** e copie a *Project URL* e a chave *anon public*.
2. Na raiz do projeto, copie `.env.example` para `.env` e preencha:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
   O `.env` já está no `.gitignore`. Nunca use a chave `service_role` no front-end.

### 3. Rodar
No terminal do VS Code (`Ctrl+'`):
```bash
npm install
npm run dev
```
Abra o endereço exibido (normalmente http://localhost:5173).

### 4. Testar o fluxo
1. **Entrada:** placa `ABC1D23`, categoria Carro → anote o código do ticket.
2. **Painel:** a vaga aparece ocupada (vermelha).
3. **Pagamento:** busque pelo código ou placa e confirme. Dentro de 15 min o valor é R$ 0,00. Clique em **Baixar comprovante (PDF)** (o botão também está no Painel e na Saída).
4. **Saída:** libere a cancela; a vaga volta a ficar livre.

Para simular permanência longa, altere `data_hora_entrada` de um ticket no **Table Editor** do Supabase.

## Deploy

### GitHub Pages (já configurado)
O workflow `.github/workflows/deploy.yml` compila o projeto e publica em `https://SEU-USUARIO.github.io/ParkCloud/`.
1. No repositório: **Settings → Secrets and variables → Actions → New repository secret**. Crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os valores do `.env`.
2. **Settings → Pages → Source: GitHub Actions**.
3. Faça `git push`. Acompanhe na aba **Actions**; ao ficar verde, o site está no ar.
> Se o repositório não se chamar `ParkCloud`, troque `VITE_BASE` no `deploy.yml`.

### Vercel / Netlify
Build command `npm run build`, pasta de saída `dist`. Cadastre as duas variáveis `VITE_...` nas configurações da plataforma.

## Estrutura
```
park-cloud/
├── index.html
├── vite.config.js
├── .github/workflows/deploy.yml
├── package.json
├── .env.example
├── src/ (main.js, comprovante.js, supabaseClient.js, style.css)
└── supabase/ (01_schema.sql, 02_seed.sql, 03_rls.sql)
```

## Observações importantes
- **RLS de demonstração:** como não há login, o papel `anon` pode ler, inserir e atualizar (nunca excluir). Para produção, adicione Supabase Auth e restrinja as políticas a `authenticated`.
- **Concorrência:** a alocação de vaga é feita no cliente. Os índices únicos parciais impedem dois tickets ativos na mesma vaga/veículo; em caso de colisão, o app exibe erro e basta repetir. O ideal em produção é mover o fluxo para uma função SQL (RPC) transacional.
- **Plano Free:** projetos são pausados após 7 dias sem uso. Acesse o painel do Supabase periodicamente para reativá-lo.
- **Comprovante:** o PDF (gerado com jsPDF, no navegador) é um recibo sem valor fiscal. Nota fiscal oficial exige CNPJ, certificado digital e integração com a prefeitura/SEFAZ.
- O status `ISENTO` existe no modelo, mas não é usado pelo fluxo atual (permanência dentro da tolerância é registrada como `PAGO` com valor 0).
