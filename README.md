# EquiFlow — Projeto Empresarial Completo

> **Plataforma digital para conectar cavaleiros, tratadores/grooms e serviços do setor equestre.**  
> *Documento de consolidação da ideia, funcionalidades, modelo de negócio e plano de desenvolvimento.*

---

## 1. Resumo Executivo

O **EquiFlow** é uma plataforma digital concebida especificamente para o setor equestre com o objetivo de resolver uma necessidade concreta: aproximar cavaleiros, proprietários, centros hípicos e outros profissionais a tratadores (*grooms*) e trabalhadores freelancers disponíveis para competições e trabalho de estábulo.

A ideia nasceu da experiência prática no meio equestre e da perceção de que a contratação destes profissionais é frequentemente efetuada através de contactos pessoais, grupos, mensagens e recomendações informais. O EquiFlow visa transformar esse processo num ecossistema organizado, rápido, transparente e seguro.

> **Foco:** O projeto não pretende ser uma aplicação para marcar aulas de equitação. O foco principal é o trabalho e os serviços profissionais associados aos cavalos, especialmente tratadores/grooms, apoio em concursos, trabalho de estábulo e serviços complementares.

---

## 2. A Ideia EquiFlow

O conceito central baseia-se num marketplace especializado:
- **Contratante:** Publica uma necessidade ou pesquisa profissionais disponíveis por data, concurso ou região.
- **Prestador de serviço:** Cria um perfil profissional, apresentando experiência, preços, disponibilidade e avaliações.
- **Plataforma:** Facilita a descoberta, comunicação, reserva, pagamento e validação mútua.

---

## 3. Problema que o EquiFlow Resolve

- Dificuldade em encontrar tratadores/grooms disponíveis para concursos com pouca antecedência.
- Dependência excessiva de redes informais e contactos pessoais dispersos.
- Falta de informação centralizada sobre experiência, tarifas, disponibilidade e localização.
- Dificuldade dos freelancers em promoverem os seus serviços e preencherem a agenda.
- Falta de um sistema de reputação e verificação específico para o meio equestre.
- Gestão desorganizada de marcações, pagamentos e cancelamentos.
- Dificuldade no acesso rápido a serviços urgentes (ex.: apoio veterinário de emergência em provas).

---

## 4. Solução Proposta

Ambiente digital unificado com:
- Pesquisa avançada por tipo de serviço, localização, distância, data e preço.
- Perfis profissionais detalhados com fotografia, histórico e selo de verificação.
- Calendário de disponibilidade em tempo real.
- Base de dados integrada de concursos e eventos equestres.
- Fluxo estruturado de pedidos e reservas (*Pedido &rarr; Confirmação &rarr; Pagamento &rarr; Serviço &rarr; Avaliação*).
- Marketplace de produtos e equipamentos equestres.
- Diretório de emergência veterinária e contactos úteis.
- Integração de pagamentos com MB WAY e métodos internacionais.

---

## 5. Público-Alvo

1. **Tratadores/Grooms e Freelancers:** Profissionais de estábulo e apoio a concursos à procura de trabalhos regulares ou pontuais.
2. **Cavaleiros e Proprietários:** Amadores e profissionais, equipas de competição e proprietários com necessidade de suporte técnico e maneio.
3. **Centros Hípicos, Coudelarias e Empresas:** Entidades organizadoras de concursos e empresas do ecossistema equestre.

---

## 6. Funcionalidades Principais

### 6.1. Perfis Profissionais
- Fotografia, biografia e localização geral.
- Especialidades (maneio, tranças, limpeza, apoio em pista, preparação de viagem).
- Experiência comprovada em concursos nacionais e internacionais.
- Tarifas diárias ou por serviço.
- Selo de perfil verificado e avaliações de clientes anteriores.

### 6.2. Pesquisa, Filtros e Calendário
- Filtros por distância geográfica, datas disponíveis, custo diário e nota média.
- Calendário interativo para gestão de agenda e prevenção de conflitos de reservas.

### 6.3. Concursos e Eventos
- Listagem e calendário oficial de concursos equestres.
- Associação direta de pedidos de groom a provas e locais específicos.

### 6.4. Marketplace Equestre
- Compra e venda de equipamento, vestuário e suplementação.
- Taxa de transação reduzida (ex.: ~2 € por operação, a validar).

### 6.5. Diretório Veterinário de Emergência
- Localização rápida de clínicas, hospitais veterinários e médicos de serviço na zona do concurso.

---

## 7. Modelo de Negócio

- **Comissão sobre Reservas:** Percentagem ou taxa fixa sobre o valor do serviço contratado.
- **Taxa de Transação no Marketplace:** Modelo fixo ou percentual em transações de equipamentos.
- **Subscrições Premium:** Destaque nos resultados de pesquisa, ferramentas avançadas de gestão e estatísticas de perfil.
- **Publicidade e Patrocínios:** Parcerias com marcas de rações, equipamentos, coudelarias e seguradoras equestres.
- **Serviços B2B:** Gestão de equipas para centros hípicos e organizadores de eventos.

---

## 8. Prioridades de Desenvolvimento (Roadmap)

| Prioridade | Funcionalidade | Fase |
| :--- | :--- | :--- |
| **Muito Alta** | Perfis profissionais | MVP (Fase 1) |
| **Muito Alta** | Pesquisa e filtros | MVP (Fase 1) |
| **Muito Alta** | Pedidos e reservas | MVP (Fase 1) |
| **Muito Alta** | Calendário / Disponibilidade | MVP (Fase 1) |
| **Alta** | Avaliações e verificação de perfil | MVP (Fase 1) |
| **Alta** | Base de dados de Concursos | MVP / Fase 2 |
| **Média** | Integração de Pagamentos (MB WAY) | Fase 2 |
| **Média** | Marketplace equestre | Fase 2 |
| **Média** | Diretório de Emergência veterinária | Fase 2 |
| **Baixa** | Subscrições Premium & Ferramentas B2B | Fase 3 |
| **Baixa** | Expansão Internacional (Espanha / Europa) | Fase 4 |

---

## 9. Arquivos do Repositório

- [`EquiFlow_Projeto_Empresarial_Completo.docx`](./EquiFlow_Projeto_Empresarial_Completo.docx): Documento original completo em formato Word com todo o detalhe estratégico, modelo operacional e questionário de validação.
- [`README.md`](./README.md): Especificação e visão geral do projeto.

---

## Desenvolvimento

```bash
npm install
npm run dev       # servidor local (Vite)
npm run lint      # oxlint
npm run build     # typecheck + build de produção em dist/
```

O formulário de validação da landing page grava as inscrições no Google Sheets.
A configuração (Apps Script + `VITE_LEADS_ENDPOINT`) está em [`docs/google-sheets/README.md`](docs/google-sheets/README.md).
