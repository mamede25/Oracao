# Semana de Oração

Lista semanal de pessoas e motivos de oração. Sem conta, sem servidor de dados e sem bibliotecas externas.

## No computador (mais simples)

1. Extraia o ZIP em uma pasta que você não vá mover nem apagar.
2. Abra o arquivo `index.html` no Chrome, Edge ou Firefox.

Funciona sem internet. Os dados ficam no navegador usado.

Para testar como aplicativo instalável (requer Python), abra um terminal na pasta e rode:

    python -m http.server 8000 --bind 127.0.0.1

Acesse `http://localhost:8000`. Os dados desse endereço são separados dos dados do arquivo aberto direto.

## No celular Android

Abrir o `index.html` pela pasta de arquivos do celular não é confiável. Para instalar, os arquivos
precisam ser publicados **uma vez** em um endereço `https` de hospedagem de site estático
(por exemplo GitHub Pages, Netlify ou Cloudflare Pages).

1. Publique todos os arquivos desta pasta, mantendo-os juntos.
2. No celular, com internet, abra o endereço no Chrome.
3. Aguarde carregar. No menu ⋮, toque em **Instalar app** ou **Adicionar à tela inicial**.
4. Abra pelo ícone, ative o modo avião e confira se o aplicativo abre.
5. Cadastre as pessoas pelo aplicativo instalado.

A hospedagem entrega apenas o código do aplicativo. Os cadastros não são enviados: ficam no aparelho.
O endereço pode ser acessado por outras pessoas, mas elas veem o aplicativo vazio.

## Seus dados

- Cada aparelho e navegador tem sua própria lista. Não há sincronização.
- Limpar os dados do navegador apaga os cadastros.
- Use **Ajustes → Baixar cópia** com regularidade. Para levar a outro aparelho, use **Restaurar cópia**
  (substitui tudo o que estiver lá).
- Os dados e a cópia não são criptografados. Proteja o celular com bloqueio de tela.

## Manutenção

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Estrutura das telas |
| `estilo.css` | Cores e aparência |
| `dados.js` | Dias, categorias, validação e salvamento |
| `app.js` | Comportamento da interface |
| `sw.js` | Funcionamento offline |
| `manifest.webmanifest` e ícones | Instalação no Android |

**Ao publicar uma alteração, mude `oracao-v1` em `sw.js` para `oracao-v2` (e assim por diante).**
A nova versão passa a valer depois de abrir o aplicativo com internet, fechá-lo por completo e abrir de novo.
Mantenha o mesmo endereço, pois os dados pertencem a ele.
