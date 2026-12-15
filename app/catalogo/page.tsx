"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";

interface Produto { id: string; nome: string; descricao: string | null; preco: number | null; foto_url: string | null; }

const WHATSAPP = "5551993717634";
const VERDE = "#4a7358", VERDE_CLARO = "#7d9a86", FUNDO = "#e9ecdf", CARD = "#f7f8f2", BORDA = "#d3d9c6";

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const linkZap = (texto: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

export default function Catalogo() {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    supabase.from("catalogo").select("id,nome,descricao,preco,foto_url").eq("ativo", true).order("created_at", { ascending: false })
      .then(({ data }) => { setProdutos(data || []); setCarregando(false); });
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: FUNDO, fontFamily: "'Georgia', serif", color: VERDE, padding: "32px 16px 56px" }}>
      <div style={{ maxWidth: "720px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <h1 style={{ fontSize: "32px", letterSpacing: "8px", fontWeight: 400, margin: "0 0 8px" }}>KAIROS</h1>
          <p style={{ fontSize: "14px", fontStyle: "italic", color: VERDE_CLARO, margin: "0 0 20px" }}>O tempo certo de presentear com amor</p>
          <a href={linkZap("Oi! Vim pelo catalogo da Kairos e gostaria de fazer um pedido.")} target="_blank" rel="noopener noreferrer"
            style={{ display: "inline-block", background: VERDE, color: "#fff", textDecoration: "none", borderRadius: "999px", padding: "12px 24px", fontFamily: "sans-serif", fontSize: "14px", fontWeight: 600 }}>
            💬 Falar com a Kairos
          </a>
        </div>

        {carregando ? (
          <p style={{ textAlign: "center", fontFamily: "sans-serif", color: VERDE_CLARO }}>Carregando...</p>
        ) : produtos.length === 0 ? (
          <p style={{ textAlign: "center", fontFamily: "sans-serif", color: VERDE_CLARO, padding: "40px 0" }}>Em breve, novidades por aqui. 🌿</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: "14px" }}>
            {produtos.map(p => (
              <div key={p.id} style={{ background: CARD, border: `1px solid ${BORDA}`, borderRadius: "16px", overflow: "hidden", display: "flex", flexDirection: "column" }}>
                {p.foto_url ? (
                  <img src={p.foto_url} alt={p.nome} loading="lazy" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} />
                ) : (
                  <div style={{ width: "100%", aspectRatio: "1 / 1", background: BORDA, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "40px" }}>🎁</div>
                )}
                <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "6px", flex: 1 }}>
                  <p style={{ margin: 0, fontSize: "15px", fontWeight: 700 }}>{p.nome}</p>
                  {p.descricao && <p style={{ margin: 0, fontSize: "12px", fontFamily: "sans-serif", color: VERDE_CLARO, lineHeight: 1.4 }}>{p.descricao}</p>}
                  <p style={{ margin: "auto 0 6px", fontSize: "14px", fontFamily: "sans-serif", fontWeight: 700 }}>{p.preco ? brl(p.preco) : "Consulte o valor"}</p>
                  <a href={linkZap(`Oi! Vi o produto "${p.nome}" no catalogo da Kairos e quero fazer um pedido.`)} target="_blank" rel="noopener noreferrer"
                    style={{ background: VERDE, color: "#fff", textDecoration: "none", textAlign: "center", borderRadius: "10px", padding: "10px", fontFamily: "sans-serif", fontSize: "13px", fontWeight: 600 }}>
                    Pedir pelo WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        <p style={{ textAlign: "center", fontFamily: "sans-serif", fontSize: "12px", color: VERDE_CLARO, marginTop: "40px" }}>Kairos com Amor · produtos personalizados</p>
      </div>
    </div>
  );
}
