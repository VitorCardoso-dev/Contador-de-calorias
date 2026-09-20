# 🥗 Prato Cheio — Calorias & Macronutrientes

O **Prato Cheio** é uma aplicação web moderna, leve e responsiva desenvolvida em HTML, CSS e JavaScript puro (Vanilla JS) para o acompanhamento e controle diário de calorias, macronutrientes e consumo de água.

## ✨ Funcionalidades

- **Dashboard Interativo:** Acompanhe o balanço calórico do dia em tempo real com gráfico circular, status de metas e controle rápido de ingestão de água.
- **Controle de Macronutrientes:** Monitoramento visual de Proteínas, Carboidratos e Gorduras com barras de progresso baseadas nas suas metas individuais.
- **Gestão de Refeições:** Organização detalhada por horários (Café da Manhã, Lanche/Pré-treino, Almoço, Jantar, etc.), permitindo adicionar itens customizados e registrar cada refeição como ingerida.
- **Catálogo de Alimentos:** Base com alimentos tradicionais brasileiros já cadastrados, além da opção de cadastrar novos alimentos personalizados com gramaturas, medidas e macros customizados.
- **Histórico de 7 Dias:** Acompanhamento automático dos dias anteriores com salvamento de dados diários à meia-noite.
- **Onboarding e Cálculo de Metas:** Perfil personalizado que calcula automaticamente a TMB (Taxa Metabólica Basal), TMT (Gasto Total) e metas calóricas/macronutrientes utilizando a fórmula científica de *Mifflin-St Jeor*.
- **Persistência de Dados:** Utiliza o `localStorage` do navegador para manter seu perfil, alimentos e histórico salvos localmente com segurança.

## 🚀 Tecnologias Utilizadas

- **HTML5** (Estrutura semântica e acessível)
- **CSS3** (Design customizado com variáveis, CSS Grid, Flexbox e responsividade total para Mobile e Desktop)
- **JavaScript (ES6+)** (Lógica de negócios, gerenciamento de estado e manipulação do DOM)
- **Font Awesome** (Ícones modernos)
- **Google Fonts** (Tipografia *Inter*)

## 📂 Estrutura do Projeto

O projeto é dividido em três arquivos principais na mesma pasta:
- `index.html`: Interface do usuário, telas (Dashboard, Refeições, Alimentos, Histórico, Ajustes) e modais.
- `prato-cheio.css`: Estilização completa, variáveis globais de cores e adaptações para telas móveis e computadores.
- `prato-cheio.js`: Lógica de cálculos nutricionais, manipulação de dados diários e salvamento local.

## 💻 Como Executar

Por ser uma aplicação web baseada inteiramente no front-end, você não precisa instalar nenhuma ferramenta complexa ou servidor Node.js para executá-la:

1. Certifique-se de que os arquivos `index.html`, `prato-cheio.css` e `prato-cheio.js` estão salvos na mesma pasta.
2. Dê um duplo clique no arquivo `index.html` ou abra-o diretamente em qualquer navegador moderno (Google Chrome, Mozilla Firefox, Microsoft Edge, Safari).
3. Preencha seus dados físicos no Onboarding inicial para calcular suas metas automáticas e começar a registrar suas refeições!

---
Feito com foco em performance, clareza e uma excelente experiência de usuário (UX).