# Motor de partida · FAROFA MANAGER

O campo de testes usa a biblioteca local `regras.js` e, em seguida, `motor.js`. Ambos funcionam sem acesso à rede e sem manipular a tela. O desenho e os comandos de reprodução ficam em `simulacao.html`.

## Uso

```js
const mandante = {ovr: 76, fit: 88, plano: 'posse'};
const visitante = {ovr: 71, fit: 96, plano: 'contra'};
const jogo = Farofa.simular(1234, [mandante, visitante]);
console.log(jogo.frames[3600].scores, jogo.logs);
```

Com os mesmos dados, parâmetros, versão do motor e semente, o resultado é reproduzível. O teste monta os dois tempos antecipadamente. Para receber substituições e mudanças táticas ao vivo na carreira, será preciso executar a simulação por etapas ou recalcular os lances posteriores ao comando.

## Dados

`Farofa.clubes(state)` lê os titulares de Paysandu e Remo e o aproveitamento dos últimos cinco jogos registrados na temporada. O protótipo usa a carreira salva no mesmo navegador quando disponível e indica a origem dos dados de cada clube. Na ausência de elenco válido, usa atributos de teste. O motor recebe uma cópia dos atributos e não grava resultados na carreira.

As equipes podem informar elenco com 11 jogadores, chem, mood, aproveitamento e plano. Cada jogador pode fornecer ovr, fit, morale, games e skill com os índices do Fantasy. O primeiro jogador é o goleiro. A formação visual inicial é 4-3-3.

## Ajustes

Os planos em regras.js combinam altura da linha, intensidade da pressão, verticalidade e largura. O terceiro argumento de simular permite substituir parâmetros para um teste. Por exemplo, {mando: 0} neutraliza a vantagem inicial do mandante. As probabilidades de falta e cartão são condicionadas ao lance, não são cotas por jogo.

Cada partida tem 3.601 amostras a 20 Hz durante 180 segundos, com troca de lado na metade. Os frames guardam bola, posse, placar e estatísticas. As trilhas 1 a 22 representam jogadores, 23 o árbitro e 24 e 25 os assistentes. A arbitragem é simplificada. O impedimento verifica o destinatário ao receber a bola, usando a posição no passe. O teste encerra cada tempo em horário fixo, sem acréscimos.

## Verificação

Na raiz do projeto, execute `node motor/testes.cjs 100 78 68`. Os argumentos definem a quantidade de partidas e as notas das duas equipes. O teste verifica repetibilidade, placar, coordenadas, distância de domínio e proximidade da bola no início do desarme.
