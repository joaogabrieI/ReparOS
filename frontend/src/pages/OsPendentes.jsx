import { useEffect, useState } from 'react'
import Layout from '../components/Layout'
import Pill from '../components/Pill'
import { navegar } from '../components/roteador'
import { useDados } from '../data/contexto'
import { detalhar, estaParada } from '../data/regras'
import { corStatus, DIAS_PARADA, iconeEquipamento, PENDENTES, infoStatus } from '../data/status'
import { retirada, tempoNaEtapa } from '../data/formato'
import { listarOrdens } from '../services/ordens'

const GRID = '150px minmax(0,1fr) minmax(0,1.1fr) minmax(0,1.4fr) 150px 190px'
const PERIGO = 'oklch(0.82 0.12 25)'

// OS não entregues agrupadas por status, com destaque para as paradas (RF21, RF24).
// As contagens vêm do painel da API (/api/painel) e as linhas, da lista de pendentes (/api/ordens-servico?pendentes=1),
// buscadas ao abrir a tela. A busca e o filtro de paradas também são feitos na API.
export default function OsPendentes({ buscaInicial = '' }) {
  const { painel, recarregar, erro: erroDados } = useDados()
  const [busca, setBusca] = useState(buscaInicial)
  const [soParadas, setSoParadas] = useState(false)
  const [pendentes, setPendentes] = useState(null)
  const [encontradas, setEncontradas] = useState(null)
  const [erro, setErro] = useState('')

  const filtrando = Boolean(busca.trim()) || soParadas
  const total = painel?.pendentes ?? pendentes?.length ?? 0
  const nParadas = painel?.paradas ?? 0

  useEffect(() => {
    let ativo = true
    recarregar()
    listarOrdens({ pendentes: true })
      .then((lista) => ativo && setPendentes(lista.map(detalhar)))
      .catch((e) => ativo && setErro(e.message))
    return () => {
      ativo = false
    }
  }, [recarregar])

  useEffect(() => {
    if (!busca.trim() && !soParadas) return
    let ativo = true
    const espera = setTimeout(() => {
      listarOrdens({ pendentes: true, busca, paradas: soParadas })
        .then((lista) => {
          if (!ativo) return
          setEncontradas(lista.map(detalhar))
          setErro('')
        })
        .catch((e) => ativo && setErro(e.message))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [busca, soParadas])

  // Enquanto a busca não volta, a lista mostra o resultado anterior.
  const visiveis = (filtrando ? (encontradas ?? pendentes) : pendentes) ?? []

  const contagem = PENDENTES.map((status) => ({ status, n: painel?.por_status[status] ?? 0 }))
  // A recusa e o cancelamento só aparecem na faixa quando existir alguma OS neles.
  const faixa = contagem.filter((c) => !['orcamento_recusado', 'cancelada'].includes(c.status) || c.n > 0)
  const grupos = PENDENTES.map((status) => ({ status, linhas: visiveis.filter((o) => o.status === status) })).filter((g) => g.linhas.length)

  return (
    <Layout
      ativo="painel"
      trilha="OS pendentes"
      acoes={
        <>
          <div className="input-icone" style={{ width: 340 }}>
            <i className="ph ph-magnifying-glass" />
            <input
              className="input"
              style={{ minHeight: 34 }}
              placeholder="Nº da OS, cliente ou equipamento"
              aria-label="Buscar OS pendentes"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <a className="btn btn-primary" href="#/os/nova">
            <i className="ph ph-plus" />
            Abrir OS
          </a>
        </>
      }
    >
      <div className="pagina" style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <h1 className="pagina-titulo">OS pendentes</h1>
          <div className="pagina-subtitulo">
            {total} {total === 1 ? 'ordem não entregue' : 'ordens não entregues'}, agrupadas por status
          </div>
        </div>

        {nParadas > 0 && (
          <div className="aviso aviso-perigo">
            <i className="ph ph-clock-countdown" style={{ color: PERIGO, fontSize: 19 }} />
            <span style={{ flex: 1 }}>
              <b style={{ fontWeight: 500 }}>{nParadas === 1 ? '1 OS parada' : `${nParadas} OS paradas`}</b>{' '}
              <span style={{ color: 'var(--color-neutral-400)' }}>na mesma etapa há mais de {DIAS_PARADA} dias, destacadas abaixo</span>
            </span>
            <button className="btn btn-link" onClick={() => setSoParadas(!soParadas)}>
              {soParadas ? 'Mostrar todas' : 'Mostrar só paradas'}
            </button>
          </div>
        )}

        <div className="faixa-status" style={{ display: 'grid', gridTemplateColumns: `repeat(${faixa.length},minmax(0,1fr))`, gap: 8 }}>
          {faixa.map(({ status, n }) => (
            <div
              key={status}
              className="painel"
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 'var(--radius-md)', opacity: n ? 1 : 0.55 }}
            >
              <span style={{ width: 8, height: 8, borderRadius: 2, flex: 'none', alignSelf: 'flex-start', marginTop: 4, background: corStatus(status) }} />
              <span style={{ fontSize: 12, color: 'var(--color-neutral-400)', lineHeight: 1.25, flex: 1 }}>{infoStatus(status).rotulo}</span>
              <span style={{ fontSize: 20, fontWeight: 500 }}>{n}</span>
            </div>
          ))}
        </div>

        <div className="painel tabela">
          <div className="tabela-cabecalho" style={{ gridTemplateColumns: GRID, padding: '9px 18px' }}>
            <span>OS</span>
            <span>Cliente</span>
            <span>Equipamento</span>
            <span>Problema relatado</span>
            <span>Na etapa há</span>
            <span style={{ textAlign: 'right' }}>Próxima ação</span>
          </div>

          {(erro || erroDados) && (
            <div className="erro-campo" role="alert" style={{ padding: 18, marginTop: 0 }}>
              {erro || erroDados}
            </div>
          )}
          {grupos.length === 0 && !erro && !erroDados && (
            <div style={{ padding: '28px 18px', textAlign: 'center', color: 'var(--color-neutral-500)' }} role="status">
              {pendentes ? 'Nenhuma OS encontrada.' : 'Carregando…'}
            </div>
          )}

          {grupos.map((g) => (
            <div key={g.status}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '5px 18px',
                  background: 'var(--color-bg)',
                  borderBottom: '1px solid var(--color-neutral-900)',
                }}
              >
                <Pill status={g.status} />
                <span style={{ fontSize: 12.5, color: 'var(--color-neutral-500)' }}>{g.linhas.length} OS</span>
              </div>
              {g.linhas.map((o) => (
                <LinhaPendente key={o.id} ordem={o} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </Layout>
  )
}

function LinhaPendente({ ordem: o }) {
  const parada = estaParada(o)
  const aberta = o.status === 'aberta'
  return (
    <button
      className="tabela-linha"
      onClick={() => navegar(`/os/${o.id}`)}
      style={{
        gridTemplateColumns: GRID,
        padding: '7px 18px',
        background: parada ? 'oklch(0.8 0.12 25 / 0.06)' : undefined,
        boxShadow: parada ? 'inset 2px 0 0 oklch(0.75 0.13 25)' : 'none',
      }}
    >
      <span className="mono">{o.numero}</span>
      <span style={{ fontWeight: 500 }}>{o.cliente?.nome}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <i className={`ph ${iconeEquipamento(o.equipamento?.tipo)}`} style={{ color: 'var(--color-neutral-500)', fontSize: 17 }} />
        <span className="truncar">{o.equipamento?.modelo}</span>
      </span>
      <span className="truncar" style={{ color: 'var(--color-neutral-400)' }}>
        {o.problema_relatado}
      </span>
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 13,
          color: parada ? PERIGO : 'var(--color-neutral-400)',
          fontWeight: parada ? 500 : 400,
        }}
      >
        <i className={`ph ${parada ? 'ph-warning' : aberta ? 'ph-truck' : 'ph-clock'}`} />
        {aberta && o.retirada_agendada ? retirada(o.retirada_agendada) : tempoNaEtapa(o.diasNaEtapa)}
      </span>
      <span style={{ textAlign: 'right', fontSize: 13, color: 'var(--color-accent-300)' }}>{infoStatus(o.status).proximaAcao} →</span>
    </button>
  )
}
