import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  Activity, AlertTriangle, ArrowDown, ArrowRight, BadgeCheck, Braces, Check,
  ChevronDown, CirclePause, CirclePlay, Clock3, Code2, Database, Download, Eraser,
  Gauge, GitBranch, Info, Layers3, Pencil, Play, Plus, RotateCcw, Save, Server,
  Settings2, ShieldCheck, Sparkles, Terminal, Trash2, Trophy, Upload, X, Zap,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'
type StageId = 'client' | 'jackson' | 'controller' | 'service' | 'repository' | 'database' | 'response'
type StatusTone = 'idle' | 'active' | 'done' | 'error'

type Product = { id: number; nome: string; preco: number; categoria: string; estoque: number }
type Rules = { blockPrice: boolean; uniqueName: boolean; dbFailure: boolean; latency: number; requireCategory: boolean }
type HttpResponse = { status: number; label: string; explanation: string; body: string; headers: string[]; errorAt?: StageId }

type Stage = {
  id: StageId
  label: string
  short: string
  icon: typeof Activity
  color: string
  narration: string
  code: string
  transform?: { from: string; to: string }
}

const initialProducts: Product[] = [
  { id: 101, nome: 'Teclado Mecânico', preco: 250, categoria: 'Periféricos', estoque: 18 },
  { id: 102, nome: 'Monitor 27" 4K', preco: 1890, categoria: 'Monitores', estoque: 7 },
  { id: 103, nome: 'Mouse Ergonômico', preco: 149.9, categoria: 'Periféricos', estoque: 32 },
]

const initialBody = JSON.stringify({ nome: 'Teclado', preco: 250, categoria: 'Periféricos', estoque: 12 }, null, 2)

const stages: Stage[] = [
  {
    id: 'client', label: 'Client', short: 'HTTP Request', icon: Terminal, color: '#8b9aff',
    narration: 'O cliente HTTP montou a requisição com método, endpoint, headers e payload. O pacote agora entra no servidor Spring Boot.',
    code: `POST /api/produtos HTTP/1.1\nContent-Type: application/json\n\n{ "nome": "Teclado", "preco": 250 }`,
  },
  {
    id: 'jackson', label: 'Jackson', short: 'JSON ↔ Java', icon: Braces, color: '#3ed9e5',
    narration: 'O Jackson desserializa o JSON recebido em um objeto Java. Se a sintaxe estiver quebrada, HttpMessageNotReadableException encerra o fluxo com 400.',
    code: `ObjectMapper.readValue(body, ProdutoRequest.class)\n\n// JSON → ProdutoRequest DTO`,
    transform: { from: '{ "nome": "Teclado", "preco": 250 }', to: 'ProdutoRequest { nome, preco, categoria }' },
  },
  {
    id: 'controller', label: 'Controller', short: '@RestController', icon: Server, color: '#e3bd5e',
    narration: 'O @RestController roteia os quatro verbos HTTP, aplica @Valid nos payloads de escrita e delega cada operação ao ProdutoService. Controller coordena HTTP, não regra de negócio.',
    code: `@RestController\n@RequestMapping("/api/produtos")\nclass ProdutoController {\n  @GetMapping\n  List<Produto> listar() { return service.listar(); }\n\n  @GetMapping("/{id}")\n  Produto buscar(@PathVariable Long id) { return service.buscar(id); }\n\n  @PostMapping\n  ResponseEntity<Produto> criar(@Valid @RequestBody ProdutoRequest dto) {\n    return ResponseEntity.status(CREATED).body(service.criar(dto));\n  }\n\n  @PutMapping("/{id}")\n  Produto atualizar(@PathVariable Long id, @Valid @RequestBody ProdutoRequest dto) {\n    return service.atualizar(id, dto);\n  }\n\n  @DeleteMapping("/{id}")\n  ResponseEntity<Void> remover(@PathVariable Long id) {\n    service.remover(id);\n    return ResponseEntity.noContent().build();\n  }\n}`,
  },
  {
    id: 'service', label: 'Service', short: 'Business Rules', icon: ShieldCheck, color: '#f0a05a',
    narration: 'O @Service aplica as regras de negócio: preço positivo, nome único e campos obrigatórios. Uma regra inválida é traduzida pelo ControllerAdvice.',
    code: `@Service\n@Transactional\nclass ProdutoService {\n  List<Produto> listar() { return repository.findAll(); }\n\n  Produto buscar(Long id) {\n    return repository.findById(id)\n      .orElseThrow(ProdutoNotFoundException::new);\n  }\n\n  Produto criar(ProdutoRequest dto) {\n    validarRegraDeNegocio(dto);\n    return repository.save(toEntity(dto));\n  }\n\n  Produto atualizar(Long id, ProdutoRequest dto) {\n    Produto produto = buscar(id);\n    validarRegraDeNegocio(dto);\n    return repository.save(toEntity(dto, produto));\n  }\n\n  void remover(Long id) { repository.delete(buscar(id)); }\n}`,
  },
  {
    id: 'repository', label: 'Repository', short: 'JPA / Hibernate', icon: GitBranch, color: '#c880e6',
    narration: 'O @Repository representa a porta de entrada para persistência. Nesta simulação, ele imita o JPA/Hibernate e consulta o banco em memória.',
    code: `@Repository\ninterface ProdutoRepository\n  extends JpaRepository<Produto, Long> {\n  List<Produto> findAll();\n  Optional<Produto> findById(Long id);\n  boolean existsByNome(String nome);\n  void deleteById(Long id);\n}`,
  },
  {
    id: 'database', label: 'Database', short: 'In-memory table', icon: Database, color: '#6db33f',
    narration: 'O banco em memória confirmou a operação. A tabela viva abaixo é a fonte de verdade desta simulação e muda em tempo real.',
    code: `// H2 / in-memory (simulado)\nINSERT INTO produto (id, nome, preco)\nVALUES (104, 'Teclado', 250.0);`,
  },
  {
    id: 'response', label: 'Response', short: 'HTTP Response', icon: ArrowDown, color: '#6db33f',
    narration: 'O retorno percorre o caminho inverso: Entity → Jackson serializer → JSON. O Controller monta o status e os headers para o cliente.',
    code: `return ResponseEntity\n  .status(HttpStatus.CREATED)\n  .body(produto);\n\n// Entity → JSON`,
    transform: { from: 'Produto { id: 104, nome: "Teclado" }', to: '{ "id": 104, "nome": "Teclado" }' },
  },
]

