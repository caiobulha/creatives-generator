// só caminhos internos: "//site.com" e "/\site.com" levariam para fora
export const safeNext = (n: string | null | undefined) => (n && /^\/(?![/\\])/.test(n) ? n : "/app");
