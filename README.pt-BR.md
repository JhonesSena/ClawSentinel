<div align="center">

# 🛡️ ClawSentinel

### Plano de controle, observabilidade, custos e segurança para agentes OpenClaw.

**Criado por [JhonesSena](https://github.com/JhonesSena)**

[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/status-alpha-orange.svg)](#status-do-projeto)
[![OpenClaw](https://img.shields.io/badge/OpenClaw-observabilidade-6f42c1.svg)](#integra%C3%A7%C3%A3o-com-openclaw)
[![Feito por JhonesSena](https://img.shields.io/badge/feito%20por-JhonesSena-111111.svg)](https://github.com/JhonesSena)

![ClawSentinel](img/ii.jpg)

**Saiba quem fez o quê, quando, usando qual modelo/ferramenta, quanto custou e se a ação deveria ter sido permitida.**

[English](README.md) · [Arquitetura](docs/architecture.md) · [Integração com banco existente](docs/integration-existing-database.md) · [Segurança](SECURITY.md) · [Roadmap](ROADMAP.md)

</div>

---

## O que é o ClawSentinel?

ClawSentinel é uma **central de governança para agentes OpenClaw**. Ele separa o catálogo de agentes da empresa do runtime real do OpenClaw e adiciona uma camada determinística para observabilidade, custos, auditoria, segurança e bloqueio.

| Área | O que o ClawSentinel responde |
|---|---|
| Runtime | Este agente realmente existe e está online no OpenClaw? |
| Modelos | Qual modelo está configurado e qual modelo executou de verdade? |
| Custos | Quantos tokens e dólares cada agente/sessão/run consumiu? |
| Skills | Quais skills estão disponíveis e quais foram utilizadas? |
| Memória | Quais memórias existem e quando foram lidas ou alteradas? |
| Tools | Quais ferramentas, comandos, web calls ou ações externas foram executadas? |
| Sessões | O que aconteceu em cada sessão? |
| Segurança | O que foi permitido, negado ou enviado para aprovação? |
| Credenciais | Quais SecretRefs foram referenciadas, sem armazenar o segredo? |
| Auditoria | É possível reconstruir toda a linha do tempo do agente? |

> O ClawSentinel **não é mais um agente de IA**. Monitoramento, orçamento, regras, auditoria e circuit breaker funcionam em código e não precisam gastar tokens de LLM.

---

## Objetivo central

Transformar agentes autônomos em componentes **observáveis, auditáveis, controláveis e conscientes de orçamento**.

```text
OpenClaw
   │
   ▼
Adapter / Hooks ClawSentinel
   │
   ├──► Policy Engine ───► permitir / negar / aprovação
   ├──► Cost Engine ─────► tokens / USD / orçamento
   ├──► Circuit Breaker ─► loops / anomalias / gasto descontrolado
   └──► Event Ledger ────► trilha de auditoria
                            │
                            ▼
                         MySQL
                            │
                            ▼
                        Dashboard
```

---

## O que aparece na tela de cada agente

```text
AG-CURADOR                                      ONLINE
────────────────────────────────────────────────────────
OpenClaw ID        ag-curador
Modelo configurado nvidia/nemotron-...
Modelo efetivo     nvidia/nemotron-...
Fallback           não

Consumo hoje       $1.82
Consumo mês        $31.44
Budget mês         $50.00
Tokens IN          1.8M
Tokens OUT         243K
Cache READ         6.2M

Sessões            8
Tool calls          312
Falhas              7
Subagentes          2

Memórias            27 fontes
Skills habilitadas  4
Alertas críticos    0
Aprovações          1
Modo de controle    APPROVAL
```

Abaixo da visão geral, a timeline mostra eventos como modelo escolhido, fallback, tool call, custo, leitura de memória, bloqueio, aprovação e envio de mensagem.

---

## Estados separados

O projeto evita usar um único `status` para tudo:

```text
status_negocio:   active | paused | inactive
provisionado:     true | false
status_runtime:   not_provisioned | online | offline | error | quarantined | blocked
modo_controle:    normal | watch | restricted | approval | quarantine | blocked
```

Assim, um agente pode estar `active` no seu catálogo e ainda não estar provisionado no OpenClaw.

---

## Subir localmente

```bash
git clone https://github.com/JhonesSena/ClawSentinel.git
cd ClawSentinel
cp .env.example .env
docker compose up --build
```

Acesse:

```text
Dashboard: http://localhost:8088
API:       http://localhost:8080
Health:    http://localhost:8080/health
```

---

## Segurança por padrão

O ClawSentinel trabalha com **telemetria orientada a metadados**. O banco deve guardar identificadores, modelo, ferramenta, tokens, custo, duração, decisão, fingerprints e referências.

Não grave API keys, tokens, credenciais, prompts completos ou respostas completas sem uma política explícita de retenção e privacidade.

Credenciais devem ser representadas por SecretRefs ou identificadores equivalentes.

---

## Status do projeto

**Alpha / foundation.** A arquitetura, schema, API, ledger, policy engine, budget flow, adapter, dashboard, Docker, CI e documentação estão prontos como base de projeto open source.

Antes de produção, conecte o adapter aos hooks exatos disponibilizados pela versão do OpenClaw instalada no seu ambiente.

---

## Autor

**JhonesSena**

ClawSentinel nasce com uma ideia simples:

> **Observe. Govern. Protect.**

MIT License. Não afiliado oficialmente ao projeto OpenClaw.