const codeTabs = {
  Controller: stages[2].code,
  Service: stages[3].code,
  Repository: stages[4].code,
  Entity: `@Entity\n@Table(name = "produto")\npublic class Produto {\n  @Id\n  @GeneratedValue\n  private Long id;\n\n  @NotBlank\n  private String nome;\n\n  @Positive\n  private BigDecimal preco;\n\n  @NotBlank\n  private String categoria;\n\n  private Integer estoque;\n}`,
}

const presetBodies: Record<string, { label: string; method: Method; endpoint: string; body: string }> = {
  valid: { label: 'Payload válido', method: 'POST', endpoint: '/api/produtos', body: initialBody },
  malformed: { label: 'JSON malformado', method: 'POST', endpoint: '/api/produtos', body: '{ "nome": "Teclado", "preco": 250, ' },
  empty: { label: 'Campo obrigatório vazio', method: 'POST', endpoint: '/api/produtos', body: JSON.stringify({ nome: '', preco: 250, categoria: 'Periféricos', estoque: 12 }, null, 2) },
  missing: { label: 'ID inexistente', method: 'GET', endpoint: '/api/produtos/999', body: '' },
  invalid: { label: 'Regra inválida', method: 'POST', endpoint: '/api/produtos', body: JSON.stringify({ nome: 'Preço impossível', preco: 0, categoria: 'Experimentos', estoque: 1 }, null, 2) },
}

const statusMeta: Record<number, { label: string; tone: string }> = {
  200: { label: 'OK', tone: 'text-spring border-spring/30 bg-spring/10' },
  201: { label: 'Created', tone: 'text-spring border-spring/30 bg-spring/10' },
  204: { label: 'No Content', tone: 'text-cyan-300 border-cyan-300/30 bg-cyan-300/10' },
  400: { label: 'Bad Request', tone: 'text-amber-300 border-amber-300/30 bg-amber-300/10' },
  404: { label: 'Not Found', tone: 'text-amber-300 border-amber-300/30 bg-amber-300/10' },
  409: { label: 'Conflict', tone: 'text-orange-300 border-orange-300/30 bg-orange-300/10' },
  422: { label: 'Unprocessable Entity', tone: 'text-orange-300 border-orange-300/30 bg-orange-300/10' },
  500: { label: 'Internal Server Error', tone: 'text-red-300 border-red-300/30 bg-red-300/10' },
}

