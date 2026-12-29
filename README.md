# Floripa pros Justos — Guia em Tempo Real da Ilha de Florianópolis

Aplicação web **mobile-first** (com suporte a **PWA**) focada exclusivamente na **Ilha de Santa Catarina (Florianópolis - SC)**, 100% gratuita, instantânea e sem exigir chaves de API ou cartão de crédito.

## Recursos

- **Feed estilo Instagram em tempo real:** boletim ao vivo com temperatura, vento, chuva das próximas horas, altura das ondas (Open-Meteo Marine), nascer/pôr do sol e ordenação automática conforme o horário e o clima de Floripa.
- **Stories ao vivo com Cartões-Postais:** 9 Stories temáticos com fotos reais e galerias interativas.
- **Mirantes de Nascer & Pôr do Sol:** aba dedicada com filtros para `Nascer do sol` e `Pôr do sol` e horários do dia.
- **Mapa interativo travado na Ilha** (`react-leaflet` + OpenStreetMap) com pinos coloridos e GPS.
- **Busca rápida** via OpenStreetMap (Overpass + Nominatim) e **fotos/resumos** via Wikipedia e Wikimedia Commons.
- **Links de 1 clique:** Google Maps, Waze, Cardápio no Google/iFood, Instagram & Agenda e Mais fotos.

## Como rodar localmente

```bash
npm install
npm run dev
```

Para gerar o build de produção:

```bash
npm run build
```

## Deploy automático no Netlify

O projeto inclui [`netlify.toml`](./netlify.toml) com `command = "npm run build"`, `publish = "dist"` e redirect SPA (`/* -> /index.html`).
