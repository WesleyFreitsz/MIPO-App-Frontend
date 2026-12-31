# Mipo

App da Mipo, uma loja de jogos de tabuleiro em Londrina. O cliente faz check-in, pede pelo cardápio, acompanha a comanda, conversa, marca eventos e registra partidas. A equipe recebe os pedidos ao vivo num tablet.

Feito em React Native com Expo e TypeScript. A API fica em [MIPO-App-Backend](https://github.com/WesleyFreitsz/MIPO-App-Backend).

## Abrir a demonstração

Não precisa de conta nem de servidor.

```sh
npm ci
npm run demo
```

A página mostra o celular do cliente e o tablet da equipe. Um servidor em memória (`preview/demoServer.ts`) responde às mesmas rotas da API: o pedido anda, o chat responde e tudo volta ao começo quando você recarrega. Os dados são inventados.

`npm run demo:build` gera a versão para publicar em `dist-demo`.

## Decisões que valem contar

**Uma renovação de sessão por vez.** O token de renovação só vale uma vez. Quando várias requisições recebem 401 juntas, todas esperam a mesma renovação, senão a segunda derrubaria a sessão. Rede fora não desloga ninguém: o app oferece tentar de novo.

**A conexão ao vivo sobrevive ao token vencido.** O Socket.IO desiste quando o servidor recusa o token. Em `services/realtime.ts`, o app renova o token e tenta outra vez, com espera crescente. Chat, avisos e painel da equipe usam essa mesma conexão.

**Pedido não sai em dobro.** Cada pedido leva uma chave. Se a resposta se perder e a pessoa tocar de novo, a API devolve o pedido que já existe.

**Conversa não fica gravada no aparelho.** O app guarda dados para abrir rápido sem rede, mas mensagens e lista de pessoas ficam fora desse arquivo.

## Rodar com a API

```sh
cp .env.example .env.local   # preencha EXPO_PUBLIC_API_URL
npm start
```

No celular, use o IP da sua máquina na rede em vez de `localhost`. Em desenvolvimento a variável é obrigatória, para ninguém mexer na loja de verdade sem querer.

| Variável | Para que serve |
|---|---|
| `EXPO_PUBLIC_API_URL` | Endereço da API |
| `EXPO_PUBLIC_PRIVACY_EMAIL` | E-mail do botão de privacidade. Vazio, o botão não aparece |
| `EXPO_PUBLIC_MIPO_PREVIEW` | `1` liga a demonstração |

```sh
npm run typecheck
npm run lint
npm test
```

## Limites conhecidos

- Notificação por push não existe na versão web.
- A demonstração perde o que foi feito ao recarregar a página.
