export const metadata = { title: "Política de privacidade · Carrinho Laranja" };

const CONTATO = "privacidade@usestatura.com";

export default function Privacidade() {
  return (
    <main className="legal">
      <h1>Política de privacidade</h1>
      <p className="muted">Atualizada em 7 de dezembro de 2026</p>
      <p>Esta política explica quais dados o Carrinho Laranja (carrinho.usestatura.com) coleta, para que usa e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>

      <h2>Dados que coletamos</h2>
      <ul>
        <li><strong>Conta:</strong> seu e-mail, usado para entrar com um código, e um cookie de sessão que mantém você conectado.</li>
        <li><strong>Carrosséis:</strong> os links de produto que você cola, o nome e a foto do produto, os textos escritos, as imagens geradas e as fotos que você enviar.</li>
        <li><strong>TikTok (só se você conectar):</strong> o identificador da sua conta, nome de exibição, foto de perfil e as chaves de acesso que o TikTok nos entrega. Usamos só para mostrar qual conta está conectada e enviar os carrosséis que você mandar para os seus rascunhos.</li>
        <li><strong>Plano:</strong> o plano escolhido e quantos carrosséis você criou no mês.</li>
      </ul>

      <h2>Para que usamos</h2>
      <p>Para criar, guardar e entregar os seus carrosséis, controlar os limites do seu plano e, quando você pedir, enviar o carrossel para o seu TikTok. Nunca publicamos nada sozinhos: o envio para o TikTok cai nos rascunhos e só vai ao ar se você publicar. Não vendemos seus dados nem usamos para anúncios.</p>

      <h2>Com quem compartilhamos</h2>
      <p>Só com os serviços que fazem o app funcionar: Vercel (hospedagem e armazenamento das imagens), Neon (banco de dados), Anthropic (escrita dos textos por IA), fal.ai (criação das imagens por IA) e TikTok (login e envio dos rascunhos, quando você conecta). Cada um recebe apenas o necessário para a sua parte.</p>

      <h2>Por quanto tempo guardamos</h2>
      <p>Enquanto a sua conta existir. Códigos de login expiram em 10 minutos e a sessão em 30 dias. Se você desconectar o TikTok, apagamos as chaves de acesso dele. Se pedir para excluir a conta, apagamos os seus dados e carrosséis.</p>

      <h2>Seus direitos</h2>
      <p>Você pode pedir para ver, corrigir, exportar ou excluir os seus dados, e revogar o acesso ao TikTok a qualquer momento (no app ou nas configurações do próprio TikTok). Para isso, escreva para <a href={`mailto:${CONTATO}`}>{CONTATO}</a>.</p>

      <h2>Contato</h2>
      <p>Dúvidas sobre privacidade: <a href={`mailto:${CONTATO}`}>{CONTATO}</a>.</p>
    </main>
  );
}
