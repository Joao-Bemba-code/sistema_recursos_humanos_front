import LoginForm from "./LoginForm";

// A pagina de login nunca deve ficar em cache no CDN/browser. Se ficar, o
// utilizador recebe HTML antigo com pedidos para servidores que ja nao existem
// e o login falha com "Erro de conexao com o servidor".
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function LoginPage() {
  return <LoginForm />;
}
