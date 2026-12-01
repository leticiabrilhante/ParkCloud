import './style.css'
import { supabase, configurado } from './supabaseClient.js'
import { gerarComprovante } from './comprovante.js'

const $ = (s) => document.querySelector(s)
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmt = (d) => (d ? new Date(d).toLocaleString('pt-BR') : '—')
const normPlaca = (p) => p.toUpperCase().replace(/[^A-Z0-9]/g, '')
const dur = (m) => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`
const ATIVOS = ['EM_ABERTO', 'PAGO']
const SEL = '*, veiculos(placa,categoria,modelo), vagas(codigo,setor), tarifas(*)'

function toast(msg, tipo = 'ok') {
  const t = $('#toast')
  t.textContent = msg
  t.className = `show ${tipo}`
  clearTimeout(toast.id)
  toast.id = setTimeout(() => (t.className = ''), 4500)
}
const run = (fn) => async (...a) => {
  try { await fn(...a) } catch (e) { console.error(e); toast(e.message || 'Erro inesperado', 'err') }
}

// ---------- regras de negócio ----------
async function ativos() {
  const { data, error } = await supabase.from('tickets').select(SEL).in('status', ATIVOS).order('data_hora_entrada', { ascending: false })
  if (error) throw error
  return data
}
async function achar(q) {
  const cod = q.trim().toUpperCase(), placa = normPlaca(q)
  return (await ativos()).find((t) => t.codigo_ticket === cod || t.veiculos.placa === placa)
}
function calcular(t, agora = new Date()) {
  const tar = t.tarifas
  const min = Math.max(0, Math.floor((agora - new Date(t.data_hora_entrada)) / 60000))
  if (min <= tar.tolerancia_min) return { min, valor: 0 }
  const extra = Math.max(0, Math.ceil(min / 60) - tar.horas_base)
  return { min, valor: Math.round((Number(tar.valor_base) + extra * Number(tar.valor_hora_adicional)) * 100) / 100 }
}
// evita violar CHECK (>= entrada) caso o relógio do navegador esteja atrasado
const agoraSeguro = (t) => new Date(Math.max(Date.now(), new Date(t.data_hora_entrada).getTime())).toISOString()

// monta os dados do comprovante a partir de um ticket já pago
const dadosComprovante = (t) => ({
  codigo: t.codigo_ticket, placa: t.veiculos.placa, vaga: t.vagas.codigo, setor: t.vagas.setor,
  cancelaEntrada: t.cancela_entrada, entrada: t.data_hora_entrada, pagamento: t.data_hora_pagamento,
  permanenciaMin: Math.max(0, Math.floor((new Date(t.data_hora_pagamento) - new Date(t.data_hora_entrada)) / 60000)),
  valor: t.valor_calculado, forma: t.forma_pagamento, canal: t.canal_pagamento, toleranciaMin: t.tarifas.tolerancia_min,
})

// ---------- navegação ----------
function show(id) {
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === id))
  document.querySelectorAll('main section').forEach((s) => (s.hidden = s.id !== id))
  if (id === 'painel') run(loadPainel)()
  if (id === 'tarifas') run(loadTarifas)()
}
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => show(b.dataset.tab)))

// ---------- painel ----------
let listaPainel = []
$('#ativos').onclick = run(async (e) => {
  const b = e.target.closest('[data-pdf]')
  const t = b && listaPainel.find((x) => x.id === b.dataset.pdf)
  if (t) gerarComprovante(dadosComprovante(t))
})
async function loadPainel() {
  const { data: vagas, error } = await supabase.from('vagas').select('codigo,tipo_vaga,status').order('codigo')
  if (error) throw error
  const n = (s) => vagas.filter((v) => v.status === s).length
  $('#stats').innerHTML = [['Vagas', vagas.length], ['Livres', n('LIVRE')], ['Ocupadas', n('OCUPADA')], ['Em manutenção', n('MANUTENCAO')]]
    .map(([k, v]) => `<div class="stat"><b>${v}</b>${k}</div>`).join('')
  $('#mapa').innerHTML = vagas.map((v) => `<i class="v ${v.status}" title="${esc(v.codigo)} — ${v.tipo_vaga} — ${v.status}">${esc(v.codigo.split('-')[1] || v.codigo)}</i>`).join('')
  const lista = await ativos()
  listaPainel = lista
  $('#ativos').innerHTML = lista.length
    ? `<tr><th>Ticket</th><th>Placa</th><th>Vaga</th><th>Entrada</th><th>Tempo</th><th>Status</th><th>Comprovante</th></tr>` +
      lista.map((t) => `<tr><td>${esc(t.codigo_ticket)}</td><td>${esc(t.veiculos.placa)}</td><td>${esc(t.vagas.codigo)}</td><td>${fmt(t.data_hora_entrada)}</td><td>${dur(calcular(t).min)}</td><td>${t.status}</td><td>${t.status === 'PAGO' ? `<button class="btn mini" data-pdf="${t.id}">Baixar PDF</button>` : '<span class="muted">Pague primeiro</span>'}</td></tr>`).join('')
    : `<tr><td class="muted">Nenhum veículo no pátio. Registre uma entrada na aba Entrada.</td></tr>`
}

// ---------- entrada ----------
$('#f-entrada').onsubmit = run(async (e) => {
  e.preventDefault()
  const btn = e.submitter; btn.disabled = true
  try {
    const placa = normPlaca($('#e-placa').value)
    if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(placa)) throw new Error('Placa inválida. Use o formato ABC1234 ou ABC1D23.')
    const categoria = $('#e-cat').value

    let { data: v, error } = await supabase.from('veiculos').select('*').eq('placa', placa).maybeSingle()
    if (error) throw error
    if (!v) {
      ;({ data: v, error } = await supabase.from('veiculos')
        .insert({ placa, categoria, modelo: $('#e-modelo').value || null, cor: $('#e-cor').value || null }).select().single())
      if (error) throw error
    }
    const { data: jaAtivo, error: e2 } = await supabase.from('tickets').select('id').eq('veiculo_id', v.id).in('status', ATIVOS).limit(1)
    if (e2) throw e2
    if (jaAtivo.length) throw new Error(`O veículo ${placa} já tem um ticket ativo.`)

    const { data: tarifa, error: e3 } = await supabase.from('tarifas').select('*').eq('categoria_veiculo', v.categoria).eq('ativa', true).maybeSingle()
    if (e3) throw e3
    if (!tarifa) throw new Error(`Não há tarifa ativa para a categoria ${v.categoria}.`)

    const escolha = $('#e-tipo').value
    const tipo = escolha !== 'AUTO' ? escolha : v.categoria === 'MOTO' ? 'MOTO' : 'COMUM'
    const { data: vaga, error: e4 } = await supabase.from('vagas').select('*').eq('status', 'LIVRE').eq('tipo_vaga', tipo).order('codigo').limit(1).maybeSingle()
    if (e4) throw e4
    if (!vaga) throw new Error(`Sem vagas livres do tipo ${tipo}.`)

    const codigo = 'PC' + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).toUpperCase().slice(2, 4)
    const { data: t, error: e5 } = await supabase.from('tickets')
      .insert({ veiculo_id: v.id, vaga_id: vaga.id, tarifa_id: tarifa.id, codigo_ticket: codigo, cancela_entrada: $('#e-cancela').value })
      .select(SEL).single()
    if (e5) throw e5
    const { error: e6 } = await supabase.from('vagas').update({ status: 'OCUPADA' }).eq('id', vaga.id)
    if (e6) throw e6

    $('#e-result').innerHTML = `<div class="ticket"><span class="muted">Ticket emitido — cancela liberada</span><span class="cod">${esc(t.codigo_ticket)}</span>
      <span>Placa <b>${esc(placa)}</b> · Vaga <b>${esc(vaga.codigo)}</b> (${esc(vaga.setor)})</span><span>Entrada: ${fmt(t.data_hora_entrada)}</span>
      <span>Tolerância: ${tarifa.tolerancia_min} min</span></div>`
    $('#f-entrada').reset()
    toast('Ticket emitido.')
  } finally { btn.disabled = false }
})

// ---------- pagamento ----------
let atual = null
$('#f-pg').onsubmit = run(async (e) => {
  e.preventDefault()
  const t = await achar($('#pg-q').value)
  const box = $('#pg-result')
  if (!t) { atual = null; box.innerHTML = '<p class="muted">Nenhum ticket ativo com esse código ou placa.</p>'; return }
  atual = t
  const c = calcular(t)
  box.innerHTML = `<div class="ticket"><span class="cod">${esc(t.codigo_ticket)}</span>
    <span>Placa <b>${esc(t.veiculos.placa)}</b> · Vaga <b>${esc(t.vagas.codigo)}</b></span>
    <span>Entrada: ${fmt(t.data_hora_entrada)} · Permanência: ${dur(c.min)}</span>
    <span class="valor">${brl(c.valor)}</span>
    ${t.status === 'PAGO' ? '<span class="muted">Este ticket já foi pago em ' + fmt(t.data_hora_pagamento) + '. Pagar de novo só é necessário se a tolerância de saída expirou.</span>' : ''}
    ${c.valor > 0 ? `<div class="form" style="padding:0;border:0;background:none"><label>Forma
      <select id="pg-forma"><option>PIX</option><option>CREDITO</option><option>DEBITO</option><option>TAG_AUTOMATICA</option></select></label>
      <label>Canal <select id="pg-canal"><option>TOTEM</option><option>APP</option><option>TAG_AUTOMATICA</option></select></label></div>` : '<span class="muted">Dentro da tolerância: nenhum valor a pagar.</span>'}
    <div class="acoes"><button class="btn" id="btn-pagar">${c.valor > 0 ? 'Confirmar pagamento' : 'Validar ticket'}</button></div></div>`
  $('#btn-pagar').onclick = run(pagar)
})
async function pagar() {
  const t = atual
  const c = calcular(t)
  const pago = c.valor > 0
  const quando = agoraSeguro(t)
  const forma = pago ? $('#pg-forma').value : null
  const canal = pago ? $('#pg-canal').value : null
  const { error } = await supabase.from('tickets').update({
    status: 'PAGO', valor_calculado: c.valor, data_hora_pagamento: quando, forma_pagamento: forma, canal_pagamento: canal,
  }).eq('id', t.id)
  if (error) throw error
  const dados = {
    codigo: t.codigo_ticket, placa: t.veiculos.placa, vaga: t.vagas.codigo, setor: t.vagas.setor,
    cancelaEntrada: t.cancela_entrada, entrada: t.data_hora_entrada, pagamento: quando,
    permanenciaMin: c.min, valor: c.valor, forma, canal, toleranciaMin: t.tarifas.tolerancia_min,
  }
  $('#pg-result').innerHTML = `<div class="ticket"><span class="muted">Pagamento registrado</span><span class="valor">${brl(c.valor)}</span>
    <span>Siga para a cancela de saída dentro de ${t.tarifas.tolerancia_min} minutos.</span>
    <div class="acoes"><button class="btn" id="btn-pdf">Baixar comprovante (PDF)</button></div></div>`
  $('#btn-pdf').onclick = run(async () => gerarComprovante(dados))
  atual = null
  toast('Pagamento confirmado.')
}

// ---------- saída ----------
$('#f-saida').onsubmit = run(async (e) => {
  e.preventDefault()
  const t = await achar($('#s-q').value)
  if (!t) throw new Error('Nenhum ticket ativo com esse código ou placa.')
  if (t.status !== 'PAGO') throw new Error('Ticket não pago. Pague no totem ou no app antes de sair.')
  const limite = new Date(t.data_hora_pagamento).getTime() + t.tarifas.tolerancia_min * 60000
  if (Date.now() > limite) throw new Error('A tolerância após o pagamento expirou. Refaça o pagamento na aba Pagamento.')
  const { error } = await supabase.from('tickets').update({ status: 'FINALIZADO', data_hora_saida: agoraSeguro(t), cancela_saida: $('#s-cancela').value }).eq('id', t.id)
  if (error) throw error
  const { error: e2 } = await supabase.from('vagas').update({ status: 'LIVRE' }).eq('id', t.vaga_id)
  if (e2) throw e2
  $('#s-result').innerHTML = `<div class="ticket"><span class="muted">Cancela liberada</span><span class="cod">${esc(t.veiculos.placa)}</span><span>Vaga ${esc(t.vagas.codigo)} liberada. Boa viagem!</span><div class="acoes"><button class="btn" id="btn-pdf-saida">Baixar comprovante (PDF)</button></div></div>`
  $('#btn-pdf-saida').onclick = run(async () => gerarComprovante(dadosComprovante(t)))
  $('#f-saida').reset()
  toast('Saída liberada.')
})

// ---------- tarifas ----------
async function loadTarifas() {
  const { data, error } = await supabase.from('tarifas').select('*').order('categoria_veiculo')
  if (error) throw error
  $('#t-tarifas').innerHTML = `<tr><th>Categoria</th><th>Tolerância</th><th>Valor base</th><th>Horas base</th><th>Hora adicional</th><th>Ativa</th></tr>` +
    data.map((t) => `<tr><td>${t.categoria_veiculo}</td><td>${t.tolerancia_min} min</td><td>${brl(t.valor_base)}</td><td>${t.horas_base} h</td><td>${brl(t.valor_hora_adicional)}</td><td>${t.ativa ? 'Sim' : 'Não'}</td></tr>`).join('')
}

// ---------- início ----------
if (!configurado) $('#aviso').hidden = false
else run(loadPainel)()
