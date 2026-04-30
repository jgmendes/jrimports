# JR Imports

Site institucional e e-commerce da **JR Imports** — importadora de smartphones originais em São Francisco - MG.

## Stack

- HTML5, CSS3 e JavaScript (vanilla, modular ES)
- Firebase (Authentication + Firestore) como backend
- Sem build step — site estático puro

## Funcionalidades

### Site público
- Landing page responsiva (mobile, tablet, desktop)
- Seção de **Categorias** com filtros visuais por marca
- **Loja** com busca, filtros por marca e cards de produto vindos do Firestore em tempo real
- Modal de produto com especificações completas
- Checkout integrado: redireciona para link externo personalizado **ou** WhatsApp como fallback
- Tracking automático de visitas, visualizações de produto, leads e vendas

### Painel Admin (`admin.html`)
- Login com Firebase Authentication
- CRUD de celulares com link de checkout próprio por produto
- Aba de **Vendas** com dados completos do cliente e botão direto pro WhatsApp
- Aba de **Leads** com mensagens recebidas pelo formulário
- Aba de **Visitas** com resumo por dispositivo e produtos mais vistos
- Stats em tempo real (visitas hoje, leads novos, vendas 24h)

## Estrutura

```
.
├── index.html              # Site público
├── style.css               # Estilos do site
├── script.js               # JS do site (módulo ES)
├── admin.html              # Painel administrativo
├── admin.css               # Estilos do admin
├── admin.js                # Lógica do admin
├── firebase-config.js      # Configuração Firebase (compartilhada)
└── logos/                  # Variações da identidade visual
```

## Configuração

Veja os comentários em [`firebase-config.js`](./firebase-config.js) para o passo a passo de:
1. Criar projeto Firebase
2. Ativar Authentication (e-mail/senha) e Firestore
3. Cadastrar usuário admin
4. Publicar as regras de segurança do Firestore

## Como rodar localmente

Como o site usa módulos ES, é preciso servir via HTTP (não funciona abrindo o `index.html` direto pelo `file://`).

Opções:
- VS Code: extensão **Live Server**
- Python: `python -m http.server 8000`
- Node: `npx serve`

## Identidade visual

Paleta: **preto, branco e vermelho** (#dc2626).
Tipografia: **Space Grotesk** (títulos) e **Inter** (corpo).
