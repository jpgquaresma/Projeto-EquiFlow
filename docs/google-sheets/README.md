# Leads do formulário → Google Sheets

O formulário de validação da landing page (versão React e `equiflow_landing.html`)
envia cada inscrição para uma folha do Google Sheets, através de um **Web App do
Google Apps Script**. Não há servidor próprio nem custos.

## 1. Criar a folha e o script

1. Cria uma folha nova em <https://sheets.new> (ex.: `EquiFlow — Leads`).
2. Menu **Extensões → Apps Script**.
3. Apaga o conteúdo de `Code.gs` e cola o conteúdo de [`Code.gs`](./Code.gs) deste repositório.
4. Guarda (💾).

A folha `Leads`, com os cabeçalhos, é criada automaticamente na primeira inscrição.

## 2. Publicar como Web App

1. **Implementar → Nova implementação**.
2. Tipo: **Aplicação Web**.
3. *Executar como*: **Eu** (a tua conta).
4. *Quem tem acesso*: **Qualquer pessoa** — tem de ser assim, porque os visitantes da landing page não têm sessão Google.
5. **Implementar** e autoriza as permissões pedidas (acesso à folha).
6. Copia o **URL da aplicação Web** (termina em `/exec`).

Teste rápido: abre o URL no browser. Deve aparecer `{"ok":true,"service":"equiflow-leads"}`.

> Se mais tarde alterares o `Code.gs`, faz **Implementar → Gerir implementações → Editar → Nova versão**, para manteres o mesmo URL.

## 3. Ligar o frontend

**App React (Vite):**

```bash
cp .env.example .env.local
# edita .env.local:
VITE_LEADS_ENDPOINT=https://script.google.com/macros/s/XXXXXXXX/exec
npm run dev   # ou npm run build
```

Em produção (Vercel, Netlify, GitHub Pages com Actions…), define `VITE_LEADS_ENDPOINT`
nas variáveis de ambiente do build.

**Standalone `equiflow_landing.html`:** edita a constante no início do `<script>`:

```js
const LEADS_ENDPOINT = 'https://script.google.com/macros/s/XXXXXXXX/exec';
```

Enquanto o URL não estiver definido, o formulário mostra uma mensagem de erro em vez
de fingir que guardou a inscrição.

## Segurança e notas

- O URL `/exec` é público por natureza (está no JavaScript da página). Proteções incluídas:
  - **honeypot** (campo invisível `website`): os pedidos de bots que o preenchem são ignorados;
  - validação do nome, do email e do WhatsApp no servidor, com limite de tamanho dos campos;
  - neutralização de fórmulas (`=`, `+`, `-`, `@` no início) para evitar *CSV/formula injection* na folha.
- Para ver se há spam, consulta a folha regularmente. Se for preciso, acrescenta um reCAPTCHA ou move o recetor para um backend próprio.
- **RGPD:** estás a recolher nome, email e telefone. Antes de divulgares a página, acrescenta um consentimento explícito e uma política de privacidade, e limita o acesso à folha.
- No browser do visitante fica só `{ id, role, region }`, para os contadores regionais. Os dados pessoais já não são guardados em `localStorage`, e a chave antiga `equiflow_validation_leads` é apagada automaticamente.
