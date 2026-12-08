# Testes de interface com Selenium IDE

A suíte `almanak.side` testa o jogo pela tela, como um jogador faria. Ela tem cinco casos:

| Teste | O que faz | O que confere |
| --- | --- | --- |
| `abrir-jogo` | Abre o jogo na fase 1 | Título da fase e os quatro blocos de movimento na paleta |
| `play-desligado-sem-blocos` | Abre a fase 1 sem montar nada e depois coloca um bloco | Play desligado com o programa vazio e ligado depois do primeiro bloco |
| `vencer-fase-1` | Monta direita, direita e aperta Play | Mensagem "Fase concluída! Você chegou na bandeira!" |
| `bater-na-parede` | Monta para cima e aperta Play | Mensagem "Tentativa encerrada: bateu no limite ou parede!" |
| `abrir-trilha` | Abre a aba Trilha das fases | Título da trilha, a fase Tutorial e fases ainda trancadas |

## Antes de rodar

Suba o jogo com `docker compose up -d` na raiz do repositório. A suíte usa `http://localhost:5173`.

## Pelo Selenium IDE

1. Instale a extensão Selenium IDE no Firefox ou no Chrome.
2. Abra a extensão e escolha **Open an existing project**.
3. Selecione `tests/e2e/almanak.side`.
4. Na aba **Test Suites**, escolha a suíte `jogo` e clique em **Run all tests**.

## Pela linha de comando

```bash
npx selenium-side-runner -c "browserName=chrome" tests/e2e/almanak.side
```

Para outra porta, acrescente `--base-url http://localhost:PORTA`.
