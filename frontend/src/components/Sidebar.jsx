import { useDados } from '../data/contexto'
import { api, apagarToken } from '../services/api'
import icone from '../assets/icone-reparos.svg'

// Encerra o token na API (se ainda valer) e volta para a tela de entrar.
function sair(e) {
  e.preventDefault()
  api('/logout', { method: 'POST' })
    .catch(() => {})
    .finally(() => {
      apagarToken()
      window.location.hash = '/entrar'
    })
}

const ITENS = [
  { id: 'inicio', rotulo: 'Início', icone: 'ph-house', href: '#/' },
  { id: 'painel', rotulo: 'OS pendentes', icone: 'ph-kanban', href: '#/pendentes' },
  { id: 'os', rotulo: 'Buscar OS', icone: 'ph-magnifying-glass', href: '#/os' },
  { id: 'nova', rotulo: 'Abrir OS', icone: 'ph-plus-circle', href: '#/os/nova' },
  { id: 'clientes', rotulo: 'Clientes', icone: 'ph-users', href: '#/clientes' },
]

// Só para o admin: equipe, configurações da assistência e registro de atividade.
const ITENS_ADMIN = [
  { id: 'equipe', rotulo: 'Equipe', icone: 'ph-users-three', href: '#/equipe' },
  { id: 'atividades', rotulo: 'Atividades', icone: 'ph-list-magnifying-glass', href: '#/atividades' },
]

function iniciais(nome = '') {
  const partes = nome.trim().split(/\s+/)
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes.at(-1)[0] : '')).toUpperCase()
}

// Navegação principal da área da assistência (ReparOSSidebar, nav v2).
// Estilo em .sidebar (index.css): fixa no desktop, gaveta no celular quando `aberta`.
export default function Sidebar({ ativo, aberta = false }) {
  const { painel, usuario, admin } = useDados()
  // Contagem do painel da API (/api/painel), sem carregar a lista de OS.
  const pendentes = painel?.pendentes ?? 0

  return (
    <nav id="menu-principal" className={`sidebar${aberta ? ' aberta' : ''}`} aria-label="Menu principal">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px 18px' }}>
        <img src={icone} alt="" width={32} height={32} style={{ flex: 'none', borderRadius: 8 }} />
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2, minWidth: 0 }}>
          <span className="truncar" style={{ fontWeight: 600, fontSize: 14.5 }}>
            {usuario?.assistencia?.nome ?? 'ReparOS'}
          </span>
          <span style={{ fontSize: 11.5, color: 'var(--color-neutral-500)' }}>ReparOS</span>
        </div>
      </div>

      {[...ITENS, ...(admin ? ITENS_ADMIN : [])].map((item) => {
        const marcado = item.id === ativo
        return (
          <a
            key={item.id}
            href={item.href}
            aria-current={marcado ? 'page' : undefined}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              height: 36,
              padding: '0 10px',
              borderRadius: 'var(--radius-md)',
              fontSize: 13.5,
              color: marcado ? 'var(--color-accent-200)' : 'var(--color-neutral-400)',
              background: marcado ? 'var(--color-accent-900)' : 'transparent',
              boxShadow: marcado ? 'inset 2px 0 0 var(--color-accent)' : 'none',
            }}
          >
            <i className={`ph ${item.icone}`} style={{ fontSize: 18 }} aria-hidden="true" />
            <span style={{ flex: 1 }}>{item.rotulo}</span>
            {item.id === 'painel' && pendentes > 0 && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '1px 7px',
                  borderRadius: 999,
                  background: 'var(--color-neutral-800)',
                  color: 'var(--color-neutral-300)',
                }}
              >
                {pendentes}
                <span className="sr-only"> pendentes</span>
              </span>
            )}
          </a>
        )
      })}

      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 8px',
          borderTop: '1px solid var(--color-neutral-900)',
        }}
      >
        <span className="avatar" style={{ width: 30, height: 30, fontSize: 12, background: 'var(--color-neutral-800)', color: 'var(--color-neutral-200)' }}>
          {iniciais(usuario?.nome)}
        </span>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', lineHeight: 1.25, minWidth: 0 }}>
          <span className="truncar" style={{ fontSize: 13 }}>
            {usuario?.nome ?? '…'}
          </span>
          <span style={{ fontSize: 11.5, color: 'var(--color-neutral-500)' }}>{usuario?.perfil_rotulo ?? ''}</span>
        </div>
        <a className="btn btn-icon" style={{ width: 30, height: 30, color: 'var(--color-neutral-500)' }} href="#/entrar" onClick={sair} title="Sair" aria-label="Sair">
          <i className="ph ph-sign-out" aria-hidden="true" />
        </a>
      </div>
      {/* Termos e política sempre disponíveis no sistema (Marco Civil, art. 7º, XI). */}
      <div style={{ display: 'flex', gap: 12, padding: '0 8px 4px', fontSize: 11.5 }}>
        <a href="#/termos" target="_blank" rel="noreferrer" style={{ color: 'var(--color-neutral-500)' }}>
          Termos de uso<span className="sr-only"> (abre em nova guia)</span>
        </a>
        <a href="#/privacidade" target="_blank" rel="noreferrer" style={{ color: 'var(--color-neutral-500)' }}>
          Privacidade<span className="sr-only"> (abre em nova guia)</span>
        </a>
      </div>
    </nav>
  )
}
