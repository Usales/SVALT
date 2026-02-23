# Documentação Oficial: Projeto Svalt

## 1. Visão Geral e Propósito
O **Svalt** é uma plataforma de alto nível para gerenciamento de catálogos de vídeos e ativos digitais. O propósito principal é oferecer uma experiência de interface premium e fluida, operando de forma totalmente autônoma (sem backend), utilizando persistência local e dados estáticos para garantir velocidade instantânea e zero dependência de infraestrutura externa.

## 2. Requisitos

### 2.1 Requisitos Funcionais (RF)
- **RF01**: Listagem dinâmica de vídeos com metadados detalhados (título, descrição, duração, categoria).
- **RF02**: Sistema de busca e filtragem por categorias e palavras-chave.
- **RF03**: Player de vídeo integrado com suporte a referências externas ou arquivos locais.
- **RF04**: Persistência de preferências (favoritos, histórico) via LocalStorage/IndexedDB.
- **RF05**: Dashboard de estatísticas baseadas nos metadados disponíveis.

### 2.2 Requisitos Não Funcionais (RNF)
- **RNF01**: Performance - Carregamento instantâneo da UI (First Contentful Paint < 1s).
- **RNF02**: Escalabilidade - Arquitetura preparada para integração com API REST/GraphQL futura.
- **RNF03**: Design Premium - Estética moderna, micro-animações e consistência visual.
- **RNF04**: Tipagem Forte - 100% de cobertura com TypeScript.

## 3. Arquitetura Proposta: Clean Feature Architecture
Adotamos uma mistura de **Clean Architecture** com **Feature-Based Organization** para facilitar a manutenção e escalabilidade.

### 3.1 Camadas
- **Domain (domain/)**: Definição de interfaces, entidades e lógica de negócio pura (independente de framework).
- **Application (application/)**: Casos de uso e serviços que orquestram o fluxo de dados.
- **Infrastructure (infrastructure/)**: Implementação dos repositórios de dados (Mocks, LocalStorage, Static JSON).
- **Presentation (presentation/)**: Componentes UI, Hooks de estado e gerenciamento de temas.

### 3.2 Estrutura de Pastas
```text
/src
  /domain           # Entidades e Interfaces base
  /application      # Hooks globais, Casos de Uso
  /infrastructure   # Repositórios (data access) e Mocks
    /data           # Arquivos JSON locais
  /presentation     # UI Layer
    /components     # Componentes atômicos e moleculares
    /layouts        # Estruturas de página
    /pages          # Telas principais
    /styles         # Design Tokens e Global CSS
  /shared           # Utilitários e Helpers
```

## 4. Persistência de Dados
Como o projeto não possui banco de dados externo, a estratégia de persistência é híbrida:
1. **Dados Estáticos**: Arquivos `.json` dentro de `/src/infrastructure/data` para o catálogo base.
2. **Dados Dinâmicos**: `localStorage` para estados de usuário, favoritos e metadados modificados em tempo de execução.
3. **Abstração**: O acesso aos dados é feito via `MetadataRepository`, permitindo que a troca para um banco real seja feita apenas alterando a implementação na camada de Infrastructure.

## 5. Design System & UI
O Svalt utiliza um sistema de design baseado em tokens para garantir consistência visual.

### 5.1 Design Tokens (CSS Variables)
- **Cores**: Paleta Dark/Glassmorphism (Primária: `#6366f1`, Fundo: `#0f172a`).
- **Tipografia**: Inter (Sans-serif) para legibilidade e Outfit para títulos.
- **Espaçamento**: Escala de base 4px (4, 8, 16, 24, 32...).

### 5.2 UX & Acessibilidade
- Feedback visual em todas as interações (hover, active, focus).
- Contraste WCAG AA compliant.
- Navegação via teclado estruturada.

## 6. Guia de Construção e Padrões
- **Configuração**: Vite para build rápido, TypeScript para segurança.
- **Commits**: Seguir [Conventional Commits](https://www.conventionalcommits.org/).
- **Commits**: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`.

## 7. Estratégia de Versionamento
Para garantir a integridade do código e a colaboração eficiente, o Svalt segue:
- **Git Flow Simplificado**: `main` para produção, `develop` para integração, `feature/*` para novas funcionalidades.
- **Conventional Commits**: Mensagens de commit padronizadas para geração automática de changelogs.
- **Semantic Versioning (SemVer)**: Controle de versão seguindo o padrão `MAJOR.MINOR.PATCH`.

## 8. Estratégia de Escalabilidade e Migração
O Svalt foi projetado para crescer. Caso haja necessidade de migrar para um banco de dados real (SQL/NoSQL) e um backend:
1. **Camada de Repositório**: Basta criar uma nova classe que implemente `IVideoRepository` utilizando `axios` ou `fetch` para chamar a API.
2. **Injeção de Dependências**: Alterar a instância exportada em `infrastructure/VideoRepository.ts`.
3. **Persistência de Metadados**: Mover a lógica de arquivos JSON para o servidor; o frontend continuará consumindo a mesma interface `Video.ts`, minimizando refatorações.
4. **Armazenamento de Vídeos**: Substituir URLs locais/bucket de exemplo por integrações com CDNs (AWS S3/Cloudfront, Cloudflare Stream).

---
*Este documento serve como a única fonte de verdade para o desenvolvimento do Svalt.*
