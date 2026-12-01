# Spring Flow Lab — Entregas

- [x] Painel HTTP simulado com métodos GET, POST, PUT e DELETE, endpoints de produtos, editor JSON e presets para payload válido, JSON malformado, campo obrigatório vazio, ID inexistente e regra de negócio inválida.
- [x] Pipeline animado Client → Jackson → ProdutoController → ProdutoService → ProdutoRepository → Banco em Memória, com execução contínua e passo a passo, pausa, avanço e reinício.
- [x] Visualização didática do Jackson na ida e na volta, incluindo transformação JSON ↔ objeto Java e interrupção visual em `HttpMessageNotReadableException`.
- [x] Banco em memória ao vivo com tabela editável, inclusão, edição, exclusão e limpeza de produtos.
- [x] Regras manipuláveis para bloquear preço <= 0, exigir nome único, simular falha de banco e controlar latência por camada.
- [x] Inspetor de código com abas Controller, Service, Repository e Entity e anotações Spring relevantes.
- [x] Resposta HTTP didática com status, explicação, headers, JSON e tratamento visual por `@ControllerAdvice` / `@ExceptionHandler`.
- [x] Narração técnica contextual e console de eventos para cada etapa, com XP, nível e badges de exploração.
- [x] Interface responsiva em Português (PT-BR), dark mode de laboratório, glassmorphism, verde Spring, ciano para JSON e contraste para exceções.
- [x] Dockerfile de produção preparado para VPS com listener em `3033`, healthcheck e fallback SPA.
- [x] Quiz acionável com 30 questões fáceis sobre Controller, Repository, Model, Service, application.properties e pom.xml.
- [x] Questões e alternativas embaralhadas, quatro opções por questão, dica e explicação após resposta incorreta.
- [x] Limite de até três tentativas por questão, avanço controlado e feedback visual de acerto/limite.
- [x] Progresso persistido no localStorage para retomar após interromper ou recarregar a página.
- [x] Resultado final com acertos, total de questões e número total de tentativas, com opção de refazer.
