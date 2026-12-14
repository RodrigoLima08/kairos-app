"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

interface Pedido {
  id: string; cliente_nome: string; cliente_telefone: string; produto: string;
  quantidade: number; valor: number; status: string; observacao: string; created_at: string;
}
interface Item {
  id: string; produto: string; quantidade: number; preco_custo: number; preco_venda: number; estoque_minimo: number | null;
}
interface Perda {
  id: string; produto_nome: string; quantidade: number; motivo: string;
  custo_unitario: number; observacao: string | null; created_at: string;
}
type Aba = "pedidos" | "estoque" | "perdas" | "financeiro";
type Form = "pedido" | "estoque" | "perda" | null;

const STATUS_CORES: { [key: string]: string } = {
  aguardando: "#c8a96e", producao: "#5b8a6b", pronto: "#7ab648", entregue: "#888", cancelado: "#c0392b",
};
const STATUS_LISTA = ["aguardando", "producao", "pronto", "entregue", "cancelado"];
const MOTIVOS = ["Erro de impressao", "Erro de sublimacao", "Arte errada", "Quebra no transporte", "Defeito do fornecedor", "Outro"];
const ABAS: [Aba, string][] = [["pedidos", "📦 Pedidos"], ["estoque", "🗃️ Estoque"], ["perdas", "⚠️ Perdas"], ["financeiro", "💰 Financeiro"]];

const PEDIDO_VAZIO = { cliente_nome: "", cliente_telefone: "", produto: "", quantidade: "1", valor: "", observacao: "" };
const ITEM_VAZIO = { produto: "", quantidade: "", preco_custo: "", preco_venda: "", estoque_minimo: "5" };
const MANUAL = "manual";
const PERDA_VAZIA = { produto_id: "", nome: "", custo: "", quantidade: "1", motivo: MOTIVOS[0], observacao: "" };

const VERDE = "#5b8a6b", VERDE_CLARO = "#7aaa8a", FUNDO = "#0d1a13", CARD = "#132018", BORDA = "#1e3028", VERMELHO = "#c0392b";
const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const noMes = (iso: string) => { const d = new Date(iso), h = new Date(); return d.getMonth() === h.getMonth() && d.getFullYear() === h.getFullYear(); };
const soma = (lista: number[]) => lista.reduce((a, b) => a + b, 0);
const custoPerda = (l: Perda) => l.quantidade * l.custo_unitario;
const limite = (i: Item) => i.estoque_minimo ?? 5;

