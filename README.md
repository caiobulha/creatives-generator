# Carrinho Laranja

Link do TikTok Shop → carrossel PT-BR (padrão Mosaico 2x2) → editor → baixar para as Fotos + copiar legenda.

- `app/api/carousels` lê o produto do `og_info` do link e chama o Claude Sonnet 5.5 (structured outputs)
- `app/api/carousels` também gera todas as fotos em segundo plano (fal.ai FLUX.2, status `fotos` → `pronto`); a página pode ser fechada
- `app/api/carousels/[id]/image` troca uma foto, ou gera a que o servidor não conseguiu (ou recebe a foto do usuário)
- `app/c/[id]` editor: textos editáveis, trocar foto, exporta JPG 1080x1440 no navegador (o mesmo desenho do preview)

## Variáveis de ambiente

| Nome | Para quê |
|---|---|
| `DATABASE_URL` | Neon Postgres (rode `db/schema.sql` uma vez) |
| `ANTHROPIC_API_KEY` | Claude (escrita do carrossel) |
| `FAL_KEY` | fal.ai (imagens) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob (sem ele, imagens ficam como data URI no banco: só para dev) |

```bash
npm install
npm run dev
```
