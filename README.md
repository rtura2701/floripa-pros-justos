# Floripa pros Justos — Assistente de Viagem na Ilha de Florianópolis

Aplicação web **mobile-first** (com suporte a **PWA**) focada exclusivamente na **Ilha de Santa Catarina (Florianópolis - SC)**, construída 100% com serviços gratuitos e sem exigir cartão de crédito.

## Recursos

- **Mapa interativo travado na Ilha** (`react-leaflet` + OpenStreetMap) com pinos por categoria.
- **Filtros rápidos**: `Praias`, `Café`, `Bar & Samba`, `Feirinha`, `Outdoor` e `Perto de mim` via Overpass/Nominatim.
- **Assistente IA opcional (Gemini API gratuita)** para pedidos em linguagem natural, travado na Ilha de Florianópolis.
- **Clima e vento em tempo real** (Open-Meteo) para toda a Ilha e para cada local.
- **Fotos e resumos automáticos** via Wikipedia (PT/EN) e Wikimedia Commons.
- **Links de 1 clique**: Google Maps, Waze, Cardápio no Google/iFood, Instagram & Agenda e Mais fotos.

## Como rodar localmente

```bash
npm install
npm run dev
```

Para gerar o build de produção:

```bash
npm run build
```

## Onde colar a chave gratuita da Gemini API

1. Crie uma chave gratuita (sem cartão de crédito) no [Google AI Studio](https://aistudio.google.com/apikey).
2. Abra o **Floripa pros Justos**, toque no ícone de **Configurações** (engrenagem no canto superior direito) e cole a chave.
3. Ela fica salva apenas no `localStorage` do seu navegador (nunca vai para o GitHub).
4. Opcionalmente, para desenvolvimento local, copie `.env.example` para `.env.local` e preencha `VITE_GEMINI_API_KEY`.

> Sem chave configurada, os filtros rápidos e a busca pelo OpenStreetMap continuam funcionando normalmente.

## Deploy automático no Netlify

O projeto já inclui [`netlify.toml`](./netlify.toml) com `command = "npm run build"`, `publish = "dist"` e redirect SPA (`/* -> /index.html`).

1. Suba este repositório para o GitHub.
2. No Netlify, clique em **Add new site → Import an existing project → GitHub** e selecione o repositório.
3. Confirme o deploy — o Netlify detectará o `netlify.toml` automaticamente.