function formatPrice(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function stageTone(status: StatusTone) {
  if (status === 'active') return 'border-spring/70 bg-spring/12 text-white pulse-active'
  if (status === 'done') return 'border-spring/35 bg-spring/8 text-white'
  if (status === 'error') return 'border-red-400/60 bg-red-400/10 text-red-100'
  return 'border-white/10 bg-white/[0.025] text-white/50'
}

function App() {
  const [method, setMethod] = useState<Method>('POST')
  const [endpoint, setEndpoint] = useState('/api/produtos')
  const [body, setBody] = useState(initialBody)
  const [mode, setMode] = useState<'continuous' | 'step'>('step')
  const [isRunning, setIsRunning] = useState(false)
  const [currentStep, setCurrentStep] = useState(-1)
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [rules, setRules] = useState<Rules>({ blockPrice: true, uniqueName: true, dbFailure: false, latency: 240, requireCategory: true })
  const [response, setResponse] = useState<HttpResponse>({ status: 200, label: 'Aguardando requisição', explanation: 'Configure o método, o endpoint e o payload. Depois envie para observar o pacote atravessar cada camada.', body: '{\n  "status": "idle",\n  "message": "Pronto para simular"\n}', headers: ['X-Spring-Lab: ready', 'Content-Type: application/json'] })
  const [activeCodeTab, setActiveCodeTab] = useState<keyof typeof codeTabs>('Controller')
  const [events, setEvents] = useState<string[]>(['Lab iniciado · aguardando request', 'Banco em memória carregado com 3 registros'])
  const [xp, setXp] = useState(420)
  const [toast, setToast] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [newProduct, setNewProduct] = useState({ nome: '', preco: '', categoria: 'Periféricos', estoque: '10' })
  const timer = useRef<number | null>(null)

  const activeStage = currentStep >= 0 ? stages[Math.min(currentStep, stages.length - 1)] : null
  const level = Math.floor(xp / 250) + 1
  const levelProgress = (xp % 250) / 250 * 100
  const requestSummary = useMemo(() => `${method} ${endpoint}`, [method, endpoint])

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current) }, [])

  useEffect(() => {
    if (!isRunning || mode !== 'continuous') return
    timer.current = window.setInterval(() => {
      setCurrentStep((step) => {
        if (step >= stages.length - 1) {
          setIsRunning(false)
          return step
        }
        return step + 1
      })
    }, Math.max(500, rules.latency + 260))
    return () => { if (timer.current) window.clearInterval(timer.current) }
  }, [isRunning, mode, rules.latency])

  useEffect(() => {
    if (!isRunning && currentStep >= 0 && currentStep < stages.length) {
      const stage = stages[currentStep]
      addEvent(`camada ${stage.label.toLowerCase()} · ${stage.short}`)
    }
  }, [currentStep])

  useEffect(() => {
    if (isRunning && currentStep === stages.length - 1) {
      setIsRunning(false)
      addEvent('response serializada · ciclo concluído')
      setXp((value) => value + 50)
    }
  }, [currentStep, isRunning])

  function addEvent(message: string) {
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    setEvents((prev) => [...prev.slice(-6), `${time}  ${message}`])
  }

  function showToast(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2400)
  }

  function setPreset(key: string) {
    const preset = presetBodies[key]
    if (!preset) return
    setMethod(preset.method)
    setEndpoint(preset.endpoint)
    setBody(preset.body)
    setCurrentStep(-1)
    setResponse({ status: 200, label: 'Preset carregado', explanation: `${preset.label} aplicado. Envie a requisição para observar onde o fluxo vai parar.`, body: preset.body || '{ }', headers: ['X-Spring-Lab: preset'] })
    addEvent(`preset aplicado · ${preset.label}`)
  }

  function evaluateRequest(): { response: HttpResponse; failAt?: number; mutation?: () => void } {
    const idMatch = endpoint.match(/\/api\/produtos\/(\d+)/)
    let parsed: Partial<Product> = {}
    if (body.trim()) {
      try { parsed = JSON.parse(body) } catch {
        return { failAt: 1, response: { status: 400, label: 'Bad Request', explanation: 'O Jackson não conseguiu desserializar o corpo. A sintaxe JSON está incompleta ou inválida. O fluxo é interrompido antes do Controller.', body: JSON.stringify({ timestamp: new Date().toISOString(), status: 400, error: 'Bad Request', exception: 'HttpMessageNotReadableException', message: 'JSON parse error: expected property name', path: endpoint }, null, 2), headers: ['Content-Type: application/problem+json', 'X-Exception-Handler: ControllerAdvice'], errorAt: 'jackson' } }
      }
    }
    if (method === 'GET') {
      if (idMatch) {
        const found = products.find((product) => product.id === Number(idMatch[1]))
        if (!found) return { failAt: 4, response: { status: 404, label: 'Not Found', explanation: 'O Repository consultou a tabela e não encontrou um Produto para o ID informado. O @ExceptionHandler converteu a exceção em 404.', body: JSON.stringify({ timestamp: new Date().toISOString(), status: 404, error: 'Not Found', message: `Produto ${idMatch[1]} não encontrado`, path: endpoint }, null, 2), headers: ['Content-Type: application/problem+json', 'X-Exception-Handler: ControllerAdvice'], errorAt: 'repository' } }
        return { response: { status: 200, label: 'OK', explanation: 'O Repository encontrou a Entity e o Jackson a serializou de volta para JSON. O cliente recebe 200 OK.', body: JSON.stringify(found, null, 2), headers: ['Content-Type: application/json', 'X-Request-Id: sf-200-ok'] } }
      }
      return { response: { status: 200, label: 'OK', explanation: 'O Repository retornou todas as entidades da tabela em memória. O Jackson serializou a lista para JSON.', body: JSON.stringify(products, null, 2), headers: ['Content-Type: application/json', 'X-Result-Count: ' + products.length] } }
    }
    if (method === 'DELETE') {
      if (!idMatch) return { failAt: 4, response: { status: 404, label: 'Not Found', explanation: 'DELETE precisa de um ID no endpoint para localizar a Entity.', body: JSON.stringify({ status: 404, error: 'Not Found', message: 'ID ausente no endpoint' }, null, 2), headers: ['X-Exception-Handler: ControllerAdvice'], errorAt: 'repository' } }
      const id = Number(idMatch[1])
      if (!products.some((product) => product.id === id)) return { failAt: 4, response: { status: 404, label: 'Not Found', explanation: 'O Repository não encontrou o registro que deveria ser removido.', body: JSON.stringify({ status: 404, error: 'Not Found', message: `Produto ${id} não encontrado` }, null, 2), headers: ['X-Exception-Handler: ControllerAdvice'], errorAt: 'repository' } }
      return { response: { status: 204, label: 'No Content', explanation: 'A Entity foi removida pelo Repository. Como não existe corpo de resposta, o Controller retorna 204 No Content.', body: '', headers: ['X-Spring-Lab: deleted', 'Content-Length: 0'] }, mutation: () => setProducts((prev) => prev.filter((product) => product.id !== id)) }
    }
    if (!parsed.nome || String(parsed.nome).trim() === '' || (rules.requireCategory && (!parsed.categoria || String(parsed.categoria).trim() === ''))) {
      return { failAt: 3, response: { status: 422, label: 'Unprocessable Entity', explanation: 'O DTO chegou ao Service, mas a validação encontrou um campo obrigatório vazio. A regra é de domínio e não de sintaxe JSON.', body: JSON.stringify({ timestamp: new Date().toISOString(), status: 422, error: 'Unprocessable Entity', message: 'nome e categoria são obrigatórios', fields: { nome: !parsed.nome ? 'must not be blank' : undefined, categoria: !parsed.categoria ? 'must not be blank' : undefined } }, null, 2), headers: ['Content-Type: application/problem+json', 'X-Exception-Handler: ControllerAdvice'], errorAt: 'service' } }
    }
    if (rules.blockPrice && Number(parsed.preco) <= 0) {
      return { failAt: 3, response: { status: 422, label: 'Unprocessable Entity', explanation: 'O ProdutoService bloqueou o preço menor ou igual a zero. A Entity pode ter @Positive, mas a decisão também é uma regra de negócio.', body: JSON.stringify({ timestamp: new Date().toISOString(), status: 422, error: 'Unprocessable Entity', code: 'PRICE_MUST_BE_POSITIVE', message: 'preco deve ser maior que zero' }, null, 2), headers: ['Content-Type: application/problem+json', 'X-Exception-Handler: ControllerAdvice'], errorAt: 'service' } }
    }
    if (rules.uniqueName && products.some((product) => product.nome.toLowerCase() === String(parsed.nome).toLowerCase() && product.id !== Number(idMatch?.[1]))) {
      return { failAt: 3, response: { status: 409, label: 'Conflict', explanation: 'O Service detectou que o nome já existe e lançou uma regra de conflito. O ControllerAdvice normalizou a exceção para 409 Conflict.', body: JSON.stringify({ timestamp: new Date().toISOString(), status: 409, error: 'Conflict', code: 'PRODUCT_NAME_ALREADY_EXISTS', message: `Já existe um produto chamado ${parsed.nome}` }, null, 2), headers: ['Content-Type: application/problem+json', 'X-Exception-Handler: ControllerAdvice'], errorAt: 'service' } }
    }
    if (rules.dbFailure) return { failAt: 4, response: { status: 500, label: 'Internal Server Error', explanation: 'O Repository simulou uma indisponibilidade do banco. Em produção, o ControllerAdvice capturaria DataAccessException e esconderia detalhes internos.', body: JSON.stringify({ timestamp: new Date().toISOString(), status: 500, error: 'Internal Server Error', exception: 'DataAccessException', message: 'Falha simulada de persistência' }, null, 2), headers: ['Content-Type: application/problem+json', 'X-Exception-Handler: ControllerAdvice'], errorAt: 'repository' } }
    const id = idMatch ? Number(idMatch[1]) : Math.max(0, ...products.map((product) => product.id)) + 1
    if (method === 'PUT' && !products.some((product) => product.id === id)) return { failAt: 4, response: { status: 404, label: 'Not Found', explanation: 'O Service encaminhou a atualização, mas o Repository não encontrou a Entity para o ID informado.', body: JSON.stringify({ status: 404, error: 'Not Found', message: `Produto ${id} não encontrado` }, null, 2), headers: ['X-Exception-Handler: ControllerAdvice'], errorAt: 'repository' } }
    const next: Product = { id, nome: String(parsed.nome), preco: Number(parsed.preco), categoria: String(parsed.categoria || 'Geral'), estoque: Number(parsed.estoque || 0) }
    const status = method === 'POST' ? 201 : 200
    return { response: { status, label: status === 201 ? 'Created' : 'OK', explanation: status === 201 ? 'O Repository persistiu a nova Entity. O Controller responde 201 Created com o recurso serializado.' : 'A Entity foi atualizada e devolvida ao cliente com 200 OK.', body: JSON.stringify(next, null, 2), headers: ['Content-Type: application/json', `Location: /api/produtos/${id}`, 'X-Transaction: committed'] }, mutation: () => setProducts((prev) => method === 'POST' ? (prev.some((product) => product.id === next.id) ? prev : [...prev, next]) : prev.map((product) => product.id === id ? next : product)) }
  }

  function runRequest() {
    if (timer.current) window.clearInterval(timer.current)
    const result = evaluateRequest()
    setResponse(result.response)
    setCurrentStep(0)
    setIsRunning(mode === 'continuous')
    addEvent(`request enviada · ${requestSummary}`)
    if (result.failAt !== undefined) {
      window.setTimeout(() => { setCurrentStep(result.failAt!); setIsRunning(false); addEvent(`fluxo interrompido · ${result.response.status} ${result.response.label}`); setXp((value) => value + 20) }, mode === 'continuous' ? Math.max(700, rules.latency * 2) : 0)
    } else {
      if (result.mutation) window.setTimeout(result.mutation, mode === 'continuous' ? (stages.length + 1) * Math.max(500, rules.latency + 260) : 0)
      setXp((value) => value + 10)
    }
  }

  function nextStep() {
    const result = evaluateRequest()
    setResponse(result.response)
    const target = result.failAt ?? stages.length - 1
    setCurrentStep((step) => {
      const next = step < 0 ? 0 : Math.min(step + 1, target)
      if (next === target) {
        setIsRunning(false)
        if (result.mutation) result.mutation()
        addEvent(result.failAt !== undefined ? `exceção capturada · ${result.response.status}` : 'ciclo concluído manualmente')
      }
      return next
    })
  }

  function resetFlow() {
    if (timer.current) window.clearInterval(timer.current)
    setIsRunning(false)
    setCurrentStep(-1)
    setResponse({ status: 200, label: 'Aguardando requisição', explanation: 'O fluxo foi reiniciado. Configure um novo cenário e envie a requisição.', body: '{\n  "status": "idle"\n}', headers: ['X-Spring-Lab: ready'] })
    addEvent('pipeline resetado')
  }

  function applyDbEdit(event: ChangeEvent<HTMLInputElement>, id: number, field: keyof Product) {
    const value = event.target.value
    setProducts((prev) => prev.map((product) => product.id === id ? { ...product, [field]: field === 'preco' || field === 'estoque' ? Number(value) : value } : product))
  }

  function addProduct() {
    if (!newProduct.nome.trim()) return showToast('Informe um nome para o produto')
    const product = { id: Math.max(0, ...products.map((item) => item.id)) + 1, nome: newProduct.nome, preco: Number(newProduct.preco || 0), categoria: newProduct.categoria, estoque: Number(newProduct.estoque || 0) }
    setProducts((prev) => [...prev, product])
    setNewProduct({ nome: '', preco: '', categoria: 'Periféricos', estoque: '10' })
    showToast(`Produto #${product.id} adicionado ao banco em memória`)
    addEvent(`database insert · produto #${product.id}`)
  }

  const status = statusMeta[response.status] || statusMeta[500]

  return (
    <main className="scanlines min-h-screen overflow-x-hidden bg-[#050807] text-[#e7f1eb]">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-32 top-10 h-96 w-96 rounded-full bg-spring/10 blur-[120px]" />
        <div className="absolute right-0 top-1/3 h-80 w-80 rounded-full bg-cyan-400/[0.06] blur-[130px]" />
        <div className="grid-bg absolute inset-0 opacity-70" />
      </div>

      <header className="mx-auto flex max-w-[1800px] items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-spring/35 bg-spring/10 text-spring">
            <GitBranch size={22} />
            <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-spring shadow-[0_0_12px_#6db33f]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2"><h1 className="truncate text-lg font-bold tracking-tight text-white">Springboot <span className="text-spring">API Lab</span></h1><span className="hidden rounded border border-spring/25 px-1.5 py-0.5 font-mono text-[9px] text-spring/80 sm:inline">v1.0 / LABS</span></div>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.13em] text-white/35">Simulador de API REST · didática visual</p>
          </div>
        </div>
        <div className="hidden items-center gap-5 md:flex">
          <div className="flex items-center gap-2"><Activity size={14} className="text-spring" /><span className="font-mono text-[10px] text-white/45">SYSTEM <b className="text-spring">ONLINE</b></span></div>
          <div className="h-5 w-px bg-white/10" />
          <div className="flex items-center gap-2"><Trophy size={14} className="text-amber-300" /><span className="font-mono text-[10px] text-white/45">LVL <b className="text-white">{level}</b> · {xp} XP</span></div>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-spring to-cyan-300" style={{ width: `${levelProgress}%` }} /></div>
        </div>
      </header>

      <div className="mx-auto max-w-[1800px] px-4 pb-7 pt-3 sm:px-6 lg:px-8">
        <div className="mb-3 flex flex-col justify-between gap-2 lg:flex-row lg:items-end">
          <div><p className="eyebrow mb-2">Visualização do fluxo de reqisições</p><h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Configure a requisição <span className="text-spring">e acompanhe a execução.</span></h2><p className="mt-1 max-w-2xl text-sm text-white/45">Construa o JSON, selecione o método, envie o pacote e acompanhe cada anotação Spring fazer o seu trabalho.</p></div>
          <div className="flex flex-wrap items-center gap-2"><span className="chip flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-spring" /> DB in-memory</span><span className="chip flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300" /> Jackson 2.17</span><span className="chip flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> Java 21</span></div>
        </div>

        <div className="grid gap-4 md:grid-cols-[270px_minmax(0,1fr)] xl:gap-5 xl:grid-cols-[315px_minmax(500px,1fr)_355px]">
          <section className="glass rounded-2xl p-4">
            <div className="mb-4 flex items-start justify-between"><div><p className="eyebrow">Simulador de requisições HTTP</p><h3 className="panel-title mt-1">Cliente HTTP</h3></div><div className="rounded-lg bg-orange-300/10 p-2 text-orange-300"><Upload size={16} /></div></div>
            <div className="mb-3 flex gap-2"><select value={method} onChange={(e) => setMethod(e.target.value as Method)} className="input-dark w-[88px] shrink-0 font-mono text-xs font-bold text-spring"><option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option></select><input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} className="input-dark min-w-0 font-mono text-xs" /></div>
            <div className="mb-3 rounded-lg border border-white/[0.08] bg-black/20 px-3 py-2"><div className="mb-1 flex items-center justify-between"><span className="font-mono text-[10px] uppercase tracking-wider text-white/35">Request Body</span><span className="font-mono text-[10px] text-cyan-300/70">application/json</span></div><textarea value={body} onChange={(e) => setBody(e.target.value)} spellCheck={false} className="min-h-[105px] w-full resize-y lg:min-h-[135px] bg-transparent font-mono text-[11px] leading-5 text-cyan-200 outline-none placeholder:text-white/20" placeholder="{}" /></div>
            <div className="mb-3"><div className="mb-1.5 flex items-center justify-between"><span className="font-mono text-[10px] uppercase tracking-wider text-white/35">Cenários rápidos</span><Sparkles size={13} className="text-amber-300" /></div><div className="grid grid-cols-2 gap-1.5">{Object.entries(presetBodies).map(([key, preset]) => <button key={key} onClick={() => setPreset(key)} className="rounded-md border border-white/[0.08] bg-white/[0.025] px-2 py-2 text-left text-[10px] text-white/55 transition hover:border-spring/40 hover:bg-spring/10 hover:text-white">{preset.label}</button>)}</div></div>
            <div className="mb-3 rounded-xl border border-spring/20 bg-spring/[0.055] p-2.5"><div className="mb-1.5 flex items-center justify-between"><div className="flex items-center gap-2"><Gauge size={14} className="text-spring" /><span className="text-xs font-semibold text-white">Modo de execução</span></div><span className="font-mono text-[10px] text-spring">{mode === 'continuous' ? 'AUTO' : 'MANUAL'}</span></div><div className="flex rounded-lg border border-white/10 bg-black/20 p-1"><button onClick={() => setMode('continuous')} className={`flex-1 rounded px-2 py-1.5 text-[10px] font-semibold ${mode === 'continuous' ? 'bg-spring text-[#07100d]' : 'text-white/45'}`}><CirclePlay size={12} className="mr-1 inline" />Contínuo</button><button onClick={() => setMode('step')} className={`flex-1 rounded px-2 py-1.5 text-[10px] font-semibold ${mode === 'step' ? 'bg-spring text-[#07100d]' : 'text-white/45'}`}><ArrowRight size={12} className="mr-1 inline" />Passo a passo</button></div></div>
            <div className="flex gap-2"><button onClick={runRequest} className="btn-primary flex flex-1 items-center justify-center gap-2"><Play size={14} fill="currentColor" /> Enviar request</button><button onClick={resetFlow} className="btn-ghost px-3" title="Reiniciar fluxo"><RotateCcw size={15} /></button></div>
            <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.07] pt-3 font-mono text-[10px] text-white/35"><span>latência total simulada</span><span className="text-white/60">{rules.latency * stages.length + 540} ms</span></div>
          </section>

          <section className="glass min-w-0 rounded-2xl p-3 sm:p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><div><p className="eyebrow">02 / SPRING PIPELINE</p><h3 className="panel-title mt-1">O pacote está viajando</h3></div><div className="flex items-center gap-2"><span className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] ${isRunning ? 'border-spring/30 bg-spring/10 text-spring' : response.errorAt ? 'border-red-400/30 bg-red-400/10 text-red-300' : 'border-white/10 bg-white/[0.03] text-white/40'}`}><span className={`h-1.5 w-1.5 rounded-full ${isRunning ? 'animate-pulse bg-spring' : response.errorAt ? 'bg-red-400' : 'bg-white/30'}`} />{isRunning ? 'PROCESSING' : response.errorAt ? 'EXCEPTION' : 'IDLE'}</span><span className="chip">{currentStep < 0 ? '0' : Math.min(currentStep + 1, stages.length)}/{stages.length}</span></div></div>
            <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-spring/20 bg-spring/[0.055] p-1.5 lg:hidden">
              <button onClick={() => setIsRunning(true)} disabled={currentStep >= stages.length - 1} className="btn-ghost flex flex-1 items-center justify-center gap-1 px-2 py-1.5 text-[10px] disabled:cursor-not-allowed disabled:opacity-30"><CirclePlay size={12} /> Continuar</button>
              <button onClick={() => setIsRunning(false)} className="btn-ghost flex flex-1 items-center justify-center gap-1 px-2 py-1.5 text-[10px]"><CirclePause size={12} /> Pausar</button>
              <button onClick={nextStep} className="btn-primary flex flex-1 items-center justify-center gap-1 px-2 py-1.5 text-[10px]"><ArrowRight size={12} /> Próximo</button>
            </div>
            <div className="relative overflow-x-auto pb-1"><div className="flex min-w-[680px] items-center gap-1 py-2">{stages.map((stage, index) => { const Icon = stage.icon; const state: StatusTone = response.errorAt === stage.id ? 'error' : currentStep === index ? 'active' : currentStep > index ? 'done' : 'idle'; return <div key={stage.id} className="flex min-w-[95px] flex-1 items-center"><div className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className={`relative flex h-14 w-14 items-center justify-center rounded-2xl border transition-all duration-500 ${stageTone(state)}`} style={{ color: state === 'idle' ? undefined : stage.color }}><Icon size={21} />{state === 'active' && <span className="packet-dot absolute -right-3 top-1/2 h-1.5 w-6 rounded-full bg-spring/80" />}{state === 'done' && <span className="absolute -right-1 -top-1 rounded-full bg-spring p-0.5 text-[#07100d]"><Check size={9} strokeWidth={4} /></span>}{state === 'error' && <span className="absolute -right-1 -top-1 rounded-full bg-red-400 p-0.5 text-[#230808]"><X size={9} strokeWidth={4} /></span>}</div><div className="text-center"><div className="text-[10px] font-semibold text-white/75">{stage.label}</div><div className="mt-0.5 font-mono text-[8px] text-white/30">{stage.short}</div></div></div>{index < stages.length - 1 && <div className={`mb-9 h-px min-w-[14px] flex-1 ${currentStep > index ? 'flow-line' : 'bg-white/10'}`} />}</div> })}</div></div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-black/20 px-3 py-2"><div className="flex items-center gap-2"><span className="font-mono text-[10px] text-white/30">ENDPOINT</span><code className="font-mono text-[11px] text-cyan-200">{requestSummary}</code></div><div className="flex items-center gap-2"><span className="font-mono text-[10px] text-white/30">TRANSACTION</span><span className="font-mono text-[10px] text-spring">{response.errorAt ? 'ROLLBACK' : currentStep >= stages.length - 1 ? 'COMMITTED' : 'PENDING'}</span></div></div>
            <div className="grid gap-2 lg:grid-cols-[1fr_260px]">
              <div className="rounded-xl border border-white/[0.08] bg-[#07100d]/80 p-3"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><Terminal size={14} className="text-spring" /><span className="font-mono text-[10px] uppercase tracking-wider text-white/40">Narração técnica</span></div><span className="chip">{activeStage ? activeStage.label : 'standby'}</span></div><AnimatePresence mode="wait"><motion.p key={activeStage?.id || 'idle'} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="min-h-[46px] text-sm leading-5 text-white/70">{activeStage ? activeStage.narration : 'Envie uma requisição para ativar o laboratório. No modo passo a passo, use “Próximo passo” para revelar a responsabilidade de cada camada.'}</motion.p></AnimatePresence>{activeStage?.transform && <div className="mt-3 flex flex-col gap-2 rounded-lg border border-cyan-300/15 bg-cyan-300/[0.045] p-3 font-mono text-[10px] text-cyan-100 sm:flex-row sm:items-center"><code className="truncate">{activeStage.transform.from}</code><ArrowRight size={13} className="shrink-0 text-cyan-300" /><code className="truncate">{activeStage.transform.to}</code></div>}</div>
              <div className="rounded-xl border border-white/[0.08] bg-black/20 p-4"><div className="mb-3 flex items-center justify-between"><span className="font-mono text-[10px] uppercase tracking-wider text-white/40">Controles</span><Settings2 size={14} className="text-white/35" /></div><div className="grid grid-cols-2 gap-2"><button onClick={() => setIsRunning(true)} disabled={currentStep >= stages.length - 1} className="btn-ghost flex items-center justify-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-30"><CirclePlay size={13} /> Continuar</button><button onClick={() => setIsRunning(false)} className="btn-ghost flex items-center justify-center gap-1.5"><CirclePause size={13} /> Pausar</button><button onClick={nextStep} className="btn-primary col-span-2 flex items-center justify-center gap-1.5"><ArrowRight size={13} /> Próximo passo</button></div><div className="mt-3 flex items-center gap-2 text-[10px] text-white/35"><Clock3 size={12} /><span>delay por camada</span><b className="ml-auto font-mono text-white/65">{rules.latency}ms</b></div></div>
            </div>
          </section>

          <section className="glass rounded-2xl p-4 md:col-span-2 xl:col-span-1">
            <div className="mb-4 flex items-start justify-between"><div><p className="eyebrow">JSON HTTP RESPONSE</p><h3 className="panel-title mt-1">Resposta ao cliente</h3></div><div className="rounded-lg bg-cyan-300/10 p-2 text-cyan-300"><ArrowDown size={16} /></div></div>
            <div className={`mb-3 flex items-center gap-3 rounded-xl border p-3 ${status.tone}`}><div className="font-mono text-2xl font-bold">{response.status}</div><div><div className="text-xs font-bold">{status.label}</div><div className="font-mono text-[10px] opacity-60">HTTP/1.1</div></div></div>
            <div className="mb-3 rounded-lg border border-white/[0.08] bg-black/20 p-3"><div className="mb-2 flex items-center gap-2"><Info size={13} className="text-spring" /><span className="font-mono text-[10px] uppercase tracking-wider text-white/35">O que aconteceu?</span></div><p className="text-xs leading-5 text-white/60">{response.explanation}</p></div>
            <div className="mb-3"><div className="mb-1.5 flex items-center justify-between"><span className="font-mono text-[10px] uppercase tracking-wider text-white/35">Response Body</span><Braces size={13} className="text-cyan-300/70" /></div><pre className={`max-h-[180px] overflow-auto rounded-lg border border-cyan-300/10 bg-[#06110f] p-3 font-mono text-[10px] leading-5 ${response.errorAt ? 'text-orange-200' : 'text-cyan-200'}`}>{response.body || '∅  (No Content)'}</pre></div>
            <div><div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-white/35">Headers</div><div className="space-y-1 rounded-lg border border-white/[0.08] bg-black/15 p-2">{response.headers.map((header) => <div key={header} className="flex items-center gap-2 font-mono text-[9px] text-white/45"><span className="h-1 w-1 rounded-full bg-spring" />{header}</div>)}</div></div>
          </section>
        </div>

        <div className="mt-5 grid gap-5 xl:grid-cols-[1.05fr_.95fr]">
          <section className="glass rounded-2xl p-4 sm:p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">04 / MEMORY DATABASE</p><h3 className="panel-title mt-1">Tabela ao vivo · Produto</h3></div><div className="flex gap-2"><button onClick={() => { setProducts([]); addEvent('database truncate · tabela limpa') }} className="btn-ghost flex items-center gap-1.5 text-red-300/80"><Eraser size={13} /> Limpar</button><span className="chip flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-spring" />{products.length} registros</span></div></div><div className="mb-3 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_1fr_auto]"><input value={newProduct.nome} onChange={(e) => setNewProduct({ ...newProduct, nome: e.target.value })} placeholder="Nome do produto" className="input-dark" /><input value={newProduct.preco} onChange={(e) => setNewProduct({ ...newProduct, preco: e.target.value })} placeholder="Preço" type="number" className="input-dark" /><select value={newProduct.categoria} onChange={(e) => setNewProduct({ ...newProduct, categoria: e.target.value })} className="input-dark"><option>Periféricos</option><option>Monitores</option><option>Experimentos</option><option>Geral</option></select><input value={newProduct.estoque} onChange={(e) => setNewProduct({ ...newProduct, estoque: e.target.value })} placeholder="Estoque" type="number" className="input-dark" /><button onClick={addProduct} className="btn-primary flex items-center justify-center gap-1.5"><Plus size={14} /> <span className="hidden sm:inline">Inserir</span></button></div><div className="overflow-x-auto rounded-xl border border-white/[0.08]"><table className="w-full min-w-[620px] text-left"><thead className="bg-white/[0.035] font-mono text-[10px] uppercase tracking-wider text-white/35"><tr><th className="px-3 py-2.5">ID</th><th className="px-3 py-2.5">Nome</th><th className="px-3 py-2.5">Preço</th><th className="px-3 py-2.5">Categoria</th><th className="px-3 py-2.5">Estoque</th><th className="px-3 py-2.5">Ações</th></tr></thead><tbody className="divide-y divide-white/[0.06] text-xs">{products.map((product, index) => <tr key={`${product.id}-${index}`} className="text-white/60 transition hover:bg-spring/[0.035]"><td className="px-3 py-2.5 font-mono text-spring/80">#{product.id}</td><td className="px-3 py-2.5">{editingId === product.id ? <input autoFocus value={product.nome} onChange={(e) => applyDbEdit(e, product.id, 'nome')} className="input-dark py-1 text-xs" /> : <span className="text-white/80">{product.nome}</span>}</td><td className="px-3 py-2.5 font-mono text-cyan-200/80">{editingId === product.id ? <input type="number" value={product.preco} onChange={(e) => applyDbEdit(e, product.id, 'preco')} className="input-dark py-1 text-xs" /> : formatPrice(product.preco)}</td><td className="px-3 py-2.5"><span className="rounded bg-white/[0.06] px-1.5 py-1 font-mono text-[10px]">{product.categoria}</span></td><td className="px-3 py-2.5 font-mono">{product.estoque}</td><td className="px-3 py-2.5"><div className="flex gap-1">{editingId === product.id ? <button onClick={() => { setEditingId(null); showToast('Registro atualizado') }} className="rounded p-1.5 text-spring hover:bg-spring/10"><Save size={13} /></button> : <button onClick={() => setEditingId(product.id)} className="rounded p-1.5 text-white/40 hover:bg-white/10 hover:text-white"><Pencil size={13} /></button>}<button onClick={() => { setProducts((prev) => prev.filter((item) => item.id !== product.id)); addEvent(`database delete · produto #${product.id}`) }} className="rounded p-1.5 text-white/30 hover:bg-red-400/10 hover:text-red-300"><Trash2 size={13} /></button></div></td></tr>)}{products.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center font-mono text-[11px] text-white/30">tabela vazia · insira um registro para continuar</td></tr>}</tbody></table></div></section>

          <section className="glass rounded-2xl p-4 sm:p-5"><div className="mb-4 flex items-start justify-between"><div><p className="eyebrow">05 / RULES & CODE</p><h3 className="panel-title mt-1">Regras ativas e inspetor</h3></div><Code2 size={18} className="text-spring" /></div><div className="mb-4 grid gap-2 sm:grid-cols-2">{([{ key: 'blockPrice', label: 'Bloquear preço ≤ 0', hint: '@Positive / Service' }, { key: 'uniqueName', label: 'Exigir nome único', hint: 'Conflict · 409' }, { key: 'requireCategory', label: 'Categoria obrigatória', hint: '@NotBlank' }, { key: 'dbFailure', label: 'Simular falha de banco', hint: 'DataAccessException' }] as const).map((rule) => <button key={rule.key} onClick={() => setRules({ ...rules, [rule.key]: !rules[rule.key] })} className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition ${rules[rule.key] ? 'border-spring/25 bg-spring/[0.07]' : 'border-white/[0.08] bg-white/[0.02] opacity-55'}`}><div><div className="text-[11px] text-white/75">{rule.label}</div><div className="mt-0.5 font-mono text-[9px] text-white/30">{rule.hint}</div></div><div className={`h-4 w-7 rounded-full p-0.5 transition ${rules[rule.key] ? 'bg-spring' : 'bg-white/15'}`}><div className={`h-3 w-3 rounded-full bg-white transition-transform ${rules[rule.key] ? 'translate-x-3 text-[#07100d]' : ''}`} /></div></button>)}</div><div className="mb-4 rounded-lg border border-white/[0.08] bg-black/20 p-3"><div className="mb-2 flex items-center justify-between"><span className="font-mono text-[10px] uppercase tracking-wider text-white/35">Latência por camada</span><span className="font-mono text-[10px] text-amber-300">{rules.latency}ms</span></div><input type="range" min="80" max="900" step="20" value={rules.latency} onChange={(e) => setRules({ ...rules, latency: Number(e.target.value) })} className="w-full accent-[#6db33f]" /><div className="mt-1 flex justify-between font-mono text-[9px] text-white/25"><span>rápido</span><span>didático</span><span>lento</span></div></div><div className="mb-3 flex gap-1.5 overflow-x-auto border-b border-white/[0.07] pb-2">{(Object.keys(codeTabs) as Array<keyof typeof codeTabs>).map((tab) => <button key={tab} onClick={() => setActiveCodeTab(tab)} className={`whitespace-nowrap rounded px-2 py-1.5 text-[10px] font-semibold ${activeCodeTab === tab ? 'bg-spring text-[#07100d]' : 'text-white/40 hover:bg-white/5 hover:text-white'}`}>{tab}</button>)}</div><pre className="max-h-[230px] overflow-auto rounded-lg border border-white/[0.07] bg-[#06100d] p-3 font-mono text-[10px] leading-5 text-spring/80"><code>{codeTabs[activeCodeTab]}</code></pre></section>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
          <section className="glass rounded-2xl p-4"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><Terminal size={14} className="text-spring" /><span className="eyebrow">06 / NARRATION CONSOLE</span></div><span className="font-mono text-[10px] text-white/25">tail -f /spring-flow/events.log</span></div><div className="rounded-xl border border-white/[0.07] bg-[#040706] p-3 font-mono text-[10px] leading-6 text-white/45">{events.map((event, index) => <div key={`${event}-${index}`}><span className={event.includes('exceção') || event.includes('interrompido') ? 'text-red-300' : event.includes('concluído') || event.includes('serializada') ? 'text-spring' : 'text-cyan-300/70'}>›</span> <span className="ml-1">{event}</span></div>)}<div className="mt-1 flex items-center gap-1 text-spring"><span>›</span><span className="h-3 w-1.5 animate-pulse bg-spring" /></div></div></section>
          <section className="glass rounded-2xl p-4"><div className="mb-3 flex items-center gap-2"><Trophy size={15} className="text-amber-300" /><span className="eyebrow">POWER-UPS</span></div><div className="grid grid-cols-3 gap-2"><div className="rounded-lg border border-amber-300/20 bg-amber-300/[0.06] p-2 text-center"><BadgeCheck size={16} className="mx-auto mb-1 text-amber-300" /><div className="font-mono text-[9px] text-white/60">JSON SCOUT</div></div><div className="rounded-lg border border-spring/20 bg-spring/[0.05] p-2 text-center"><Layers3 size={16} className="mx-auto mb-1 text-spring" /><div className="font-mono text-[9px] text-white/60">LAYER HUNTER</div></div><div className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-center opacity-40"><Zap size={16} className="mx-auto mb-1 text-white/60" /><div className="font-mono text-[9px] text-white/60">DEBUG MASTER</div></div></div><div className="mt-3 flex items-center justify-between font-mono text-[10px] text-white/35"><span>próximo badge</span><span className="text-amber-300">{Math.max(0, 750 - xp)} XP restantes</span></div></section>
        </div>
      </div>
      <AnimatePresence>{toast && <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 15 }} className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-lg border border-spring/30 bg-[#0b1a12] px-4 py-3 text-xs text-white shadow-2xl"><Check size={14} className="text-spring" />{toast}</motion.div>}</AnimatePresence>
    </main>
  )
}

export default App
