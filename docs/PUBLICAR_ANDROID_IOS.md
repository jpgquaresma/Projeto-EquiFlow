# Guia de Publicação — EquiFlow (Android & iOS)

O projeto **EquiFlow** (`pt.equiflow.app`) está totalmente preparado com **Capacitor 8** para **Android** e **iOS**, com ligação automática à API de produção (`https://equiflow-pt.vercel.app/api/*`), Splash Screen, Status Bar e permissões exigidas pelas lojas.

---

## Dados Oficiais da App (para ambas as lojas)
- **Nome da App:** EquiFlow
- **Bundle ID / Application ID:** `pt.equiflow.app`
- **Versão inicial:** `1.0.0` (versionCode `1`)
- **URL da Política de Privacidade (obrigatório):** `https://equiflow-pt.vercel.app/privacidade.html`
- **URL de Suporte / Site:** `https://equiflow-pt.vercel.app`
- **Idiomas:** Português (`pt`), Espanhol (`es`), Inglês (`en`)
- **Eliminação de conta (exigido pela Apple & Google):** já implementada dentro da app em *Meu Perfil → Eliminar Conta (RGPD)*.

---

## 1. Publicar na Google Play Store (Android — \$25 USD pagamento único)

### Passo A — Criar conta Google Play Console
1. Acede a [play.google.com/console](https://play.google.com/console) e paga a taxa única de **\$25 USD**.
2. Cria uma nova app com o nome **EquiFlow** (Categoria: *Desporto* ou *Negócios*).

### Passo B — Gerar o ficheiro `.aab` (Android App Bundle)
- **Opção 1 (No teu PC com Android Studio):**
  1. Executa `npm run mobile:build` e depois `npm run cap:open:android`.
  2. No Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)**.
  3. Cria a tua chave (`.jks` keystore) e guarda-a num local seguro (vais precisar dela para todas as atualizações futuras).
- **Opção 2 (Na Cloud via GitHub Actions — sem instalar Android Studio):**
  1. Vai ao repositório GitHub → separador **Actions** → **EquiFlow Mobile Builds (Android & iOS)** → **Run workflow**.
  2. Descarrega o artefacto `equiflow-android-builds` (contém `.apk` para testar no telemóvel e `.aab`).

### Passo C — Submeter
1. Carrega o `.aab` assinado em **Produção** (ou **Teste Fechado** se for conta pessoal nova — a Google pede 12 testadores durante 14 dias em contas individuais).
2. Preenche a ficha da loja (descrição, screenshots de telemóvel, ícone `512×512` em `public/icons/icon-512x512.png`, link da política de privacidade).

---

## 2. Publicar na Apple App Store (iPhone/iPad — \$99 USD / ano)

### Passo A — Inscrever no Apple Developer Program
1. Acede a [developer.apple.com/programs](https://developer.apple.com/programs) e ativa a subscrição anual (**\$99 USD/ano**).
2. Cria a app em [appstoreconnect.apple.com](https://appstoreconnect.apple.com) com Bundle ID **`pt.equiflow.app`**.

### Passo B — Compilar e Enviar para o App Store Connect
- **Com um Mac (Xcode):**
  1. Executa `npm run mobile:build` e `npm run cap:open:ios`.
  2. No Xcode, seleciona a tua **Team** (conta Apple Developer) em *Signing & Capabilities*.
  3. Vai a **Product → Archive → Distribute App → App Store Connect**.
- **Sem Mac (Build na Cloud):**
  - Podes usar **Codemagic** (tem plano gratuito de 500 min/mês em macOS) ligado ao repositório GitHub `jpgquaresma/Projeto-EquiFlow`, ou usar o workflow `.github/workflows/mobile-builds.yml` no GitHub Actions para validar o build macOS.

### Passo C — Nota importante sobre Pagamentos na Apple App Store
- Serviços presenciais (reservar tratador, ferrador, transporte) podem usar Stripe / MB WAY normalmente.
- Para a subscrição digital **EquiFlow Team VIP** dentro da app iOS, a Apple exige usar **Apple In-App Purchase** (comissão de **15%** através do *App Store Small Business Program*).

---

## 3. Como atualizar as apps no futuro
Sempre que fizeres alterações ao site/app:
```bash
npm run mobile:build
```
Este comando compila a nova versão web e sincroniza automaticamente as pastas `android/` e `ios/`.