const s: { [key: string]: React.CSSProperties } = {
  root: { minHeight: "100vh", background: FUNDO, fontFamily: "'Georgia', serif", color: "#fff", padding: "24px 16px 48px" },
  container: { maxWidth: "520px", margin: "0 auto" },
  topBar: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" },
  tag: { fontSize: "11px", letterSpacing: "3px", color: VERDE_CLARO, textTransform: "uppercase", marginBottom: "4px", fontFamily: "sans-serif" },
  title: { fontSize: "22px", fontWeight: "700", color: "#fff", margin: 0 },
  subtitle: { fontSize: "12px", color: VERDE_CLARO, margin: "2px 0 0", fontFamily: "sans-serif", fontStyle: "italic" },
  sair: { background: "transparent", border: `1px solid ${BORDA}`, color: "#888", borderRadius: "8px", padding: "8px 16px", fontSize: "12px", cursor: "pointer", fontFamily: "sans-serif" },
  tabs: { display: "flex", gap: "6px", marginBottom: "24px" },
  tab: { flex: 1, padding: "10px 4px", borderRadius: "10px", cursor: "pointer", fontSize: "11px", fontFamily: "sans-serif", fontWeight: "600" },
  stats: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" },
  stat: { background: CARD, border: `2px solid ${BORDA}`, borderRadius: "12px", padding: "14px 12px", textAlign: "center" },
  statLabel: { fontSize: "10px", color: "#888", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "6px", fontFamily: "sans-serif" },
  statValue: { fontSize: "18px", fontWeight: "700", color: "#fff", margin: 0 },
  card: { background: CARD, border: `2px solid ${BORDA}`, borderRadius: "14px", padding: "20px", marginBottom: "16px" },
  label: { display: "block", fontSize: "11px", letterSpacing: "2px", color: VERDE_CLARO, textTransform: "uppercase", marginBottom: "6px", fontFamily: "sans-serif" },
  input: { width: "100%", background: FUNDO, border: `2px solid ${BORDA}`, borderRadius: "8px", padding: "12px 14px", color: "#fff", fontSize: "14px", outline: "none", boxSizing: "border-box", fontFamily: "sans-serif", marginBottom: "16px" },
  btn: { width: "100%", background: VERDE, color: "#fff", border: "none", borderRadius: "10px", padding: "14px", fontSize: "14px", fontWeight: "700", cursor: "pointer", fontFamily: "sans-serif" },
  filtros: { display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" },
  chip: { padding: "8px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "12px", fontFamily: "sans-serif", fontWeight: "600" },
  item: { background: CARD, border: `2px solid ${BORDA}`, borderRadius: "14px", padding: "16px", marginBottom: "12px" },
  itemHead: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px", gap: "8px" },
  itemTitle: { fontSize: "15px", fontWeight: "700", color: "#fff", margin: "0 0 4px" },
  itemSub: { fontSize: "12px", color: "#888", margin: 0, fontFamily: "sans-serif" },
  info: { fontSize: "13px", color: "#ccc", margin: "0 0 6px", fontFamily: "sans-serif" },
  badge: { fontSize: "11px", fontWeight: "700", padding: "4px 10px", borderRadius: "20px", fontFamily: "sans-serif", textTransform: "uppercase", letterSpacing: "1px", whiteSpace: "nowrap" },
  acoes: { display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap" },
  acao: { padding: "6px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontFamily: "sans-serif", fontWeight: "600" },
  duas: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" },
  muted: { color: "#888", fontFamily: "sans-serif", textAlign: "center", padding: "32px" },
  erro: { color: "#e57373", fontSize: "12px", fontFamily: "sans-serif", marginBottom: "12px" },
  alerta: { background: "rgba(192,57,43,0.1)", border: `1px solid ${VERMELHO}`, borderRadius: "10px", padding: "12px 14px", fontSize: "13px", color: "#e57373", fontFamily: "sans-serif", marginBottom: "16px" },
  linha: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${BORDA}` },
};

const badge = (cor: string): React.CSSProperties => ({ ...s.badge, background: `${cor}20`, color: cor, border: `1px solid ${cor}` });
const acao = (cor: string): React.CSSProperties => ({ ...s.acao, background: `${cor}15`, color: cor, border: `1px solid ${cor}` });

function Campo({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (<><label style={s.label}>{label}</label><input style={s.input} {...props} /></>);
}
function Vazio({ icone, texto }: { icone: string; texto: string }) {
  return (<div style={{ textAlign: "center", padding: "48px 0" }}><p style={{ fontSize: "40px" }}>{icone}</p><p style={{ color: "#888", fontFamily: "sans-serif" }}>{texto}</p></div>);
}

export default function KairosApp() {
  const [logado, setLogado] = useState(false);
  const [checando, setChecando] = useState(true);
  const [login, setLogin] = useState({ email: "", senha: "" });
  const [erroLogin, setErroLogin] = useState("");
  const [entrando, setEntrando] = useState(false);

  const [aba, setAba] = useState<Aba>("pedidos");
  const [carregando, setCarregando] = useState(true);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [estoque, setEstoque] = useState<Item[]>([]);
  const [perdas, setPerdas] = useState<Perda[]>([]);
  const [filtro, setFiltro] = useState("todos");

  const [form, setForm] = useState<Form>(null);
  const [novoPedido, setNovoPedido] = useState(PEDIDO_VAZIO);
  const [novoItem, setNovoItem] = useState(ITEM_VAZIO);
  const [novaPerda, setNovaPerda] = useState(PERDA_VAZIA);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { setLogado(!!session); setChecando(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, session) => setLogado(!!session));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => { if (logado) carregar(); }, [logado]);

  const carregar = async () => {
    const [p, e, l] = await Promise.all([
      supabase.from("pedidos").select("*").order("created_at", { ascending: false }),
      supabase.from("estoque").select("*").order("produto"),
      supabase.from("perdas").select("*").order("created_at", { ascending: false }),
    ]);
    setPedidos(p.data || []);
    setEstoque(e.data || []);
    setPerdas(l.data || []);
    setCarregando(false);
  };

  const entrar = async () => {
    if (!login.email || !login.senha) { setErroLogin("Preencha e-mail e senha."); return; }
    setEntrando(true);
    setErroLogin("");
    const { error } = await supabase.auth.signInWithPassword({ email: login.email, password: login.senha });
    if (error) setErroLogin("E-mail ou senha incorretos.");
    setEntrando(false);
  };

  const sair = async () => {
    await supabase.auth.signOut();
    setPedidos([]); setEstoque([]); setPerdas([]);
    setLogin({ email: login.email, senha: "" });
    setCarregando(true);
  };

  const trocarAba = (a: Aba) => { setAba(a); setForm(null); setErro(""); };
  const abrirForm = (f: Exclude<Form, null>) => { setForm(form === f ? null : f); setErro(""); };

  const salvar = async (tabela: string, dados: Record<string, unknown>, depois: () => void) => {
    setSalvando(true);
    setErro("");
    const { error } = await supabase.from(tabela).insert(dados);
    if (error) setErro("Nao foi possivel salvar. Tente de novo.");
    else { depois(); setForm(null); await carregar(); }
    setSalvando(false);
  };

  const remover = async (tabela: string, id: string, aviso: string) => {
    if (!confirm(aviso)) return;
    await supabase.from(tabela).delete().eq("id", id);
    await carregar();
  };

  const mudarStatus = async (id: string, status: string) => {
    await supabase.from("pedidos").update({ status }).eq("id", id);
    setPedidos(prev => prev.map(p => (p.id === id ? { ...p, status } : p)));
  };

  const salvarPedido = () => {
    if (!novoPedido.cliente_nome || !novoPedido.produto || !novoPedido.valor) { setErro("Preencha cliente, produto e valor."); return; }
    salvar("pedidos", { ...novoPedido, quantidade: parseInt(novoPedido.quantidade) || 1, valor: parseFloat(novoPedido.valor) }, () => setNovoPedido(PEDIDO_VAZIO));
  };

  const salvarItem = () => {
    if (!novoItem.produto || !novoItem.quantidade) { setErro("Preencha o produto e a quantidade."); return; }
    salvar("estoque", {
      produto: novoItem.produto, quantidade: parseInt(novoItem.quantidade),
      preco_custo: parseFloat(novoItem.preco_custo) || 0, preco_venda: parseFloat(novoItem.preco_venda) || 0,
      estoque_minimo: parseInt(novoItem.estoque_minimo) || 5,
    }, () => setNovoItem(ITEM_VAZIO));
  };

  const salvarPerda = () => {
    const qtd = parseInt(novaPerda.quantidade);
    if (!qtd || qtd <= 0) { setErro("Informe a quantidade perdida."); return; }
    const manual = novaPerda.produto_id === MANUAL;
    const item = manual ? undefined : estoque.find(i => i.id === novaPerda.produto_id);
    if (!manual && !item) { setErro("Escolha o produto."); return; }
    if (manual && !novaPerda.nome.trim()) { setErro("Digite o nome do item."); return; }
    if (item && qtd > item.quantidade) { setErro(`Voce tem so ${item.quantidade} un. de ${item.produto} no estoque.`); return; }
    salvar("perdas", {
      produto_id: item ? item.id : null,
      produto_nome: item ? item.produto : novaPerda.nome.trim(),
      quantidade: qtd, motivo: novaPerda.motivo,
      custo_unitario: item ? item.preco_custo : parseFloat(novaPerda.custo) || 0,
      observacao: novaPerda.observacao || null,
    }, () => setNovaPerda(PERDA_VAZIA));
  };

  const validos = pedidos.filter(p => p.status !== "cancelado");
  const receita = soma(validos.map(p => p.valor));
  const receitaMes = soma(validos.filter(p => noMes(p.created_at)).map(p => p.valor));
  const perdasTotal = soma(perdas.map(custoPerda));
  const perdasMes = soma(perdas.filter(l => noMes(l.created_at)).map(custoPerda));
  const pendentes = pedidos.filter(p => p.status === "aguardando" || p.status === "producao").length;
  const baixos = estoque.filter(i => i.quantidade <= limite(i));
  const pedidosFiltrados = filtro === "todos" ? pedidos : pedidos.filter(p => p.status === filtro);
  const porMotivo = MOTIVOS.map(m => ({ m, total: soma(perdas.filter(l => l.motivo === m).map(custoPerda)) })).filter(x => x.total > 0);

  const botaoNovo = (f: Exclude<Form, null>, texto: string) => (
    <button style={{ ...s.btn, marginBottom: "16px" }} onClick={() => abrirForm(f)}>{form === f ? "Cancelar" : texto}</button>
  );
  const botaoSalvar = (texto: string, aoClicar: () => void) => (
    <>
      {erro && <p style={s.erro}>{erro}</p>}
      <button style={s.btn} onClick={aoClicar} disabled={salvando}>{salvando ? "Salvando..." : texto}</button>
    </>
  );

  if (checando) return <div style={s.root}><p style={s.muted}>Carregando...</p></div>;

  if (!logado) {
    return (
      <div style={s.root}>
        <div style={{ ...s.container, maxWidth: "360px" }}>
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>🕐</div>
            <h1 style={{ ...s.title, fontSize: "28px", letterSpacing: "4px" }}>KAIROS</h1>
            <p style={{ color: VERDE_CLARO, fontSize: "13px", fontFamily: "sans-serif", fontStyle: "italic", marginTop: "8px" }}>O tempo certo de presentear com amor</p>
          </div>
          <div style={s.card}>
            <Campo label="E-mail" type="email" placeholder="seu@email.com" value={login.email} onChange={e => setLogin({ ...login, email: e.target.value })} onKeyDown={e => e.key === "Enter" && entrar()} />
            <Campo label="Senha" type="password" placeholder="........" value={login.senha} onChange={e => setLogin({ ...login, senha: e.target.value })} onKeyDown={e => e.key === "Enter" && entrar()} />
            {erroLogin && <p style={s.erro}>{erroLogin}</p>}
            <button style={s.btn} onClick={entrar} disabled={entrando}>{entrando ? "Entrando..." : "Entrar"}</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={s.root}>
      <div style={s.container}>
        <div style={s.topBar}>
          <div>
            <p style={s.tag}>Gestao</p>
            <h1 style={s.title}>KAIROS</h1>
            <p style={s.subtitle}>O tempo certo de presentear com amor</p>
          </div>
          <button style={s.sair} onClick={sair}>Sair</button>
        </div>

        <div style={s.tabs}>
          {ABAS.map(([id, nome]) => (
            <button key={id} style={{ ...s.tab, background: aba === id ? VERDE : CARD, color: aba === id ? "#fff" : "#888", border: `2px solid ${aba === id ? VERDE : BORDA}` }} onClick={() => trocarAba(id)}>{nome}</button>
          ))}
        </div>

        {carregando ? <p style={s.muted}>Carregando...</p> : (
          <>
            {aba === "pedidos" && (
              <div>
                <div style={s.stats}>
                  <div style={s.stat}><p style={s.statLabel}>Pendentes</p><p style={{ ...s.statValue, color: "#c8a96e" }}>{pendentes}</p></div>
                  <div style={s.stat}><p style={s.statLabel}>Total pedidos</p><p style={s.statValue}>{pedidos.length}</p></div>
                </div>
                {botaoNovo("pedido", "+ Novo Pedido")}
                {form === "pedido" && (
                  <div style={s.card}>
                    <Campo label="Nome do cliente" placeholder="Ex: Maria Silva" value={novoPedido.cliente_nome} onChange={e => setNovoPedido({ ...novoPedido, cliente_nome: e.target.value })} />
                    <Campo label="WhatsApp" type="tel" placeholder="(51) 99999-9999" value={novoPedido.cliente_telefone} onChange={e => setNovoPedido({ ...novoPedido, cliente_telefone: e.target.value })} />
                    <Campo label="Produto" placeholder="Ex: Caneca sublimada" value={novoPedido.produto} onChange={e => setNovoPedido({ ...novoPedido, produto: e.target.value })} />
                    <div style={s.duas}>
                      <div><Campo label="Quantidade" type="number" value={novoPedido.quantidade} onChange={e => setNovoPedido({ ...novoPedido, quantidade: e.target.value })} /></div>
                      <div><Campo label="Valor (R$)" type="number" placeholder="35.00" value={novoPedido.valor} onChange={e => setNovoPedido({ ...novoPedido, valor: e.target.value })} /></div>
                    </div>
                    <Campo label="Observacao" placeholder="Ex: foto do cliente, cor preferida" value={novoPedido.observacao} onChange={e => setNovoPedido({ ...novoPedido, observacao: e.target.value })} />
                    {botaoSalvar("Salvar pedido", salvarPedido)}
                  </div>
                )}
                <div style={s.filtros}>
                  {["todos", ...STATUS_LISTA].map(f => (
                    <button key={f} style={{ ...s.chip, background: filtro === f ? VERDE : CARD, color: filtro === f ? "#fff" : "#888", border: `2px solid ${filtro === f ? VERDE : BORDA}` }} onClick={() => setFiltro(f)}>
                      {f === "todos" ? "Todos" : f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
                {pedidosFiltrados.length === 0 ? <Vazio icone="📦" texto="Nenhum pedido encontrado." /> : pedidosFiltrados.map(p => (
                  <div key={p.id} style={s.item}>
                    <div style={s.itemHead}>
                      <div>
                        <p style={s.itemTitle}>{p.cliente_nome}</p>
                        {p.cliente_telefone && <p style={s.itemSub}>📱 {p.cliente_telefone}</p>}
                      </div>
                      <span style={badge(STATUS_CORES[p.status])}>{p.status}</span>
                    </div>
                    <p style={s.info}>📦 {p.produto} · x{p.quantidade}</p>
                    <p style={s.info}>💰 {brl(p.valor)}</p>
                    {p.observacao && <p style={s.info}>📝 {p.observacao}</p>}
                    <p style={s.info}>🕐 {new Date(p.created_at).toLocaleDateString("pt-BR")}</p>
                    <div style={s.acoes}>
                      {STATUS_LISTA.filter(st => st !== p.status && st !== "cancelado").map(st => (
                        <button key={st} style={acao(STATUS_CORES[st])} onClick={() => mudarStatus(p.id, st)}>{st.charAt(0).toUpperCase() + st.slice(1)}</button>
                      ))}
                      {p.status !== "cancelado" && <button style={acao("#e0a030")} onClick={() => mudarStatus(p.id, "cancelado")}>Cancelar</button>}
                      <button style={acao(VERMELHO)} onClick={() => remover("pedidos", p.id, "Excluir este pedido?")}>Excluir</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {aba === "estoque" && (
              <div>
                {baixos.length > 0 && (
                  <div style={s.alerta}>⚠️ Estoque baixo: {baixos.map(i => `${i.produto} (${i.quantidade})`).join(", ")}</div>
                )}
                {botaoNovo("estoque", "+ Adicionar Produto")}
                {form === "estoque" && (
                  <div style={s.card}>
                    <Campo label="Produto" placeholder="Ex: Caneca branca 325ml" value={novoItem.produto} onChange={e => setNovoItem({ ...novoItem, produto: e.target.value })} />
                    <div style={s.duas}>
                      <div><Campo label="Quantidade" type="number" placeholder="0" value={novoItem.quantidade} onChange={e => setNovoItem({ ...novoItem, quantidade: e.target.value })} /></div>
                      <div><Campo label="Avisar abaixo de" type="number" value={novoItem.estoque_minimo} onChange={e => setNovoItem({ ...novoItem, estoque_minimo: e.target.value })} /></div>
                    </div>
                    <div style={s.duas}>
                      <div><Campo label="Preco custo" type="number" placeholder="0.00" value={novoItem.preco_custo} onChange={e => setNovoItem({ ...novoItem, preco_custo: e.target.value })} /></div>
                      <div><Campo label="Preco venda" type="number" placeholder="0.00" value={novoItem.preco_venda} onChange={e => setNovoItem({ ...novoItem, preco_venda: e.target.value })} /></div>
                    </div>
                    {botaoSalvar("Salvar produto", salvarItem)}
                  </div>
                )}
                {estoque.length === 0 ? <Vazio icone="🗃️" texto="Nenhum produto cadastrado." /> : estoque.map(i => {
                  const baixo = i.quantidade <= limite(i);
                  return (
                    <div key={i.id} style={s.item}>
                      <div style={s.itemHead}>
                        <p style={s.itemTitle}>{i.produto}</p>
                        <span style={badge(baixo ? VERMELHO : VERDE_CLARO)}>{i.quantidade} un.</span>
                      </div>
                      <p style={s.info}>💲 Custo: {brl(i.preco_custo)} · Venda: {brl(i.preco_venda)}</p>
                      {i.preco_venda > 0 && i.preco_custo > 0 && (
                        <p style={{ ...s.info, color: VERDE_CLARO }}>📈 Margem: {brl(i.preco_venda - i.preco_custo)} ({(((i.preco_venda - i.preco_custo) / i.preco_custo) * 100).toFixed(0)}%)</p>
                      )}
                      <p style={s.itemSub}>Aviso quando ficar com {limite(i)} un. ou menos</p>
                      <div style={s.acoes}>
                        <button style={acao(VERMELHO)} onClick={() => remover("estoque", i.id, "Excluir este produto?")}>Excluir</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {aba === "perdas" && (
              <div>
                <div style={s.stats}>
                  <div style={s.stat}><p style={s.statLabel}>Perdido no mes</p><p style={{ ...s.statValue, color: "#e57373" }}>{brl(perdasMes)}</p></div>
                  <div style={s.stat}><p style={s.statLabel}>Perdido no total</p><p style={s.statValue}>{brl(perdasTotal)}</p></div>
                </div>
                {(
                  <>
                    {botaoNovo("perda", "+ Registrar perda")}
                    {form === "perda" && (
                      <div style={s.card}>
                        <label style={s.label}>Produto</label>
                        <select style={s.input} value={novaPerda.produto_id} onChange={e => setNovaPerda({ ...novaPerda, produto_id: e.target.value })}>
                          <option value="" style={{ background: FUNDO }}>Escolha o produto</option>
                          {estoque.map(i => <option key={i.id} value={i.id} style={{ background: FUNDO }}>{i.produto} ({i.quantidade} un.)</option>)}
                          <option value={MANUAL} style={{ background: FUNDO }}>✍️ Outro item (digitar)</option>
                        </select>
                        {novaPerda.produto_id === MANUAL && (
                          <>
                            <Campo label="Nome do item" placeholder="Ex: papel de sublimacao" value={novaPerda.nome} onChange={e => setNovaPerda({ ...novaPerda, nome: e.target.value })} />
                            <Campo label="Custo por unidade (R$)" type="number" placeholder="0.00" value={novaPerda.custo} onChange={e => setNovaPerda({ ...novaPerda, custo: e.target.value })} />
                          </>
                        )}
                        <Campo label="Quantidade perdida" type="number" value={novaPerda.quantidade} onChange={e => setNovaPerda({ ...novaPerda, quantidade: e.target.value })} />
                        <label style={s.label}>Motivo</label>
                        <select style={s.input} value={novaPerda.motivo} onChange={e => setNovaPerda({ ...novaPerda, motivo: e.target.value })}>
                          {MOTIVOS.map(m => <option key={m} value={m} style={{ background: FUNDO }}>{m}</option>)}
                        </select>
                        <Campo label="Observacao" placeholder="Ex: tinta borrou na prensa" value={novaPerda.observacao} onChange={e => setNovaPerda({ ...novaPerda, observacao: e.target.value })} />
                        {botaoSalvar("Registrar perda", salvarPerda)}
                      </div>
                    )}
                  </>
                )}
                {perdas.length === 0 ? <Vazio icone="✅" texto="Nenhuma perda registrada." /> : perdas.map(l => (
                  <div key={l.id} style={s.item}>
                    <div style={s.itemHead}>
                      <p style={s.itemTitle}>{l.produto_nome} · x{l.quantidade}</p>
                      <span style={badge("#e57373")}>{brl(custoPerda(l))}</span>
                    </div>
                    <p style={s.info}>⚠️ {l.motivo}</p>
                    {l.observacao && <p style={s.info}>📝 {l.observacao}</p>}
                    <p style={s.info}>🕐 {new Date(l.created_at).toLocaleDateString("pt-BR")}</p>
                    <div style={s.acoes}>
                      <button style={acao(VERMELHO)} onClick={() => remover("perdas", l.id, "Excluir esta perda? Se ela veio do estoque, as unidades voltam para ele.")}>Excluir</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {aba === "financeiro" && (
              <div>
                <div style={s.stats}>
                  <div style={s.stat}><p style={s.statLabel}>Receita do mes</p><p style={{ ...s.statValue, color: VERDE_CLARO }}>{brl(receitaMes)}</p></div>
                  <div style={s.stat}><p style={s.statLabel}>Perdas do mes</p><p style={{ ...s.statValue, color: "#e57373" }}>{brl(perdasMes)}</p></div>
                  <div style={s.stat}><p style={s.statLabel}>Receita total</p><p style={s.statValue}>{brl(receita)}</p></div>
                  <div style={s.stat}><p style={s.statLabel}>Perdas total</p><p style={s.statValue}>{brl(perdasTotal)}</p></div>
                </div>
                <div style={s.card}>
                  <p style={s.statLabel}>Receita menos perdas (mes)</p>
                  <p style={{ ...s.statValue, fontSize: "24px", color: receitaMes - perdasMes >= 0 ? VERDE_CLARO : "#e57373" }}>{brl(receitaMes - perdasMes)}</p>
                  <p style={{ ...s.itemSub, marginTop: "8px" }}>Ainda nao desconta o custo dos materiais de cada pedido.</p>
                </div>
                <div style={s.card}>
                  <p style={{ ...s.tag, marginBottom: "12px" }}>Pedidos por status</p>
                  {STATUS_LISTA.map(st => {
                    const lista = pedidos.filter(p => p.status === st);
                    return (
                      <div key={st} style={s.linha}>
                        <span style={{ color: "#ccc", fontFamily: "sans-serif", fontSize: "13px", textTransform: "capitalize" }}>
                          <span style={{ display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: STATUS_CORES[st], marginRight: "10px" }} />{st} ({lista.length})
                        </span>
                        <span style={{ color: STATUS_CORES[st], fontFamily: "sans-serif", fontSize: "13px", fontWeight: "700" }}>{brl(soma(lista.map(p => p.valor)))}</span>
                      </div>
                    );
                  })}
                </div>
                {porMotivo.length > 0 && (
                  <div style={s.card}>
                    <p style={{ ...s.tag, marginBottom: "12px" }}>Onde estamos perdendo</p>
                    {porMotivo.map(x => (
                      <div key={x.m} style={s.linha}>
                        <span style={{ color: "#ccc", fontFamily: "sans-serif", fontSize: "13px" }}>{x.m}</span>
                        <span style={{ color: "#e57373", fontFamily: "sans-serif", fontSize: "13px", fontWeight: "700" }}>{brl(x.total)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div style={s.card}>
                  <p style={{ ...s.tag, marginBottom: "12px" }}>Ultimos pedidos</p>
                  {pedidos.slice(0, 5).map(p => (
                    <div key={p.id} style={s.linha}>
                      <div>
                        <p style={{ color: "#fff", fontFamily: "sans-serif", fontSize: "13px", margin: "0 0 2px" }}>{p.cliente_nome}</p>
                        <p style={{ color: "#888", fontFamily: "sans-serif", fontSize: "11px", margin: 0 }}>{p.produto}</p>
                      </div>
                      <p style={{ color: VERDE_CLARO, fontFamily: "sans-serif", fontSize: "13px", fontWeight: "700", margin: 0 }}>{brl(p.valor)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
